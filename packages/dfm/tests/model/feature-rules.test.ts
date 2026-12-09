import { describe, expect, it } from 'vitest'
import {
  breaks,
  describeRule,
  formatMeasured,
  fromField,
  lowValueOf,
  makeRule,
  metricInfo,
  parseRules,
  withMetric,
  withOp,
  withSubject,
  type Rule,
  type RuleQuantity,
} from '@toolpath/rules'
import { MILLING_RULES } from '../../src/model/dfm-metrics.js'
import { TURNING_RULES } from '../../src/model/turning-metrics.js'

/*
 * The feature vocabulary in `@toolpath/rules`' machinery: its measures,
 * starting values and subjects as rules are made, edited, typed and read.
 */

const rule = (over: Partial<Rule> = {}): Rule =>
  ({
    id: 'r1',
    target: 'feature',
    subject: 'hole',
    metric: 'ld',
    op: 'gte',
    value: 8,
    color: 'yellow',
    ...over,
  }) as Rule

/** Whether a figure breaks a rule on a measure of this quantity. */
const breaksAs = (checked: Rule, quantity: RuleQuantity, value: number): boolean =>
  breaks(checked, { quantity }, value)

const metric = (key: string) => metricInfo(key, MILLING_RULES)!

describe('breaks: one measured figure against a rule', () => {
  it('reads ≥ > ≤ < at the boundary', () => {
    expect(breaksAs(rule({ op: 'gte', value: 8 }), 'ratio', 8)).toBe(true)
    expect(breaksAs(rule({ op: 'gt', value: 8 }), 'ratio', 8)).toBe(false)
    expect(breaksAs(rule({ op: 'lte', value: 8 }), 'ratio', 8)).toBe(true)
    expect(breaksAs(rule({ op: 'lt', value: 8 }), 'ratio', 8)).toBe(false)
  })

  it('counts equal as within half a percent, and not equal as outside it', () => {
    expect(breaksAs(rule({ op: 'eq', value: 100 }), 'length', 100.4)).toBe(true)
    expect(breaksAs(rule({ op: 'eq', value: 100 }), 'length', 100.6)).toBe(false)
    expect(breaksAs(rule({ op: 'ne', value: 100 }), 'length', 100.6)).toBe(true)
    expect(breaksAs(rule({ op: 'eq', value: 0 }), 'length', 1e-7)).toBe(true)
  })

  it('holds a range at ≤ and < by default, and moves either end', () => {
    const band: Rule = {
      ...rule(),
      op: 'between',
      min: 4,
      max: 8,
      minInclusive: true,
      maxInclusive: false,
    }
    expect(breaksAs(band, 'ratio', 4)).toBe(true)
    expect(breaksAs(band, 'ratio', 8)).toBe(false)
    expect(breaksAs({ ...band, minInclusive: false }, 'ratio', 4)).toBe(false)
    expect(breaksAs({ ...band, maxInclusive: true }, 'ratio', 8)).toBe(true)
  })

  it('fires a yes/no only on yes, and a presence rule always', () => {
    expect(breaksAs(rule({ metric: 'sharpCorner' }), 'flag', 0)).toBe(false)
    expect(breaksAs(rule({ metric: 'sharpCorner' }), 'flag', 1)).toBe(true)
    expect(breaksAs(rule({ metric: 'present' }), 'presence', 0)).toBe(true)
  })
})

describe('editing a rule word by word', () => {
  it('gains the range fields on between and loses them on a one-sided op', () => {
    const ranged = withOp(rule(), 'between')
    expect(ranged).toMatchObject({ op: 'between', min: 8, max: 16 })
    const back = withOp(ranged, 'lte')
    expect(back.op).toBe('lte')
    expect('max' in back || 'min' in back).toBe(false)
  })

  it('resets op and value to the new metric’s own, dropping any range', () => {
    const moved = withMetric(
      rule({ op: 'between', min: 4, max: 10 }),
      'maxTool',
      'mm',
      MILLING_RULES,
    )
    expect(moved).toMatchObject({ metric: 'maxTool', op: 'lte', value: 3 })
    expect('max' in moved).toBe(false)
  })

  it('keeps the metric on a new subject that reports it, else takes the subject’s first', () => {
    expect(withSubject(rule({ metric: 'ld' }), 'pocket', 'mm', MILLING_RULES).metric).toBe('ld')
    const moved = withSubject(
      rule({ metric: 'diameter', op: 'lte', value: 1.5 }),
      'pocket',
      'mm',
      MILLING_RULES,
    )
    expect(moved.subject).toBe('pocket')
    expect(moved.metric).not.toBe('diameter')
  })

  it('starts a new rule at the metric’s round number in each unit', () => {
    expect(lowValueOf(makeRule(MILLING_RULES, 'any', 'depthBelowTop', 'mm'))).toBe(50)
    expect(lowValueOf(makeRule(MILLING_RULES, 'any', 'depthBelowTop', 'inch'))).toBe(50.8)
    expect(makeRule(MILLING_RULES, 'any', 'no-such-metric', 'mm').metric).toBe('ld')
  })
})

describe('typing and reading values', () => {
  it('converts inches to canonical millimetres, and areas by the square', () => {
    expect(fromField(metric('depthBelowTop'), '2', 'inch')).toBeCloseTo(50.8)
    expect(fromField(metric('surfaceArea'), '1', 'inch')).toBeCloseTo(645.16)
    expect(fromField(metric('ld'), '8', 'inch')).toBe(8)
  })

  it('refuses nonsense and negatives, except on a signed metric', () => {
    expect(fromField(metric('ld'), 'abc', 'mm')).toBeNull()
    expect(fromField(metric('ld'), '', 'mm')).toBeNull()
    expect(fromField(metric('ld'), '-1', 'mm')).toBeNull()
    expect(fromField(metric('zMin'), '-12.5', 'mm')).toBe(-12.5)
  })

  it('formats a value as its hit reads', () => {
    expect(formatMeasured('minutes', 600, 'mm')).toBe('10m')
    expect(formatMeasured('percent', 720.877, 'mm')).toBe('720.9%')
    expect(formatMeasured('length', 25.4, 'inch')).toBe('1"')
  })
})

describe('wording and reading stored rules', () => {
  it('writes a feature rule as its sentence', () => {
    expect(describeRule(rule({ op: 'gte', value: 8 }), 'mm', MILLING_RULES)).toBe(
      'Holes with L/D to top of part ≥ 8',
    )
    expect(
      describeRule(
        { ...rule(), op: 'between', min: 4, max: 8, minInclusive: true, maxInclusive: false },
        'mm',
        MILLING_RULES,
      ),
    ).toBe('Holes with 4 ≤ L/D to top of part < 8')
  })

  it('reads v1 flat ranges and old severities', () => {
    const read = parseRules(
      [
        {
          id: 'old',
          subject: 'hole',
          metric: 'ld',
          op: 'between',
          value: 4,
          max: 8,
          lowOp: 'gt',
          highOp: 'lte',
          color: '#854d0e',
        },
      ],
      MILLING_RULES,
    )
    expect(read?.[0]).toMatchObject({
      target: 'feature',
      op: 'between',
      min: 4,
      max: 8,
      minInclusive: false,
      maxInclusive: true,
      color: 'brown',
    })
  })

  it('reads turning rules in the turning vocabulary', () => {
    expect(
      parseRules(
        [{ id: 't', subject: 'od', metric: 'ld', op: 'gte', value: 3, color: 'red' }],
        TURNING_RULES,
      )?.[0]?.target,
    ).toBe('feature')
  })
})
