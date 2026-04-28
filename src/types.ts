import { Browser, BrowserContext } from '@playwright/test'

/**
 * Interface for the Amazon home page interactions.
 * Handles navigation to amazon.com and search submission.
 */
export interface IHomePage {
  navigate(): Promise<void>
  search(query: string): Promise<void>
}

/**
 * Interface for the Amazon search results page.
 * Handles waiting for results, selecting products, and counting results.
 */
export interface ISearchResultsPage {
  waitForResults(): Promise<void>
  selectFirstResult(): Promise<void>
  getResultCount(): Promise<number>
}

/**
 * Interface for an Amazon product detail page (PDP).
 * Handles price extraction, title retrieval, and cart actions.
 */
export interface IProductDetailPage {
  getPrice(): Promise<string>
  getTitle(): Promise<string>
  addToCart(): Promise<void>
  waitForCartConfirmation(): Promise<void>
}

/**
 * Interface for the Amazon shopping cart page.
 * Handles cart navigation, item inspection, and verification.
 */
export interface ICartPage {
  navigate(): Promise<void>
  getItemCount(): Promise<number>
  getItemTitles(): Promise<string[]>
  verifyItemInCart(keyword: string): Promise<boolean>
}

/**
 * Configuration for a single search-based test case.
 * Both fields must be non-empty, non-whitespace strings.
 */
export interface SearchConfig {
  query: string
  expectedKeyword: string
}

/**
 * LambdaTest capability options passed when connecting to the cloud grid.
 */
export interface LambdaTestCapabilities {
  browserName: string
  browserVersion: string
  platform: string
  build: string
  name: string
  video: boolean
  screenshot: boolean
  network: boolean
}

/**
 * Result produced at the end of a completed test execution.
 * The price field must match /^\$[\d,]+(\.\d{2})?$/ before assignment.
 */
export interface TestResult {
  testName: string
  query: string
  productTitle: string
  price: string
  addedToCart: boolean
  timestamp: string
}

/**
 * Options for creating a browser instance via BrowserFactory.
 * When remote is true, capabilities must be provided for LambdaTest.
 */
export type BrowserOptions = {
  remote: boolean
  capabilities?: LambdaTestCapabilities
}

/**
 * Interface for the browser factory that abstracts local and remote browser creation.
 */
export interface IBrowserFactory {
  createBrowser(options: BrowserOptions): Promise<Browser>
  createContext(browser: Browser): Promise<BrowserContext>
}
