import { test, expect } from '@playwright/test'
import { HomePage } from '../src/pages/HomePage'
import { SearchResultsPage } from '../src/pages/SearchResultsPage'
import { ProductDetailPage } from '../src/pages/ProductDetailPage'
import { CartPage } from '../src/pages/CartPage'
import type { TestResult } from '../src/types'

/**
 * TC2: Samsung Galaxy Search, Add to Cart, and Price Logging
 *
 * Searches for "Samsung Galaxy S24" on Amazon, selects the first organic result,
 * logs the product title and price to the console, adds the item to the cart,
 * and verifies the cart contains a Galaxy product.
 *
 * Requirements: 6.1, 6.2, 8.1, 8.2, 8.3, 8.4
 */
test('TC2: Search Galaxy, add to cart, print price', async ({ page }) => {
  const home = new HomePage(page)
  const results = new SearchResultsPage(page, 'Samsung Galaxy S24')
  const pdp = new ProductDetailPage(page)
  const cart = new CartPage(page)

  // Step 1: Navigate to Amazon and search for Samsung Galaxy S24
  await home.navigate()
  await home.search('Samsung Galaxy S24')

  // Step 2: Wait for results and select the first organic result
  await results.waitForResults()
  await results.selectFirstResult()

  // Step 3: Extract price and title, log to console before adding to cart
  const price = await pdp.getPrice()
  const title = await pdp.getTitle()

  // Requirement 6.1, 6.2: log exactly once, before addToCart()
  console.log(`[Samsung Galaxy S24] Product: ${title} | Price: ${price}`)

  // Step 4: Add to cart and wait for confirmation
  await pdp.addToCart()
  await pdp.waitForCartConfirmation()

  // Step 5: Navigate to cart and verify the item is present
  await cart.navigate()
  const inCart = await cart.verifyItemInCart('Galaxy')
  expect(inCart).toBe(true)

  // Construct and log TestResult for traceability (Requirement 13.3, 13.4)
  const testResult: TestResult = {
    testName: 'TC2: Search Galaxy, add to cart, print price',
    query: 'Samsung Galaxy S24',
    productTitle: title,
    price: price,
    addedToCart: inCart,
    timestamp: new Date().toISOString(),
  }
  console.log('[TC2] TestResult:', JSON.stringify(testResult, null, 2))
})
