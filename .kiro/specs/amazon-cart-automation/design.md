# Design Document: Amazon Cart Automation

## Overview

This project delivers an automated test suite that validates the Amazon.com shopping cart workflow for two product categories — iPhone and Samsung Galaxy devices. The suite is built with **Playwright** (TypeScript) using the **Page Object Model (POM)** pattern, supports **parallel execution** of both test cases, and integrates with the **LambdaTest cloud grid** for cross-browser remote execution.

The framework is designed to be maintainable, readable, and CI-friendly, with a clean separation between test logic, page interactions, and configuration.

### Technology Choices

| Concern | Choice | Rationale |
|---|---|---|
| Test framework | Playwright (TypeScript) | Native parallel execution, built-in browser management, first-class LambdaTest support, strong typing |
| Language | TypeScript | Type safety catches errors early; widely used in modern test automation |
| Pattern | Page Object Model | Decouples selectors from test logic; easy to maintain when UI changes |
| Parallel strategy | Playwright workers | Each test file runs in its own worker process; no shared state |
| Cloud grid | LambdaTest | Assignment bonus requirement; Playwright CDP support available |

---

## Architecture

### High-Level System Architecture

```mermaid
graph TD
    subgraph "Test Suite"
        TC1[Test Case 1: iPhone Search & Cart]
        TC2[Test Case 2: Galaxy Search & Cart]
    end

    subgraph "Page Object Layer"
        HP[HomePage]
        SRP[SearchResultsPage]
        PDP[ProductDetailPage]
        CP[CartPage]
    end

    subgraph "Infrastructure Layer"
        BF[BrowserFactory]
        CFG[Config / .env]
        REP[Reporter]
    end

    subgraph "Execution Targets"
        LOCAL[Local Chromium]
        LT[LambdaTest Cloud Grid]
    end

    TC1 --> HP
    TC2 --> HP
    HP --> SRP
    SRP --> PDP
    PDP --> CP

    TC1 --> BF
    TC2 --> BF
    BF --> CFG
    BF --> LOCAL
    BF --> LT

    TC1 --> REP
    TC2 --> REP
```

### Parallel Execution Architecture

```mermaid
graph LR
    Runner[Playwright Test Runner] --> W1[Worker 1]
    Runner --> W2[Worker 2]
    W1 --> TC1[iphone.spec.ts]
    W2 --> TC2[galaxy.spec.ts]
    TC1 --> B1[Browser Instance 1]
    TC2 --> B2[Browser Instance 2]
    B1 --> AZ1[Amazon Session 1]
    B2 --> AZ2[Amazon Session 2]
```

Each worker owns an isolated browser context. There is no shared state between test cases, which makes parallel execution safe by design.

---

## Project Structure

```
amazon-cart-automation/
├── src/
│   └── pages/
│       ├── HomePage.ts
│       ├── SearchResultsPage.ts
│       ├── ProductDetailPage.ts
│       └── CartPage.ts
├── tests/
│   ├── iphone.spec.ts
│   └── galaxy.spec.ts
├── config/
│   └── lambdatest.config.ts
├── utils/
│   └── browserFactory.ts
├── .env.example
├── playwright.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## Sequence Diagrams

### Test Case Flow (applies to both TC1 and TC2)

```mermaid
sequenceDiagram
    participant T as Test Runner
    participant HP as HomePage
    participant SRP as SearchResultsPage
    participant PDP as ProductDetailPage
    participant CP as CartPage

    T->>HP: navigate(baseUrl)
    HP->>T: page loaded
    T->>HP: search(query)
    HP->>SRP: submit search form
    SRP->>T: results loaded
    T->>SRP: selectFirstResult()
    SRP->>PDP: click first product link
    PDP->>T: product page loaded
    T->>PDP: getPrice()
    PDP->>T: price string
    T->>T: console.log(price)
    T->>PDP: addToCart()
    PDP->>CP: cart updated / redirect
    CP->>T: cart page loaded
    T->>CP: verifyItemInCart(query)
    CP->>T: assertion passes
```

### LambdaTest Remote Execution Flow

```mermaid
sequenceDiagram
    participant R as Test Runner
    participant BF as BrowserFactory
    participant LT as LambdaTest Hub
    participant B as Remote Browser

    R->>BF: createBrowser(capabilities)
    BF->>LT: connect(wsEndpoint, caps)
    LT->>B: provision browser
    B->>BF: session established
    BF->>R: browser context ready
    R->>B: run test steps
    B->>R: results / screenshots
    R->>LT: session closed
```

---

## Components and Interfaces

### HomePage

**Purpose**: Encapsulates the Amazon home page — primarily the search bar interaction.

**Interface**:
```typescript
interface IHomePage {
  navigate(): Promise<void>
  search(query: string): Promise<void>
}
```

**Responsibilities**:
- Navigate to `https://www.amazon.com`
- Accept cookies / dismiss overlays if present
- Type into the search input and submit

---

### SearchResultsPage

**Purpose**: Represents the search results listing page.

**Interface**:
```typescript
interface ISearchResultsPage {
  waitForResults(): Promise<void>
  selectFirstResult(): Promise<void>
  getResultCount(): Promise<number>
}
```

**Responsibilities**:
- Wait for product cards to render
- Click the first organic (non-sponsored) result
- Provide result count for assertions

---

### ProductDetailPage

**Purpose**: Represents an individual Amazon product detail page (PDP).

**Interface**:
```typescript
interface IProductDetailPage {
  getPrice(): Promise<string>
  getTitle(): Promise<string>
  addToCart(): Promise<void>
  waitForCartConfirmation(): Promise<void>
}
```

**Responsibilities**:
- Extract the displayed price (handles whole + fractional price elements)
- Click "Add to Cart"
- Wait for the cart confirmation modal or redirect

---

### CartPage

**Purpose**: Represents the Amazon shopping cart page.

**Interface**:
```typescript
interface ICartPage {
  navigate(): Promise<void>
  getItemCount(): Promise<number>
  getItemTitles(): Promise<string[]>
  verifyItemInCart(keyword: string): Promise<boolean>
}
```

**Responsibilities**:
- Navigate to `/cart` if not already there
- Return item titles for assertion
- Confirm a specific product keyword appears in the cart

---

### BrowserFactory

**Purpose**: Abstracts browser creation for local and LambdaTest remote execution.

**Interface**:
```typescript
interface IBrowserFactory {
  createBrowser(options: BrowserOptions): Promise<Browser>
  createContext(browser: Browser): Promise<BrowserContext>
}

type BrowserOptions = {
  remote: boolean
  capabilities?: LambdaTestCapabilities
}
```

**Responsibilities**:
- Read `LT_USERNAME` and `LT_ACCESS_KEY` from environment
- Build the LambdaTest WebSocket endpoint URL
- Return a Playwright `Browser` instance (local or remote)

---

## Data Models

### SearchConfig

```typescript
interface SearchConfig {
  query: string          // e.g. "iPhone 15 Pro"
  expectedKeyword: string // keyword to verify in cart title
}
```

### LambdaTestCapabilities

```typescript
interface LambdaTestCapabilities {
  browserName: string    // "Chrome" | "Firefox" | "Safari"
  browserVersion: string // e.g. "latest"
  platform: string       // e.g. "Windows 10"
  build: string          // build label shown in LT dashboard
  name: string           // test name shown in LT dashboard
  video: boolean
  screenshot: boolean
  network: boolean
}
```

### TestResult

```typescript
interface TestResult {
  testName: string
  query: string
  productTitle: string
  price: string
  addedToCart: boolean
  timestamp: string
}
```

**Validation Rules**:
- `price` must match pattern `/^\$[\d,]+(\.\d{2})?$/` before logging
- `query` must be a non-empty string
- `addedToCart` must be `true` for the test to pass

---

## Algorithmic Pseudocode

### Main Test Algorithm (shared by both test cases)

```pascal
PROCEDURE runCartTest(config: SearchConfig)
  INPUT: config (query, expectedKeyword)
  OUTPUT: TestResult

  SEQUENCE
    // Setup
    browser ← BrowserFactory.createBrowser()
    context ← browser.newContext()
    page ← context.newPage()

    homePage ← new HomePage(page)
    searchPage ← new SearchResultsPage(page)
    pdpPage ← new ProductDetailPage(page)
    cartPage ← new CartPage(page)

    // Step 1: Navigate and search
    homePage.navigate()
    homePage.search(config.query)

    // Step 2: Select first result
    searchPage.waitForResults()
    searchPage.selectFirstResult()

    // Step 3: Capture price and add to cart
    pdpPage.waitForLoad()
    price ← pdpPage.getPrice()
    title ← pdpPage.getTitle()

    ASSERT price IS NOT NULL AND price MATCHES pricePattern
    console.log("[" + config.query + "] Price: " + price)

    pdpPage.addToCart()
    pdpPage.waitForCartConfirmation()

    // Step 4: Verify cart
    cartPage.navigate()
    inCart ← cartPage.verifyItemInCart(config.expectedKeyword)
    ASSERT inCart = true

    // Cleanup
    context.close()
    browser.close()

    RETURN TestResult {
      testName: config.query,
      productTitle: title,
      price: price,
      addedToCart: inCart,
      timestamp: now()
    }
  END SEQUENCE
END PROCEDURE
```

### Price Extraction Algorithm

```pascal
PROCEDURE extractPrice(page: Page): String
  INPUT: page (Playwright Page object on a PDP)
  OUTPUT: priceString

  SEQUENCE
    // Amazon splits price into whole and fractional parts
    wholeLocator ← page.locator(".a-price-whole")
    fracLocator  ← page.locator(".a-price-fraction")

    IF wholeLocator.isVisible() THEN
      whole ← wholeLocator.innerText()
      frac  ← fracLocator.innerText()
      // Strip trailing dot from whole part if present
      whole ← whole.replace(".", "")
      RETURN "$" + whole + "." + frac
    ELSE
      // Fallback: grab full offscreen price span
      fullLocator ← page.locator(".a-offscreen").first()
      RETURN fullLocator.innerText()
    END IF
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- Page is fully loaded on a product detail page
- At least one price locator is visible

**Postconditions:**
- Returns a non-empty string matching `$X.XX` format
- Does not mutate page state

### selectFirstResult Algorithm

```pascal
PROCEDURE selectFirstResult(page: Page)
  INPUT: page (on search results)
  OUTPUT: void (navigates to PDP)

  SEQUENCE
    // Skip sponsored results; find first organic product link
    results ← page.locator("[data-component-type='s-search-result']")
    count ← results.count()

    i ← 0
    WHILE i < count DO
      item ← results.nth(i)
      isSponsored ← item.locator(".s-sponsored-label-info-icon").isVisible()

      IF NOT isSponsored THEN
        link ← item.locator("h2 a").first()
        link.click()
        RETURN
      END IF

      i ← i + 1
    END WHILE

    // Fallback: click first result regardless of sponsorship
    results.first().locator("h2 a").first().click()
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- Search results page is loaded with at least one result

**Postconditions:**
- Browser navigates to a product detail page
- Prefers non-sponsored results; falls back to first result

**Loop Invariants:**
- All items at index < i have been checked for sponsorship
- i increments by exactly 1 per iteration

---

## Key Functions with Formal Specifications

### `HomePage.search(query)`

```typescript
async search(query: string): Promise<void>
```

**Preconditions:**
- `query` is a non-empty string
- Page is loaded at `amazon.com`

**Postconditions:**
- Search input contains `query`
- Page has navigated to search results URL containing `query`
- No side effects on other page state

---

### `ProductDetailPage.getPrice()`

```typescript
async getPrice(): Promise<string>
```

**Preconditions:**
- Page is loaded on a valid Amazon product detail page
- Product has a listed price (not "See price in cart")

**Postconditions:**
- Returns string matching `/^\$[\d,]+\.\d{2}$/`
- Does not click or mutate page state

---

### `ProductDetailPage.addToCart()`

```typescript
async addToCart(): Promise<void>
```

**Preconditions:**
- Page is loaded on a valid Amazon product detail page
- "Add to Cart" button is visible and enabled

**Postconditions:**
- Cart item count increases by 1
- Page shows cart confirmation (modal or redirect)
- No duplicate items added on repeated calls (idempotent at page level)

---

### `CartPage.verifyItemInCart(keyword)`

```typescript
async verifyItemInCart(keyword: string): Promise<boolean>
```

**Preconditions:**
- `keyword` is a non-empty string
- Page is loaded at `/cart`

**Postconditions:**
- Returns `true` if any cart item title contains `keyword` (case-insensitive)
- Returns `false` otherwise
- Does not mutate cart state

---

## Example Usage

### Test Case 1 — iPhone

```typescript
// tests/iphone.spec.ts
import { test, expect } from '@playwright/test'
import { HomePage } from '../src/pages/HomePage'
import { SearchResultsPage } from '../src/pages/SearchResultsPage'
import { ProductDetailPage } from '../src/pages/ProductDetailPage'
import { CartPage } from '../src/pages/CartPage'

test('TC1: Search iPhone, add to cart, print price', async ({ page }) => {
  const home = new HomePage(page)
  const results = new SearchResultsPage(page)
  const pdp = new ProductDetailPage(page)
  const cart = new CartPage(page)

  await home.navigate()
  await home.search('iPhone 15 Pro')

  await results.waitForResults()
  await results.selectFirstResult()

  const price = await pdp.getPrice()
  const title = await pdp.getTitle()
  console.log(`[iPhone] Product: ${title} | Price: ${price}`)

  await pdp.addToCart()
  await pdp.waitForCartConfirmation()

  await cart.navigate()
  const inCart = await cart.verifyItemInCart('iPhone')
  expect(inCart).toBe(true)
})
```

### Test Case 2 — Galaxy

```typescript
// tests/galaxy.spec.ts
import { test, expect } from '@playwright/test'
import { HomePage } from '../src/pages/HomePage'
import { SearchResultsPage } from '../src/pages/SearchResultsPage'
import { ProductDetailPage } from '../src/pages/ProductDetailPage'
import { CartPage } from '../src/pages/CartPage'

test('TC2: Search Galaxy, add to cart, print price', async ({ page }) => {
  const home = new HomePage(page)
  const results = new SearchResultsPage(page)
  const pdp = new ProductDetailPage(page)
  const cart = new CartPage(page)

  await home.navigate()
  await home.search('Samsung Galaxy S24')

  await results.waitForResults()
  await results.selectFirstResult()

  const price = await pdp.getPrice()
  const title = await pdp.getTitle()
  console.log(`[Galaxy] Product: ${title} | Price: ${price}`)

  await pdp.addToCart()
  await pdp.waitForCartConfirmation()

  await cart.navigate()
  const inCart = await cart.verifyItemInCart('Galaxy')
  expect(inCart).toBe(true)
})
```

### Playwright Config (Parallel Execution)

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,   // TC1 and TC2 run simultaneously
  workers: 2,            // one worker per test file
  timeout: 60_000,
  use: {
    baseURL: 'https://www.amazon.com',
    headless: true,
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  reporter: [['list'], ['html', { open: 'never' }]],
})
```

### LambdaTest Config

```typescript
// config/lambdatest.config.ts
import { defineConfig } from '@playwright/test'

const LT_USERNAME = process.env.LT_USERNAME!
const LT_ACCESS_KEY = process.env.LT_ACCESS_KEY!
const WS_ENDPOINT = `wss://cdp.lambdatest.com/playwright?user=${LT_USERNAME}&accessKey=${LT_ACCESS_KEY}`

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  use: {
    connectOptions: { wsEndpoint: WS_ENDPOINT },
    launchOptions: {
      args: [JSON.stringify({
        browserName: 'Chrome',
        browserVersion: 'latest',
        'LT:Options': {
          platform: 'Windows 10',
          build: 'Amazon Cart Automation',
          name: 'Cart Test',
          video: true,
          screenshot: true,
          network: true,
        }
      })]
    }
  }
})
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Price Format Validity

*For any* valid Amazon product detail page, `ProductDetailPage.getPrice()` SHALL return a non-empty string matching the pattern `/^\$[\d,]+\.\d{2}$/`, regardless of whether the price is rendered as split whole/fractional elements or as a single offscreen element.

**Validates: Requirements 3.1, 3.2, 3.3**

---

### Property 2: Price Extraction is Side-Effect Free

*For any* product detail page state, calling `ProductDetailPage.getPrice()` SHALL leave the page state identical to what it was before the call — no clicks, no navigation, no mutations.

**Validates: Requirement 3.4**

---

### Property 3: Cart Consistency After Add

*For any* product added via `ProductDetailPage.addToCart()`, calling `CartPage.verifyItemInCart(keyword)` with the product's search keyword SHALL return `true`, and the cart item count SHALL have increased by exactly 1.

**Validates: Requirements 4.3, 5.4**

---

### Property 4: Case-Insensitive Cart Verification

*For any* keyword string `k` and any cart state, `CartPage.verifyItemInCart(k)` SHALL return the same result as `CartPage.verifyItemInCart(k.toLowerCase())` and `CartPage.verifyItemInCart(k.toUpperCase())`.

**Validates: Requirement 5.4**

---

### Property 5: Cart Verification is Side-Effect Free

*For any* cart state, calling `CartPage.verifyItemInCart(keyword)` SHALL leave the cart contents, item count, and page state identical to what they were before the call.

**Validates: Requirement 5.6**

---

### Property 6: First Non-Sponsored Result Selection

*For any* search results page containing a mix of sponsored and non-sponsored results, `SearchResultsPage.selectFirstResult()` SHALL select the first result whose index is lower than all non-sponsored results' indices — i.e., it never skips a non-sponsored result in favour of a later one.

**Validates: Requirements 2.2, 2.3**

---

### Property 7: Result Count Accuracy

*For any* search results page, `SearchResultsPage.getResultCount()` SHALL return a non-negative integer equal to the number of product card elements rendered on the page.

**Validates: Requirement 2.6**

---

### Property 8: Idempotent Navigation

*For any* current page state, calling `navigate()` on `HomePage` or `CartPage` SHALL always result in the browser being on the correct target URL, regardless of what page was loaded before the call.

**Validates: Requirements 1.1, 1.2, 5.1**

---

### Property 9: Search Query Propagation

*For any* non-empty search query string (including strings with special characters, spaces, and Unicode), `HomePage.search(query)` SHALL result in the browser navigating to a URL that encodes and contains the submitted query.

**Validates: Requirements 1.3, 1.4**

---

### Property 10: Test Isolation

*For any* two parallel test executions (TC1 and TC2), the browser context, cookies, cart contents, and session state of one worker SHALL be completely independent of the other — no state from one worker SHALL be observable in the other.

**Validates: Requirements 9.2, 9.3**

---

### Property 11: Price Logged Before Cart Action

*For any* test execution, `console.log` SHALL be called exactly once with a message containing the product title and a valid `Price_String` before `ProductDetailPage.addToCart()` is invoked.

**Validates: Requirements 6.1, 6.2**

---

### Property 12: Data Validation Rejects Invalid Inputs

*For any* string composed entirely of whitespace or the empty string, constructing a `SearchConfig` with that value as `query` or `expectedKeyword` SHALL be rejected with a validation error, and the task list SHALL remain unchanged.

**Validates: Requirements 13.1, 13.2**

---

### Property 13: TestResult Price Format

*For any* completed test execution, the `price` field of the produced `TestResult` SHALL match the pattern `/^\$[\d,]+(\.\d{2})?$/`.

**Validates: Requirement 13.3**

---

### Property 14: LambdaTest WebSocket URL Construction

*For any* valid `LT_USERNAME` and `LT_ACCESS_KEY` pair, `BrowserFactory.createBrowser()` with `remote: true` SHALL construct a WebSocket endpoint URL that contains both the username and access key in the correct positions.

**Validates: Requirement 11.1**

---

## Error Handling

### Scenario 1: Product Price Not Visible

**Condition**: Amazon shows "See price in cart" instead of a listed price  
**Response**: `getPrice()` throws `PriceNotAvailableError` with a descriptive message  
**Recovery**: Test fails with a clear error; no cart action is attempted

### Scenario 2: "Add to Cart" Button Not Found

**Condition**: Product is sold by a third party and shows "Add to Cart" in a different location, or item is out of stock  
**Response**: `addToCart()` waits up to 5 seconds, then throws `AddToCartError`  
**Recovery**: Test fails; screenshot is captured automatically by Playwright

### Scenario 3: Search Returns No Results

**Condition**: Amazon returns zero results or a "Did you mean?" page  
**Response**: `waitForResults()` times out after 10 seconds  
**Recovery**: Test fails with timeout error; search query is logged for debugging

### Scenario 4: LambdaTest Connection Failure

**Condition**: Invalid credentials or network issue connecting to LambdaTest hub  
**Response**: `BrowserFactory.createBrowser()` throws with the WebSocket error  
**Recovery**: Check `LT_USERNAME` / `LT_ACCESS_KEY` env vars; fall back to local execution

### Scenario 5: Amazon Bot Detection / CAPTCHA

**Condition**: Amazon presents a CAPTCHA or robot check page  
**Response**: Page assertion for search results fails; test is marked as failed  
**Recovery**: Use LambdaTest cloud IPs (less likely to be flagged) or add realistic delays between actions

---

## Testing Strategy

### Unit Testing Approach

Each Page Object method is unit-tested with a mocked Playwright `Page` object. Tests verify:
- Correct selectors are used
- Methods call the right Playwright APIs in the right order
- Error conditions throw the expected custom errors

### Property-Based Testing Approach

**Property Test Library**: `fast-check` (TypeScript)

Key properties to test:
- `extractPrice` returns a valid price string for any valid Amazon price HTML structure
- `verifyItemInCart` is case-insensitive: `verifyItemInCart("iphone")` and `verifyItemInCart("iPhone")` return the same result
- Search query encoding handles special characters without breaking the URL

### Integration Testing Approach

End-to-end tests run against the live Amazon site (or a recorded HAR fixture for CI):
- Full TC1 and TC2 flows run in parallel
- Assertions cover price format, cart state, and console output
- LambdaTest integration test verifies session creation and capability passing

---

## Performance Considerations

- **Parallel workers**: Set to 2 (one per test) to avoid overloading Amazon with concurrent requests from the same IP
- **Timeouts**: Navigation timeout 30s, action timeout 10s — tuned for Amazon's typical response times
- **No unnecessary waits**: Use Playwright's auto-waiting instead of `page.waitForTimeout()`
- **Headless mode**: Default for CI; headed mode available via `--headed` flag for debugging

---

## Security Considerations

- LambdaTest credentials (`LT_USERNAME`, `LT_ACCESS_KEY`) are stored in `.env` and never committed to the repository
- `.env` is listed in `.gitignore`; `.env.example` with placeholder values is committed instead
- No Amazon account credentials are required for this test suite (guest browsing only)
- Test data (search queries) contains no PII

---

## Dependencies

| Package | Version | Purpose |
|---|---|---|
| `@playwright/test` | `^1.44` | Test runner, browser automation, parallel execution |
| `typescript` | `^5.4` | Language |
| `dotenv` | `^16.4` | Load `.env` credentials for LambdaTest |
| `fast-check` | `^3.19` | Property-based testing |
| `@types/node` | `^20` | Node.js type definitions |

All dependencies are pinned to exact minor versions in `package.json` to ensure reproducible builds.
