/**
 * Thrown when no price element is visible and no offscreen fallback is available
 * on a product detail page (e.g. Amazon shows "See price in cart").
 *
 * Requirements: 3.5
 */
export class PriceNotAvailableError extends Error {
  constructor(message: string = 'Price is not available on this product page') {
    super(message)
    this.name = 'PriceNotAvailableError'
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

/**
 * Thrown when the "Add to Cart" button is not found or not enabled within 5 seconds
 * on a product detail page.
 *
 * Requirements: 4.4
 */
export class AddToCartError extends Error {
  constructor(message: string = 'Add to Cart button was not found or not enabled within 5 seconds') {
    super(message)
    this.name = 'AddToCartError'
    Object.setPrototypeOf(this, new.target.prototype)
  }
}
