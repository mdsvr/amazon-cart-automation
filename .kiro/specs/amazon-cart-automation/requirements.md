# Requirements Document

## Introduction

This document defines the requirements for the **Amazon Cart Automation** test suite. The suite automates two end-to-end shopping cart workflows on Amazon.com — one for an iPhone product and one for a Samsung Galaxy device — using Playwright (TypeScript) with the Page Object Model pattern. Both test cases execute in parallel, and the suite optionally runs on the LambdaTest cloud grid. The project is hosted in a public GitHub repository with a README.

Requirements are derived from the approved design document and cover navigation, search, product interaction, cart verification, parallel execution, LambdaTest integration, data validation, console output, and project documentation.

---

## Glossary

- **System**: The Amazon Cart Automation test suite as a whole.
- **HomePage**: The Page Object representing `https://www.amazon.com`, responsible for navigation and search submission.
- **SearchResultsPage**: The Page Object representing the Amazon search results listing page.
- **ProductDetailPage**: The Page Object representing an individual Amazon product detail page (PDP).
- **CartPage**: The Page Object representing the Amazon shopping cart page (`/cart`).
- **BrowserFactory**: The component that creates and configures Playwright browser instances for local or LambdaTest remote execution.
- **SearchConfig**: The data model holding a search query and expected cart keyword for a single test case.
- **TestResult**: The data model produced at the end of a test execution, containing the product title, price, and cart status.
- **Price_String**: A string matching the pattern `/^\$[\d,]+\.\d{2}$/` (e.g., `$999.99`).
- **TC1**: Test Case 1 — iPhone search, add to cart, and price logging.
- **TC2**: Test Case 2 — Samsung Galaxy search, add to cart, and price logging.
- **LambdaTest**: The cloud browser grid used for remote cross-browser test execution.
- **Worker**: An isolated Playwright worker process that owns a single browser context.
- **Sponsored_Result**: A search result card marked with a sponsored label (`.s-sponsored-label-info-icon`).
- **Organic_Result**: A search result card that is not a Sponsored_Result.

---

## Requirements

### Requirement 1: Home Page Navigation and Search

**User Story:** As a test engineer, I want the automation to navigate to Amazon and submit a search query, so that the test can reach the correct product listing page.

#### Acceptance Criteria

1. WHEN `HomePage.navigate()` is called, THE HomePage SHALL load the page at `https://www.amazon.com` regardless of the browser's prior URL.
2. WHEN `HomePage.navigate()` is called multiple times in sequence, THE HomePage SHALL always result in the browser being on `https://www.amazon.com` (idempotent navigation).
3. WHEN `HomePage.search(query)` is called with a non-empty string, THE HomePage SHALL type the query into the search input and submit the search form.
4. WHEN `HomePage.search(query)` is called, THE HomePage SHALL navigate to a URL that encodes and contains the submitted query string.
5. IF `HomePage.search(query)` is called with an empty string or a string composed entirely of whitespace, THEN THE HomePage SHALL throw a validation error and not submit the search form.

---

### Requirement 2: Search Results Interaction

**User Story:** As a test engineer, I want the automation to select the first relevant product from search results, so that the test proceeds to a real product detail page.

#### Acceptance Criteria

1. WHEN search results are loading, THE SearchResultsPage SHALL wait for product card elements (`[data-component-type='s-search-result']`) to be visible before proceeding.
2. WHEN `SearchResultsPage.selectFirstResult()` is called and Organic_Results are present, THE SearchResultsPage SHALL click the product link of the first Organic_Result in document order.
3. WHEN `SearchResultsPage.selectFirstResult()` is called, THE SearchResultsPage SHALL never skip an Organic_Result in favour of a later one — the selected result SHALL have the lowest index among all Organic_Results.
4. IF no Organic_Results are present, THEN THE SearchResultsPage SHALL fall back to clicking the first available result regardless of sponsorship status.
5. IF the search results page contains zero product cards after a 10-second wait, THEN THE SearchResultsPage SHALL fail with a descriptive timeout error and log the search query.
6. THE SearchResultsPage SHALL provide a `getResultCount()` method that returns a non-negative integer equal to the number of product card elements rendered on the page.

---

### Requirement 3: Product Price Extraction

**User Story:** As a test engineer, I want the automation to extract and validate the product price from the detail page, so that the price can be logged to the console before adding the item to the cart.

#### Acceptance Criteria

1. WHEN a product detail page is loaded and the price is rendered as split whole and fractional elements (`.a-price-whole`, `.a-price-fraction`), THE ProductDetailPage SHALL combine them into a single Price_String.
2. IF the split price elements are not visible, THEN THE ProductDetailPage SHALL fall back to extracting the price from the first `.a-offscreen` element.
3. THE ProductDetailPage.getPrice() SHALL return a Price_String matching `/^\$[\d,]+\.\d{2}$/` for any valid product detail page.
4. THE ProductDetailPage.getPrice() SHALL not click, navigate, or otherwise mutate the page state.
5. IF no price element is visible and no offscreen fallback is available, THEN THE ProductDetailPage SHALL throw a `PriceNotAvailableError` with a descriptive message, and no cart action SHALL be attempted.

---

### Requirement 4: Add to Cart

**User Story:** As a test engineer, I want the automation to add the selected product to the cart, so that the cart state can be verified.

#### Acceptance Criteria

1. WHEN `ProductDetailPage.addToCart()` is called, THE ProductDetailPage SHALL click the "Add to Cart" button.
2. WHEN the "Add to Cart" button is clicked, THE ProductDetailPage SHALL wait for the cart confirmation modal or redirect before returning.
3. WHEN a product is successfully added via `ProductDetailPage.addToCart()`, THE cart item count SHALL increase by exactly 1.
4. IF the "Add to Cart" button is not found or not enabled within 5 seconds, THEN THE ProductDetailPage SHALL throw an `AddToCartError` and Playwright SHALL capture a screenshot automatically.

---

### Requirement 5: Cart Verification

**User Story:** As a test engineer, I want the automation to verify that the correct product appears in the cart, so that the end-to-end workflow is confirmed.

#### Acceptance Criteria

1. WHEN `CartPage.navigate()` is called, THE CartPage SHALL load the Amazon cart page at `/cart` regardless of the browser's prior URL.
2. THE CartPage SHALL provide a `getItemCount()` method that returns a non-negative integer equal to the number of items currently in the cart.
3. THE CartPage SHALL provide a `getItemTitles()` method that returns an array of strings, each containing the title of one cart item.
4. WHEN `CartPage.verifyItemInCart(keyword)` is called, THE CartPage SHALL return `true` if any cart item title contains `keyword` using a case-insensitive comparison.
5. WHEN `CartPage.verifyItemInCart(keyword)` is called with a keyword not present in any cart item title, THE CartPage SHALL return `false`.
6. THE CartPage.verifyItemInCart() SHALL not modify cart contents, item count, or page state.

---

### Requirement 6: Console Price Logging

**User Story:** As a test engineer, I want the product title and price printed to the console during each test, so that the output is visible in the test run log.

#### Acceptance Criteria

1. WHEN a product price is obtained, THE System SHALL call `console.log` with a message containing the product title and the Price_String in the format `[{query}] Product: {title} | Price: {price}`.
2. THE System SHALL call `console.log` with the price message exactly once per test execution, before `ProductDetailPage.addToCart()` is invoked.

---

### Requirement 7: Test Case 1 — iPhone Workflow

**User Story:** As a stakeholder, I want an automated test that searches for an iPhone, adds it to the cart, and logs the price, so that the iPhone cart workflow is validated.

#### Acceptance Criteria

1. WHEN TC1 executes, THE System SHALL call `HomePage.search()` with the query `"iPhone 15 Pro"`.
2. WHEN TC1 executes, THE System SHALL select the first Organic_Result from the search results page.
3. WHEN TC1 executes, THE System SHALL log the product title and Price_String to the console before adding the item to the cart.
4. WHEN TC1 executes, THE System SHALL add the selected product to the cart and verify that `CartPage.verifyItemInCart("iPhone")` returns `true`.

---

### Requirement 8: Test Case 2 — Galaxy Workflow

**User Story:** As a stakeholder, I want an automated test that searches for a Samsung Galaxy device, adds it to the cart, and logs the price, so that the Galaxy cart workflow is validated.

#### Acceptance Criteria

1. WHEN TC2 executes, THE System SHALL call `HomePage.search()` with the query `"Samsung Galaxy S24"`.
2. WHEN TC2 executes, THE System SHALL select the first Organic_Result from the search results page.
3. WHEN TC2 executes, THE System SHALL log the product title and Price_String to the console before adding the item to the cart.
4. WHEN TC2 executes, THE System SHALL add the selected product to the cart and verify that `CartPage.verifyItemInCart("Galaxy")` returns `true`.

---

### Requirement 9: Parallel Execution

**User Story:** As a test engineer, I want TC1 and TC2 to run simultaneously in separate worker processes, so that the total suite execution time is minimised.

#### Acceptance Criteria

1. THE System SHALL execute TC1 and TC2 in parallel using Playwright's `fullyParallel: true` configuration with `workers: 2`.
2. WHILE parallel tests are running, THE System SHALL assign each test case its own isolated browser context with independent cookies, session storage, and cart state.
3. WHILE parallel tests are running, THE state (cookies, cart contents, session) of one Worker SHALL not be observable or modifiable by the other Worker.

---

### Requirement 10: Local Execution

**User Story:** As a developer, I want to run the test suite locally against a Chromium browser, so that I can develop and debug without cloud credentials.

#### Acceptance Criteria

1. WHEN `BrowserFactory.createBrowser()` is called with `remote: false`, THE BrowserFactory SHALL launch a local Playwright Chromium browser instance.
2. THE System SHALL default to headless mode for local execution, with a `--headed` flag available for debugging.
3. THE System SHALL apply a navigation timeout of 30 seconds and an action timeout of 10 seconds for local execution.

---

### Requirement 11: LambdaTest Cloud Execution

**User Story:** As a test engineer, I want to run the test suite on the LambdaTest cloud grid, so that tests execute on a real remote browser with video and screenshot capture.

#### Acceptance Criteria

1. WHEN `BrowserFactory.createBrowser()` is called with `remote: true`, THE BrowserFactory SHALL read `LT_USERNAME` and `LT_ACCESS_KEY` from environment variables and construct the WebSocket endpoint URL `wss://cdp.lambdatest.com/playwright?user={LT_USERNAME}&accessKey={LT_ACCESS_KEY}`.
2. WHEN connecting to LambdaTest, THE BrowserFactory SHALL pass capabilities including `browserName`, `browserVersion`, `platform`, `build`, `name`, `video: true`, `screenshot: true`, and `network: true`.
3. IF `LT_USERNAME` or `LT_ACCESS_KEY` are absent from the environment, THEN THE BrowserFactory SHALL throw a descriptive configuration error before attempting any connection.
4. IF the WebSocket connection to LambdaTest fails, THEN THE BrowserFactory SHALL throw with the underlying WebSocket error message to aid diagnosis.

---

### Requirement 12: Credential and Secret Management

**User Story:** As a developer, I want LambdaTest credentials managed securely, so that secrets are never committed to the repository.

#### Acceptance Criteria

1. THE System SHALL load `LT_USERNAME` and `LT_ACCESS_KEY` exclusively from a `.env` file or environment variables, never from committed source files.
2. THE project SHALL include a `.env` file in `.gitignore` to prevent accidental credential commits.
3. THE project SHALL include a `.env.example` file with placeholder values documenting the required environment variables.

---

### Requirement 13: Data Model Validation

**User Story:** As a developer, I want the SearchConfig and TestResult data models to enforce valid inputs and outputs, so that invalid data does not propagate through the test suite.

#### Acceptance Criteria

1. IF a `SearchConfig` is constructed with a `query` that is empty or composed entirely of whitespace, THEN THE System SHALL reject it with a validation error.
2. IF a `SearchConfig` is constructed with an `expectedKeyword` that is empty or composed entirely of whitespace, THEN THE System SHALL reject it with a validation error.
3. THE `TestResult.price` field SHALL match the pattern `/^\$[\d,]+(\.\d{2})?$/` for any completed test execution.
4. THE `TestResult.addedToCart` field SHALL be `true` for any test execution that is considered passing.

---

### Requirement 14: Project Structure and Documentation

**User Story:** As a contributor, I want the project to follow the defined directory structure and include a comprehensive README, so that anyone can clone and run the suite without prior knowledge of the codebase.

#### Acceptance Criteria

1. THE project SHALL be organised with source files under `src/pages/`, test files under `tests/`, configuration under `config/`, and utilities under `utils/`.
2. THE project SHALL include a `README.md` containing setup instructions, environment variable configuration steps, and commands to run tests locally and on LambdaTest.
3. THE project SHALL be hosted in a public GitHub repository accessible without authentication.
4. THE project SHALL include a `package.json` with all dependencies pinned to exact minor versions to ensure reproducible builds.
