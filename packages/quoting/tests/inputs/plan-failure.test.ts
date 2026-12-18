import { describe, expect, it } from 'vitest'
import {
  failureCauseOf,
  isPermanentPlanFailure,
  OUT_OF_CREDIT,
  RATE_LIMITED,
  refusalWordsFor,
} from '../../src/inputs/plan-failure'
import { canRetry } from '../../src/model/part-state'

describe('a refusal by Toolpath’s status', () => {
  it('is worded for an organization out of credit (402) and for requests slowed down (429)', () => {
    expect(refusalWordsFor(402)).toBe(OUT_OF_CREDIT)
    expect(refusalWordsFor(429)).toBe(RATE_LIMITED)
  })

  it('has no words for any other status, which stay as Toolpath said them', () => {
    for (const status of [400, 401, 403, 404, 409, 500, 502, 503]) {
      expect(refusalWordsFor(status)).toBeNull()
    }
  })

  it('names its cause from the words it was recorded in', () => {
    expect(failureCauseOf(OUT_OF_CREDIT)).toBe('out_of_credit')
    expect(failureCauseOf(RATE_LIMITED)).toBe('rate_limited')
    expect(failureCauseOf('Toolpath could not calculate this part.')).toBeNull()
    expect(failureCauseOf(null)).toBeNull()
  })

  it('can be tried again once the credit is back or the wait is over', () => {
    expect(isPermanentPlanFailure(OUT_OF_CREDIT)).toBe(false)
    expect(isPermanentPlanFailure(RATE_LIMITED)).toBe(false)
    expect(canRetry({ kind: 'plan_failed', error: OUT_OF_CREDIT })).toBe(true)
  })
})
