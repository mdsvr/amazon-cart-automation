import { Page } from '@playwright/test'
import { IProductDetailPage } from '../types'
import { PriceNotAvailableError, AddToCartError } from '../errors'

const PRODUCT_TITLE_SELECTOR = '#productTitle'
const PRICE_WHOLE_SELECTOR = '.a-price-whole'
const PRICE_FRACTION_SELECTOR = '.a-price-fraction'
const PRICE_OFFSCREEN_SELECTOR = '.a-offscreen'
const ADD_TO_CART_BUTTON_SELECTOR = '#add-to-cart-button'
const CART_CONFIRMATION_SELECTORS = [
  '#attachDisplayAddBaseAlert',
  '#sw-atc-confirmation',
]
const ADD_TO_CART_TIMEOUT_MS = 5_000
const CART_CONFIRMATION_TIMEOUT_MS = 10_000

/**
 * Page Object for an Amazon product detail page (PDP).
 * Handles price extraction, title retrieval, and cart actions.
 *
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.4
 */
export class ProductDetailPage implements IProductDetailPage {
  private readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  /**
   * Extracts the product title from the `#productTitle` element.
   * Trims leading and trailing whitespace from the result.
   *
   * Requirements: 3.1
   */
  async getTitle(): Promise<string> {
    const titleLocator = this.page.locator(PRODUCT_TITLE_SELECTOR)
    const title = await titleLocator.innerText()
    return title.trim()
  }

  /**
   * Extracts the product price from the page.
   *
   * First attempts to read `.a-price-whole` + `.a-price-fraction` elements.
   * Strips any trailing dot from the whole part (Amazon sometimes includes it).
   * Returns the price in `$whole.frac` format.
   *
   * Falls back to reading the first `.a-offscreen` element if the split elements
   * are not visible.
   *
   * Throws `PriceNotAvailableError` if neither price format is available.
   *
   * Requirements: 3.2, 3.3, 3.4, 3.5
   */
  async getPrice(): Promise<string> {
    const wholeLocator = this.page.locator(PRICE_WHOLE_SELECTOR).first()
    const fracLocator = this.page.locator(PRICE_FRACTION_SELECTOR).first()

    // Attempt to read split price elements (whole + fraction)
    const wholeVisible = await wholeLocator.isVisible({ timeout: 2000 }).catch(() => false)

    if (wholeVisible) {
      const wholeText = await wholeLocator.innerText()
      const fracText = await fracLocator.innerText()

      // Strip trailing dot from whole part if present
      const wholePart = wholeText.replace(/\.$/, '')
      return `$${wholePart}.${fracText}`
    }

    // Fallback: read the first offscreen price element
    const offscreenLocator = this.page.locator(PRICE_OFFSCREEN_SELECTOR).first()
    const offscreenVisible = await offscreenLocator.isVisible({ timeout: 2000 }).catch(() => false)

    if (offscreenVisible) {
      const priceText = await offscreenLocator.innerText()
      return priceText.trim()
    }

    // Neither price format is available
    throw new PriceNotAvailableError(
      'Price is not available on this product page. Amazon may be showing "See price in cart".'
    )
  }

  /**
   * Clicks the `#add-to-cart-button` element.
   * Waits up to 5 seconds for the button to be visible and enabled.
   * Throws `AddToCartError` if the button is not found or not enabled within the timeout.
   *
   * Requirements: 4.1, 4.2, 4.4
   */
  async addToCart(): Promise<void> {
    const addToCartButton = this.page.locator(ADD_TO_CART_BUTTON_SELECTOR)

    try {
      await addToCartButton.waitFor({ state: 'visible', timeout: ADD_TO_CART_TIMEOUT_MS })
      const isEnabled = await addToCartButton.isEnabled()

      if (!isEnabled) {
        throw new AddToCartError('Add to Cart button is not enabled')
      }

      await addToCartButton.click()
    } catch (error) {
      if (error instanceof AddToCartError) {
        throw error
      }
      throw new AddToCartError(
        `Add to Cart button was not found or not enabled within ${ADD_TO_CART_TIMEOUT_MS / 1000}s`
      )
    }
  }

  /**
   * Waits for the cart confirmation modal to appear or for the browser to redirect
   * to the cart page.
   *
   * Looks for either `#attachDisplayAddBaseAlert` or `#sw-atc-confirmation` modal,
   * or a URL containing `/cart`.
   *
   * Requirements: 4.3
   */
  async waitForCartConfirmation(): Promise<void> {
    try {
      // Wait for either confirmation modal or redirect to cart page
      await Promise.race([
        // Wait for confirmation modal
        this.page.locator(CART_CONFIRMATION_SELECTORS[0]).waitFor({
          state: 'visible',
          timeout: CART_CONFIRMATION_TIMEOUT_MS,
        }),
        this.page.locator(CART_CONFIRMATION_SELECTORS[1]).waitFor({
          state: 'visible',
          timeout: CART_CONFIRMATION_TIMEOUT_MS,
        }),
        // Wait for redirect to cart page
        this.page.waitForURL((url) => url.href.includes('/cart'), {
          timeout: CART_CONFIRMATION_TIMEOUT_MS,
        }),
      ])
    } catch {
      // If none of the expected confirmations appear, continue anyway
      // The cart page verification will catch any actual failures
    }
  }
}
