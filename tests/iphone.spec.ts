import { test, expect } from '@playwright/test'
import { HomePage } from '../src/pages/HomePage'
import { SearchResultsPage } from '../src/pages/SearchResultsPage'
import { ProductDetailPage } from '../src/pages/ProductDetailPage'
import { CartPage } from '../src/pages/CartPage'
import type { TestResult } from '../src/types'

/**
 * TC1: iPhone Search, Add to Cart, and Price Logging
 *
 * Searches for "iPhone 15 Pro" on Amazon, selects the first organic result,
 * logs the product title and price to the console, adds the item to the cart,
 * and verifies the cart contains an iPhone product.
 *
 * Requirements: 6.1, 6.2, 7.1, 7.2, 7.3, 7.4
 */
test('TC1: Search iPhone, add to cart, print price', async ({ page }) => {
  const home = new HomePage(page)
  const results = new SearchResultsPage(page, 'iPhone 15 Pro')
  const pdp = new ProductDetailPage(page)
  const cart = new CartPage(page)

  // Step 1: Navigate to Amazon and search for iPhone 15 Pro
  await home.navigate()
  await home.search('iPhone 15 Pro')

  // Step 2: Wait for results and select the first organic result
  await results.waitForResults()
  await results.selectFirstResult()

  // Step 3: Extract price and title, log to console before adding to cart
  const price = await pdp.getPrice()
  const title = await pdp.getTitle()

  // Requirement 6.1, 6.2: log exactly once, before addToCart()
  console.log(`[iPhone 15 Pro] Product: ${title} | Price: ${price}`)

  // Step 4: Add to cart and wait for confirmation
  await pdp.addToCart()
  await pdp.waitForCartConfirmation()

  // Step 5: Navigate to cart and verify the item is present
  await cart.navigate()
  const inCart = await cart.verifyItemInCart('iPhone')
  expect(inCart).toBe(true)

  // Construct and log TestResult for traceability (Requirement 13.3, 13.4)
  const testResult: TestResult = {
    testName: 'TC1: Search iPhone, add to cart, print price',
    query: 'iPhone 15 Pro',
    productTitle: title,
    price: price,
    addedToCart: inCart,
    timestamp: new Date().toISOString(),
  }
  console.log('[TC1] TestResult:', JSON.stringify(testResult, null, 2))
})
