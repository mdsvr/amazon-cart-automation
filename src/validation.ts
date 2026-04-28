import { SearchConfig } from './types'

/**
 * Validates a `SearchConfig` object, throwing a descriptive `Error` if either
 * `query` or `expectedKeyword` is empty or contains only whitespace.
 *
 * Requirements: 1.5, 13.1, 13.2
 *
 * @param config - The search configuration to validate.
 * @throws {Error} If `query` is empty or whitespace-only.
 * @throws {Error} If `expectedKeyword` is empty or whitespace-only.
 */
export function validateSearchConfig(config: SearchConfig): void {
  if (!config.query || config.query.trim() === '') {
    throw new Error(
      'SearchConfig.query must not be empty or whitespace-only'
    )
  }

  if (!config.expectedKeyword || config.expectedKeyword.trim() === '') {
    throw new Error(
      'SearchConfig.expectedKeyword must not be empty or whitespace-only'
    )
  }
}
