import { Page } from '@playwright/test'
import { ICartPage } from '../types'

const CART_URL = 'https://www.amazon.com/cart'
const CART_ITEM_SELECTOR = '.sc-list-item'
const CART_ITEM_ACTIVE_SELECTOR = '[data-name="Active Items"] .sc-list-item'
const CART_ITEM_TITLE_SELECTOR = '.sc-product-title'
const CART_ITEM_TITLE_FALLBACK_SELECTOR = '.a-truncate-full'
const CART_LOAD_TIMEOUT_MS = 10_000

/**
 * Page Object for the Amazon shopping cart page.
 * Handles cart navigation, item inspection, and verification.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
 */
export class CartPage implements ICartPage {
  private readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  /**
   * Navigates to the Amazon cart page regardless of the current URL.
   * Waits for the page to finish loading before returning.
   *
   * Requirements: 5.1
   */
  async navigate(): Promise<void> {
    await this.page.goto(CART_URL, { waitUntil: 'domcontentloaded', timeout: CART_LOAD_TIMEOUT_MS })
  }

  /**
   * Returns the count of cart item rows on the page.
   * Prefers items scoped to the "Active Items" section; falls back to all
   * `.sc-list-item` elements if the scoped selector returns nothing.
   *
   * Requirements: 5.2
   */
  async getItemCount(): Promise<number> {
    // Try the scoped selector first (active items section)
    const activeItems = this.page.locator(CART_ITEM_ACTIVE_SELECTOR)
    const activeCount = await activeItems.count()

    if (activeCount > 0) {
      return activeCount
    }

    // Fall back to the broader cart item selector
    return this.page.locator(CART_ITEM_SELECTOR).count()
  }

  /**
   * Returns an array of title strings extracted from cart item elements.
   * Reads `.sc-product-title` within each item; falls back to `.a-truncate-full`
   * if the primary selector yields no text.
   *
   * Requirements: 5.3
   */
  async getItemTitles(): Promise<string[]> {
    // Resolve which item container selector has results
    const activeItems = this.page.locator(CART_ITEM_ACTIVE_SELECTOR)
    const activeCount = await activeItems.count()
    const itemsLocator = activeCount > 0
      ? activeItems
      : this.page.locator(CART_ITEM_SELECTOR)

    const count = await itemsLocator.count()
    const titles: string[] = []

    for (let i = 0; i < count; i++) {
      const item = itemsLocator.nth(i)

      // Try primary title selector
      const primaryTitle = item.locator(CART_ITEM_TITLE_SELECTOR).first()
      const primaryVisible = await primaryTitle.isVisible({ timeout: 1000 }).catch(() => false)

      if (primaryVisible) {
        const text = await primaryTitle.innerText()
        titles.push(text.trim())
        continue
      }

      // Fall back to truncate-full selector
      const fallbackTitle = item.locator(CART_ITEM_TITLE_FALLBACK_SELECTOR).first()
      const fallbackVisible = await fallbackTitle.isVisible({ timeout: 1000 }).catch(() => false)

      if (fallbackVisible) {
        const text = await fallbackTitle.innerText()
        titles.push(text.trim())
        continue
      }

      // If neither selector yields text, push an empty string to preserve index alignment
      titles.push('')
    }

    return titles
  }

  /**
   * Returns `true` if any cart item title contains `keyword` using a
   * case-insensitive comparison; returns `false` otherwise.
   * Does not mutate cart state.
   *
   * Requirements: 5.4, 5.5, 5.6
   */
  async verifyItemInCart(keyword: string): Promise<boolean> {
    const titles = await this.getItemTitles()
    const lowerKeyword = keyword.toLowerCase()
    return titles.some((title) => title.toLowerCase().includes(lowerKeyword))
  }
}
