import { defineConfig } from '@playwright/test'
import * as dotenv from 'dotenv'

// Load environment variables from .env file
dotenv.config()

const LT_USERNAME = process.env.LT_USERNAME
const LT_ACCESS_KEY = process.env.LT_ACCESS_KEY

if (!LT_USERNAME || !LT_ACCESS_KEY) {
  throw new Error(
    'LambdaTest configuration error: LT_USERNAME and LT_ACCESS_KEY must be set in your ' +
      'environment or .env file. Copy .env.example to .env and fill in your credentials.',
  )
}

const WS_ENDPOINT = `wss://cdp.lambdatest.com/playwright?user=${LT_USERNAME}&accessKey=${LT_ACCESS_KEY}`

/**
 * Playwright configuration for running tests on the LambdaTest cloud grid.
 *
 * Usage:
 *   npx playwright test --config=config/lambdatest.config.ts
 *
 * Requirements: 11.1, 11.2
 */
export default defineConfig({
  testDir: '../tests',
  fullyParallel: true,
  workers: 2,
  timeout: 120_000,
  use: {
    headless: true,
    viewport: { width: 1280, height: 720 },
    navigationTimeout: 30_000,
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    connectOptions: {
      wsEndpoint: WS_ENDPOINT,
    },
    launchOptions: {
      args: [
        JSON.stringify({
          browserName: 'Chrome',
          browserVersion: 'latest',
          'LT:Options': {
            platform: 'Windows 10',
            build: 'Amazon Cart Automation',
            name: 'Cart Test',
            video: true,
            screenshot: true,
            network: true,
          },
        }),
      ],
    },
  },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
})
