import type { FC, ReactElement } from 'react'
import {
  comparisonChoices,
  type Rule,
  type RuleOp,
  highOf,
  OP_TITLES,
  rangeEnd,
  rangeHighChoices,
  withOp,
} from '@toolpath/rules'
import { Picker } from './picker'

const COMPARISONS = comparisonChoices()
const RANGE_HIGH = rangeHighChoices()

/**
 * The comparison after the measure. One-sided, every comparison and "range".
 * In a range it is the high end — `L/D ≤ 8` — and, like the low end, offers
 * the one-sided comparisons under a heading of their own, to leave the range by.
 */
export const Comparison: FC<{
  rule: Rule
  ranged: boolean
  onChange: (rule: Rule) => void
}> = ({ rule, ranged, onChange }): ReactElement =>
  ranged ? (
    <Picker
      label="High end"
      title={OP_TITLES[highOf(rule)]}
      value={highOf(rule)}
      choices={RANGE_HIGH}
      onChange={(value) =>
        onChange(rangeEnd(rule, value, (op) => ({ maxInclusive: op === 'lte' })))
      }
    />
  ) : (
    <Picker
      label="Comparison"
      title={OP_TITLES[rule.op]}
      value={rule.op}
      choices={COMPARISONS}
      onChange={(value) => onChange(withOp(rule, value as RuleOp))}
    />
  )
