import { Page } from '@playwright/test'
import { IHomePage } from '../types'

/**
 * Page Object for the Amazon home page.
 * Handles navigation to amazon.com and search submission.
 *
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
 */
export class HomePage implements IHomePage {
  private readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  /**
   * Navigates to https://www.amazon.com and dismisses any cookie/overlay banners
   * that may be present. Banner dismissal is best-effort — missing banners are
   * silently ignored.
   *
   * Requirements: 1.1, 1.2
   */
  async navigate(): Promise<void> {
    await this.page.goto('https://www.amazon.com', { waitUntil: 'domcontentloaded' })

    // Attempt to dismiss common cookie/overlay banners; ignore if not present
    const dismissSelectors = [
      '#sp-cc-accept',
      '[data-action="a-dropdown-button"]',
      'input[name="accept"]',
      '#a-autoid-0',
    ]

    for (const selector of dismissSelectors) {
      try {
        const locator = this.page.locator(selector).first()
        const isVisible = await locator.isVisible({ timeout: 1000 })
        if (isVisible) {
          await locator.click({ timeout: 2000 })
        }
      } catch {
        // Banner not present or not clickable — continue
      }
    }
  }

  /**
   * Types `query` into the Amazon search box and submits the form, then waits
   * for the browser to navigate to a search results URL that contains the
   * encoded query string.
   *
   * @param query - The search term to submit. Must be non-empty and non-whitespace.
   * @throws {Error} If `query` is empty or whitespace-only.
   *
   * Requirements: 1.3, 1.4, 1.5
   */
  async search(query: string): Promise<void> {
    if (!query || query.trim() === '') {
      throw new Error('Search query must not be empty or whitespace-only')
    }

    const searchInput = this.page.locator('#twotabsearchtextbox')
    await searchInput.fill(query)
    await searchInput.press('Enter')

    // Wait for navigation to the search results URL containing the encoded query
    const encodedQuery = encodeURIComponent(query).replace(/%20/g, '+')
    await this.page.waitForURL(
      (url) => url.href.includes(encodeURIComponent(query)) || url.href.includes(encodedQuery),
      { timeout: 30_000 }
    )
  }
}
