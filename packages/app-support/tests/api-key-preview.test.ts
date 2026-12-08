import { describe, expect, it } from 'vitest'

import { apiKeyPreview } from '../src/index.js'

describe('apiKeyPreview', () => {
  it('shows the first eleven characters, as Portal does, and none of the rest', () => {
    expect(apiKeyPreview(`tp_AbCdEfGh${'x'.repeat(56)}`)).toBe('tp_AbCdEfGh••••')
  })
})
