# Implementation Plan: Amazon Cart Automation

## Overview

Implement a Playwright + TypeScript test automation suite for Amazon.com using the Page Object Model pattern. The suite validates shopping cart workflows for iPhone and Samsung Galaxy products, runs both test cases in parallel, and supports both local Chromium and LambdaTest cloud execution. Property-based tests use `fast-check` to verify correctness properties defined in the design.

## Tasks

- [x] 1. Initialize project structure and configuration
  - Create the directory layout: `src/pages/`, `tests/`, `config/`, `utils/`
  - Create `package.json` with all dependencies pinned to exact minor versions (`@playwright/test ^1.44`, `typescript ^5.4`, `dotenv ^16.4`, `fast-check ^3.19`, `@types/node ^20`)
  - Create `tsconfig.json` with strict TypeScript settings targeting Node.js
  - Create `playwright.config.ts` with `fullyParallel: true`, `workers: 2`, 30s navigation timeout, 10s action timeout, headless mode, screenshot and video on failure, list and HTML reporters
  - Create `.env.example` with placeholder values for `LT_USERNAME` and `LT_ACCESS_KEY`
  - Create `.gitignore` including `.env` and `node_modules`
  - _Requirements: 9.1, 10.2, 10.3, 12.2, 12.3, 14.1, 14.4_

- [x] 2. Define core TypeScript interfaces and data models
  - [x] 2.1 Create `src/types.ts` with all shared interfaces and data models
    - Define `IHomePage`, `ISearchResultsPage`, `IProductDetailPage`, `ICartPage` interfaces
    - Define `SearchConfig` interface with `query` and `expectedKeyword` fields
    - Define `LambdaTestCapabilities` interface with all required capability fields
    - Define `TestResult` interface with `testName`, `query`, `productTitle`, `price`, `addedToCart`, `timestamp` fields
    - Define `BrowserOptions` type with `remote` and optional `capabilities` fields
    - Define `IBrowserFactory` interface
    - _Requirements: 13.1, 13.2, 13.3, 13.4_

  - [x] 2.2 Create `src/errors.ts` with custom error classes
    - Implement `PriceNotAvailableError` extending `Error`
    - Implement `AddToCartError` extending `Error`
    - _Requirements: 3.5, 4.4_

  - [x] 2.3 Create `src/validation.ts` with `SearchConfig` validation
    - Implement `validateSearchConfig(config: SearchConfig): void` that throws if `query` or `expectedKeyword` is empty or whitespace-only
    - _Requirements: 1.5, 13.1, 13.2_

  - [~] 2.4 Write property test for `SearchConfig` validation (Property 12)
    - **Property 12: Data Validation Rejects Invalid Inputs**
    - **Validates: Requirements 13.1, 13.2**
    - Use `fast-check` to generate arbitrary whitespace-only and empty strings and assert `validateSearchConfig` throws for each

- [x] 3. Implement `HomePage` page object
  - [x] 3.1 Create `src/pages/HomePage.ts` implementing `IHomePage`
    - Implement `navigate()`: loads `https://www.amazon.com` and dismisses any cookie/overlay banners
    - Implement `search(query: string)`: validates query is non-empty, types into `#twotabsearchtextbox`, submits the form, and waits for navigation to the results URL containing the encoded query
    - Throw a validation error if `query` is empty or whitespace-only
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [~] 3.2 Write property test for `HomePage.search` query propagation (Property 9)
    - **Property 9: Search Query Propagation**
    - **Validates: Requirements 1.3, 1.4**
    - Use `fast-check` to generate arbitrary non-empty strings (including special characters, spaces, Unicode) and assert the resulting URL encodes and contains the submitted query

  - [~] 3.3 Write property test for `HomePage` idempotent navigation (Property 8)
    - **Property 8: Idempotent Navigation**
    - **Validates: Requirements 1.1, 1.2, 5.1**
    - Assert that calling `navigate()` from any prior URL always results in the browser being on `https://www.amazon.com`

- [x] 4. Implement `SearchResultsPage` page object
  - [x] 4.1 Create `src/pages/SearchResultsPage.ts` implementing `ISearchResultsPage`
    - Implement `waitForResults()`: waits up to 10s for `[data-component-type='s-search-result']` elements to be visible; throws a descriptive timeout error with the search query if none appear
    - Implement `selectFirstResult()`: iterates result cards in document order, skips any with `.s-sponsored-label-info-icon` visible, clicks `h2 a` of the first non-sponsored result; falls back to first result if all are sponsored
    - Implement `getResultCount()`: returns the count of `[data-component-type='s-search-result']` elements on the page
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [~] 4.2 Write property test for first non-sponsored result selection (Property 6)
    - **Property 6: First Non-Sponsored Result Selection**
    - **Validates: Requirements 2.2, 2.3**
    - Use `fast-check` to generate arbitrary mixes of sponsored/non-sponsored result lists and assert `selectFirstResult` always picks the lowest-index non-sponsored result

  - [~] 4.3 Write property test for `getResultCount` accuracy (Property 7)
    - **Property 7: Result Count Accuracy**
    - **Validates: Requirement 2.6**
    - Assert `getResultCount()` returns a non-negative integer equal to the number of rendered product card elements for any page state

- [x] 5. Implement `ProductDetailPage` page object
  - [x] 5.1 Create `src/pages/ProductDetailPage.ts` implementing `IProductDetailPage`
    - Implement `getTitle()`: extracts the product title from `#productTitle`
    - Implement `getPrice()`: attempts to read `.a-price-whole` + `.a-price-fraction`, strips trailing dot from whole part, returns `$whole.frac`; falls back to `.a-offscreen` first element; throws `PriceNotAvailableError` if neither is available
    - Implement `addToCart()`: clicks `#add-to-cart-button`; waits up to 5s; throws `AddToCartError` if button not found or not enabled
    - Implement `waitForCartConfirmation()`: waits for the cart confirmation modal (`#attachDisplayAddBaseAlert` or `#sw-atc-confirmation`) or redirect to cart page
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.4_

  - [~] 5.2 Write property test for price format validity (Property 1)
    - **Property 1: Price Format Validity**
    - **Validates: Requirements 3.1, 3.2, 3.3**
    - Use `fast-check` to generate arbitrary valid Amazon price HTML structures (split and offscreen variants) and assert `getPrice()` always returns a string matching `/^\$[\d,]+\.\d{2}$/`

  - [~] 5.3 Write property test for price extraction side-effect freedom (Property 2)
    - **Property 2: Price Extraction is Side-Effect Free**
    - **Validates: Requirement 3.4**
    - Assert that calling `getPrice()` on any page state leaves the page state identical to before the call (no clicks, navigation, or mutations)

  - [~] 5.4 Write property test for price logged before cart action (Property 11)
    - **Property 11: Price Logged Before Cart Action**
    - **Validates: Requirements 6.1, 6.2**
    - Assert `console.log` is called exactly once with a message containing the product title and a valid Price_String before `addToCart()` is invoked

- [x] 6. Checkpoint — Ensure page objects compile and unit tests pass
  - Ensure all TypeScript compiles without errors (`tsc --noEmit`)
  - Ensure all property tests written so far pass
  - Ask the user if any questions arise before proceeding.

- [x] 7. Implement `CartPage` page object
  - [x] 7.1 Create `src/pages/CartPage.ts` implementing `ICartPage`
    - Implement `navigate()`: navigates to `https://www.amazon.com/cart` regardless of current URL
    - Implement `getItemCount()`: returns the count of cart item rows
    - Implement `getItemTitles()`: returns an array of title strings from cart item elements
    - Implement `verifyItemInCart(keyword: string)`: returns `true` if any title from `getItemTitles()` contains `keyword` using case-insensitive comparison; returns `false` otherwise; does not mutate cart state
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [~] 7.2 Write property test for case-insensitive cart verification (Property 4)
    - **Property 4: Case-Insensitive Cart Verification**
    - **Validates: Requirement 5.4**
    - Use `fast-check` to generate arbitrary keyword strings and assert `verifyItemInCart(k)`, `verifyItemInCart(k.toLowerCase())`, and `verifyItemInCart(k.toUpperCase())` all return the same result

  - [~] 7.3 Write property test for cart verification side-effect freedom (Property 5)
    - **Property 5: Cart Verification is Side-Effect Free**
    - **Validates: Requirement 5.6**
    - Assert that calling `verifyItemInCart(keyword)` leaves cart contents, item count, and page state identical to before the call

  - [~] 7.4 Write property test for cart consistency after add (Property 3)
    - **Property 3: Cart Consistency After Add**
    - **Validates: Requirements 4.3, 5.4**
    - Assert that after `addToCart()` succeeds, `verifyItemInCart(keyword)` returns `true` and cart item count has increased by exactly 1

- [x] 8. Implement `BrowserFactory`
  - [x] 8.1 Create `utils/browserFactory.ts` implementing `IBrowserFactory`
    - Implement `createBrowser(options: BrowserOptions)`: if `remote: false`, launches local Playwright Chromium; if `remote: true`, reads `LT_USERNAME` and `LT_ACCESS_KEY` from environment (throws descriptive config error if either is absent), constructs WebSocket endpoint `wss://cdp.lambdatest.com/playwright?user={LT_USERNAME}&accessKey={LT_ACCESS_KEY}`, and connects via `playwright.connect()`
    - Implement `createContext(browser)`: creates a new isolated `BrowserContext`
    - Pass `LambdaTestCapabilities` including `browserName`, `browserVersion`, `platform`, `build`, `name`, `video: true`, `screenshot: true`, `network: true` when connecting remotely
    - _Requirements: 10.1, 11.1, 11.2, 11.3, 11.4, 12.1_

  - [~] 8.2 Write property test for LambdaTest WebSocket URL construction (Property 14)
    - **Property 14: LambdaTest WebSocket URL Construction**
    - **Validates: Requirement 11.1**
    - Use `fast-check` to generate arbitrary valid username/access-key pairs and assert the constructed WebSocket URL contains both values in the correct positions

- [x] 9. Create LambdaTest configuration file
  - Create `config/lambdatest.config.ts` as a Playwright `defineConfig` that sets `connectOptions.wsEndpoint` from environment variables and passes LambdaTest capabilities via `launchOptions.args`
  - _Requirements: 11.1, 11.2_

- [x] 10. Implement test case files
  - [x] 10.1 Create `tests/iphone.spec.ts` for TC1
    - Import all four page objects
    - Implement test `'TC1: Search iPhone, add to cart, print price'` using `async ({ page }) => {}`
    - Call `home.navigate()`, `home.search('iPhone 15 Pro')`, `results.waitForResults()`, `results.selectFirstResult()`
    - Call `pdp.getPrice()` and `pdp.getTitle()`, then `console.log` in format `[iPhone 15 Pro] Product: {title} | Price: {price}` before calling `pdp.addToCart()`
    - Call `pdp.waitForCartConfirmation()`, `cart.navigate()`, assert `cart.verifyItemInCart('iPhone')` is `true`
    - _Requirements: 6.1, 6.2, 7.1, 7.2, 7.3, 7.4_

  - [x] 10.2 Create `tests/galaxy.spec.ts` for TC2
    - Import all four page objects
    - Implement test `'TC2: Search Galaxy, add to cart, print price'` using `async ({ page }) => {}`
    - Call `home.navigate()`, `home.search('Samsung Galaxy S24')`, `results.waitForResults()`, `results.selectFirstResult()`
    - Call `pdp.getPrice()` and `pdp.getTitle()`, then `console.log` in format `[Samsung Galaxy S24] Product: {title} | Price: {price}` before calling `pdp.addToCart()`
    - Call `pdp.waitForCartConfirmation()`, `cart.navigate()`, assert `cart.verifyItemInCart('Galaxy')` is `true`
    - _Requirements: 6.1, 6.2, 8.1, 8.2, 8.3, 8.4_

  - [~] 10.3 Write property test for test isolation (Property 10)
    - **Property 10: Test Isolation**
    - **Validates: Requirements 9.2, 9.3**
    - Assert that two parallel browser contexts created by `BrowserFactory` share no cookies, session storage, or cart state

- [x] 11. Checkpoint — Ensure all tests compile and property tests pass
  - Run `tsc --noEmit` to confirm no TypeScript errors
  - Run property-based tests with `npx playwright test --grep @property` (or equivalent) to confirm all pass
  - Ask the user if any questions arise before proceeding.

- [x] 12. Wire everything together and validate `TestResult` output
  - [x] 12.1 Update test files to construct and log a `TestResult` object at the end of each test
    - Populate `testName`, `query`, `productTitle`, `price`, `addedToCart`, `timestamp` fields
    - Validate `price` matches `/^\$[\d,]+(\.\d{2})?$/` before assigning to `TestResult`
    - _Requirements: 13.3, 13.4_

  - [~] 12.2 Write property test for `TestResult` price format (Property 13)
    - **Property 13: TestResult Price Format**
    - **Validates: Requirement 13.3**
    - Use `fast-check` to generate arbitrary completed test executions and assert `TestResult.price` always matches `/^\$[\d,]+(\.\d{2})?$/`

- [x] 13. Create `README.md`
  - Document prerequisites (Node.js version, Playwright install command)
  - Document environment variable setup (copy `.env.example` to `.env`, fill in LambdaTest credentials)
  - Document commands: `npm install`, `npx playwright install`, run locally (`npx playwright test`), run on LambdaTest (`npx playwright test --config=config/lambdatest.config.ts`), run with headed mode (`--headed`), view HTML report (`npx playwright show-report`)
  - Include a brief description of the project structure and the two test cases
  - _Requirements: 14.2, 14.3_

- [x] 14. Final checkpoint — Ensure all tests pass
  - Run `tsc --noEmit` to confirm clean compilation
  - Run the full test suite locally with `npx playwright test --reporter=list`
  - Confirm TC1 and TC2 both pass, prices are logged to console, and cart assertions succeed
  - Ensure all property tests pass
  - Ask the user if any questions arise.

## Notes

- Each task references specific requirements for traceability
- Checkpoints at tasks 6, 11, and 14 ensure incremental validation
- Property tests validate the 14 universal correctness properties defined in the design document
- Unit tests validate specific examples and edge cases for each page object
- The design uses TypeScript throughout — no language selection was needed
