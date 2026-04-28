import { Page } from '@playwright/test'
import { ISearchResultsPage } from '../types'

const RESULT_SELECTOR = "[data-component-type='s-search-result']"
const SPONSORED_SELECTOR = '.s-sponsored-label-info-icon'
const RESULT_LINK_SELECTOR = 'h2 a'
const WAIT_TIMEOUT_MS = 10_000

/**
 * Page Object for the Amazon search results page.
 * Handles waiting for product cards to render, selecting the first organic
 * (non-sponsored) result, and reporting the result count.
 *
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6
 */
export class SearchResultsPage implements ISearchResultsPage {
  private readonly page: Page
  private readonly query?: string

  /**
   * @param page  - Playwright Page instance.
   * @param query - Optional search query string used in timeout error messages.
   */
  constructor(page: Page, query?: string) {
    this.page = page
    this.query = query
  }

  /**
   * Waits up to 10 seconds for at least one search result card to become visible.
   * Throws a descriptive error (including the search query when available) if no
   * results appear within the timeout.
   *
   * Requirements: 2.1, 2.4, 2.5
   */
  async waitForResults(): Promise<void> {
    const firstResult = this.page.locator(RESULT_SELECTOR).first()

    try {
      await firstResult.waitFor({ state: 'visible', timeout: WAIT_TIMEOUT_MS })
    } catch {
      const queryInfo = this.query ? ` for query "${this.query}"` : ''
      throw new Error(
        `No search results appeared within ${WAIT_TIMEOUT_MS / 1000}s${queryInfo}. ` +
          'The page may have returned zero results, a CAPTCHA, or a "Did you mean?" page.'
      )
    }
  }

  /**
   * Iterates result cards in document order and clicks the `h2 a` link of the
   * first non-sponsored result (one without a visible `.s-sponsored-label-info-icon`).
   * Falls back to clicking the first result if every card is sponsored.
   *
   * Requirements: 2.2, 2.3
   */
  async selectFirstResult(): Promise<void> {
    const results = this.page.locator(RESULT_SELECTOR)
    const count = await results.count()

    for (let i = 0; i < count; i++) {
      const item = results.nth(i)
      const isSponsored = await item.locator(SPONSORED_SELECTOR).isVisible()

      if (!isSponsored) {
        await item.locator(RESULT_LINK_SELECTOR).first().click()
        return
      }
    }

    // Fallback: all results are sponsored — click the first one anyway
    await results.first().locator(RESULT_LINK_SELECTOR).first().click()
  }

  /**
   * Returns the number of `[data-component-type='s-search-result']` elements
   * currently rendered on the page.
   *
   * Requirements: 2.6
   */
  async getResultCount(): Promise<number> {
    return this.page.locator(RESULT_SELECTOR).count()
  }
}
