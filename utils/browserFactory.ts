import 'dotenv/config'
import { chromium } from 'playwright'
import type { Browser, BrowserContext } from '@playwright/test'
import type { IBrowserFactory, BrowserOptions, LambdaTestCapabilities } from '../src/types'

/**
 * Default LambdaTest capabilities used when connecting to the cloud grid.
 */
const DEFAULT_LT_CAPABILITIES: LambdaTestCapabilities = {
  browserName: 'Chrome',
  browserVersion: 'latest',
  platform: 'Windows 10',
  build: 'Amazon Cart Automation',
  name: 'Cart Test',
  video: true,
  screenshot: true,
  network: true,
}

/**
 * Factory that creates Playwright Browser instances for either local Chromium
 * or the LambdaTest cloud grid, and provides isolated BrowserContext creation.
 */
export class BrowserFactory implements IBrowserFactory {
  /**
   * Creates a browser instance.
   *
   * - When `options.remote` is `false`: launches a local Chromium browser.
   * - When `options.remote` is `true`: reads `LT_USERNAME` and `LT_ACCESS_KEY`
   *   from the environment, constructs the LambdaTest WebSocket endpoint, and
   *   connects to the remote browser via CDP.
   *
   * @param options - Configuration controlling local vs. remote execution.
   * @returns A Playwright `Browser` instance ready for use.
   * @throws {Error} If `remote` is `true` and either `LT_USERNAME` or
   *   `LT_ACCESS_KEY` is not set in the environment.
   */
  async createBrowser(options: BrowserOptions): Promise<Browser> {
    if (!options.remote) {
      return chromium.launch()
    }

    const username = process.env.LT_USERNAME
    const accessKey = process.env.LT_ACCESS_KEY

    if (!username) {
      throw new Error(
        'LambdaTest configuration error: LT_USERNAME environment variable is not set. ' +
          'Please copy .env.example to .env and provide your LambdaTest username.',
      )
    }

    if (!accessKey) {
      throw new Error(
        'LambdaTest configuration error: LT_ACCESS_KEY environment variable is not set. ' +
          'Please copy .env.example to .env and provide your LambdaTest access key.',
      )
    }

    const wsEndpoint = `wss://cdp.lambdatest.com/playwright?user=${username}&accessKey=${accessKey}`

    const capabilities: LambdaTestCapabilities = options.capabilities ?? DEFAULT_LT_CAPABILITIES

    return chromium.connect(wsEndpoint, {
      headers: {
        'LT:Options': JSON.stringify(capabilities),
      },
    })
  }

  /**
   * Creates a new isolated `BrowserContext` from the given browser instance.
   *
   * Each context has its own cookies, storage, and session — suitable for
   * running independent test cases in parallel without shared state.
   *
   * @param browser - An active Playwright `Browser` instance.
   * @returns A new `BrowserContext`.
   */
  async createContext(browser: Browser): Promise<BrowserContext> {
    return browser.newContext()
  }
}
