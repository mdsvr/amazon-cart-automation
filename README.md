# Amazon Cart Automation

A Playwright + TypeScript end-to-end test suite that automates Amazon.com shopping cart workflows for iPhone and Samsung Galaxy products. Both test cases run in parallel using the Page Object Model pattern, with optional execution on the LambdaTest cloud grid.

---

## Project Structure

```
amazon-cart-automation/
├── src/
│   ├── pages/
│   │   ├── HomePage.ts           # Amazon home page — navigation & search
│   │   ├── SearchResultsPage.ts  # Search results — result selection & count
│   │   ├── ProductDetailPage.ts  # Product detail page — price, title, add to cart
│   │   └── CartPage.ts           # Shopping cart — navigation & item verification
│   ├── types.ts                  # Shared TypeScript interfaces and data models
│   ├── errors.ts                 # Custom error classes
│   └── validation.ts             # SearchConfig validation utility
├── tests/
│   ├── iphone.spec.ts            # TC1: iPhone 15 Pro search and cart workflow
│   └── galaxy.spec.ts            # TC2: Samsung Galaxy S24 search and cart workflow
├── config/
│   └── lambdatest.config.ts      # Playwright config for LambdaTest cloud execution
├── utils/
│   └── browserFactory.ts         # Browser factory for local and remote execution
├── .env.example                  # Template for required environment variables
├── playwright.config.ts          # Default Playwright config (local Chromium)
├── package.json
└── tsconfig.json
```

---

## Test Cases

| ID  | Description                                              | Assertion                              |
|-----|----------------------------------------------------------|----------------------------------------|
| TC1 | Search "iPhone 15 Pro", add to cart, log price           | `verifyItemInCart("iPhone")` → `true`  |
| TC2 | Search "Samsung Galaxy S24", add to cart, log price      | `verifyItemInCart("Galaxy")` → `true`  |

Both tests run in parallel (one worker each) with fully isolated browser contexts — no shared cookies, session, or cart state.

---

## Prerequisites

- **Node.js** v18 or later ([nodejs.org](https://nodejs.org))
- **npm** v9 or later (bundled with Node.js)

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Install Playwright browsers

```bash
npx playwright install
```

### 3. Configure environment variables (LambdaTest only)

Copy the example file and fill in your LambdaTest credentials:

```bash
cp .env.example .env
```

Open `.env` and set:

```
LT_USERNAME=your_lambdatest_username
LT_ACCESS_KEY=your_lambdatest_access_key
```

> Your credentials are available in the [LambdaTest dashboard](https://accounts.lambdatest.com/detail/profile). The `.env` file is git-ignored and will never be committed.

---

## Running Tests

### Run locally (headless Chromium)

```bash
npx playwright test
```

### Run locally with a visible browser window

```bash
npx playwright test --headed
```

### Run on LambdaTest cloud grid

Requires `LT_USERNAME` and `LT_ACCESS_KEY` to be set in `.env`.

```bash
npx playwright test --config=config/lambdatest.config.ts
```

### View the HTML report after a run

```bash
npx playwright show-report
```

---

## Console Output

Each test logs the product title and price to the console before adding to cart:

```
[iPhone 15 Pro] Product: Apple iPhone 15 Pro, 128 GB, Black Titanium | Price: $999.00
[Samsung Galaxy S24] Product: Samsung Galaxy S24 5G, 128GB, Onyx Black | Price: $799.99
```

---

## Architecture

Tests use the **Page Object Model** pattern. Each page class encapsulates selectors and interactions for a single Amazon page, keeping test logic clean and selectors easy to maintain.

```
Test (iphone.spec.ts / galaxy.spec.ts)
  └── HomePage       → navigate(), search()
  └── SearchResultsPage → waitForResults(), selectFirstResult()
  └── ProductDetailPage → getTitle(), getPrice(), addToCart(), waitForCartConfirmation()
  └── CartPage       → navigate(), verifyItemInCart()
```

Parallel execution is handled by Playwright's built-in worker model — each test file runs in its own worker with an isolated browser context.
