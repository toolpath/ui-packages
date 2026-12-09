import { describe, expect, it } from 'vitest'
import { colorValue, describeRule, rankOf, type Rule } from '@toolpath/rules'
import {
  bodiesByRule,
  combineBodyChecks,
  featureColors,
  featureFlags,
  featuresByType,
  MILLING_RULES,
  type BodyDfmCheck,
  type DfmCheck,
  type DfmFeature,
  type DfmHit,
} from '../../src/index.js'

const rule: Rule = {
  id: 'rule',
  target: 'feature',
  subject: 'holes',
  metric: 'diameter',
  op: 'lt',
  value: 5,
  color: '#ff0000',
}
const other: Rule = { ...rule, id: 'other', color: 'yellow' }

const feature = (tag: string, featureType = 'through_hole'): DfmFeature => ({
  tag,
  number: 1,
  featureType,
  machiningDirection: { x: 0, y: 0, z: 1 },
  regionIdxs: [0],
})
const hitOf = (of: Rule, value = 1): DfmHit => {
  const metric = MILLING_RULES.metrics.find((each) => each.key === of.metric)
  if (!metric) {
    throw new Error('no such metric')
  }
  return { rule: of, metric, value }
}
const checkOf = (
  byRule: DfmCheck['byRule'],
  hitsByTag: DfmCheck['hitsByTag'] = new Map(),
  required: ReadonlySet<string> = new Set(byRule.flatMap((result) => result.tags)),
): DfmCheck => ({
  byRule,
  hitsByTag,
  required,
  paintedFaces: new Map(),
  paintedWhole: new Map(),
})
const body = (id: string): BodyDfmCheck => ({
  id,
  label: `Body ${id}`,
  status: 'ready',
  features: [feature('same-tag')],
  check: checkOf([{ rule, tags: ['same-tag'], otherTags: ['alternative'] }]),
})

describe('body DFM aggregation', () => {
  it('counts duplicate local tags separately without counting alternative readings', () => {
    const summary = combineBodyChecks([body('a'), body('b')], [rule])
    expect(summary.violations.map((row) => [row.bodyId, row.feature.tag])).toEqual([
      ['a', 'same-tag'],
      ['b', 'same-tag'],
    ])
    expect(new Set(summary.violations.map((row) => row.id)).size).toBe(2)
    expect(summary.byRule[0]!.count).toBe(2)
  })
  it('distinguishes incomplete and failed checks from passing bodies', () => {
    const summary = combineBodyChecks(
      [body('a'), { ...body('b'), status: 'pending' }, { ...body('c'), status: 'error' }],
      [rule],
    )
    expect([summary.completed, summary.total, summary.failed]).toEqual([1, 3, 1])
    expect(summary.features).toHaveLength(1)
    expect(() => combineBodyChecks([body('a'), body('a')], [rule])).toThrow(/unique/)
  })
  it('attaches the hit that broke the rule, found by lower-cased tag', () => {
    const hit = hitOf(rule, 3)
    const check = checkOf(
      [{ rule, tags: ['Mixed-Tag'], otherTags: [] }],
      new Map([['mixed-tag', [hitOf(other), hit]]]),
    )
    const summary = combineBodyChecks(
      [{ ...body('a'), features: [feature('mixed-tag')], check }],
      [rule],
    )
    expect(summary.violations).toHaveLength(1)
    expect(summary.violations[0]!.hit).toBe(hit)
    expect(summary.violations[0]!.hit!.rule.id).toBe(rule.id)
  })
  it('has no hit where the check has none for the tag', () => {
    expect(combineBodyChecks([body('a')], [rule]).violations[0]!.hit).toBeNull()
  })
  it('makes one violation for each rule a feature breaks', () => {
    const check = checkOf([
      { rule, tags: ['t'], otherTags: [] },
      { rule: other, tags: ['t'], otherTags: [] },
    ])
    const summary = combineBodyChecks(
      [{ ...body('a'), features: [feature('t')], check }],
      [rule, other],
    )
    expect(summary.violations.map((row) => row.rule.id)).toEqual(['rule', 'other'])
    expect(new Set(summary.violations.map((row) => row.id)).size).toBe(2)
    expect(summary.byRule.map((row) => row.count)).toEqual([1, 1])
  })
  it('skips a tag no feature of the body has', () => {
    const check = checkOf([{ rule, tags: ['missing'], otherTags: [] }])
    const summary = combineBodyChecks([{ ...body('a'), check }], [rule])
    expect(summary.violations).toEqual([])
    expect(summary.byRule[0]!.count).toBe(0)
  })
  it('skips a result for a rule that is not in the rules, and uses the rules passed in', () => {
    const check = checkOf([
      { rule: other, tags: ['same-tag'], otherTags: [] },
      { rule: { ...rule }, tags: ['same-tag'], otherTags: [] },
    ])
    const current = { ...rule, value: 9 }
    const summary = combineBodyChecks([{ ...body('a'), check }], [current])
    expect(summary.violations).toHaveLength(1)
    expect(summary.violations[0]!.rule).toBe(current)
    expect(summary.byRule).toEqual([{ rule: current, count: 1 }])
  })
})

describe('featureColors', () => {
  it('gives each required feature the worst colour it breaks, as a palette id', () => {
    const red = { ...rule, id: 'red', color: 'red' }
    const amber = { ...rule, id: 'amber', color: 'amber' }
    const check = checkOf(
      [],
      new Map([
        ['a', [hitOf(other), hitOf(red)]],
        ['b', [hitOf(red), hitOf(other)]],
        ['c', [hitOf(other), hitOf(amber)]],
        ['d', []],
        ['e', [hitOf(red)]],
      ]),
      new Set(['a', 'b', 'c', 'd']),
    )
    // Rule order does not matter; a clean feature and one some other reading stands in for are left out.
    expect([...featureColors(check)]).toEqual([
      ['a', 'red'],
      ['b', 'red'],
      ['c', 'amber'],
    ])
    expect(rankOf(featureColors(check).get('c')!)).toBe(2)
    expect(colorValue(featureColors(check).get('a')!)).toBe('#b91c1c')
  })

  it('reads a colour saved as a palette hex as its id', () => {
    const saved = { ...rule, id: 'saved', color: '#EA580C' }
    const check = checkOf([], new Map([['a', [hitOf(saved)]]]), new Set(['a']))
    expect(featureColors(check).get('a')).toBe('orange')
  })
})

describe('featureFlags', () => {
  it('lists each required feature’s rules worst first, as colour and words', () => {
    const red = { ...rule, id: 'red', color: 'red', note: '  Too slender  ' }
    const check = checkOf(
      [],
      new Map([
        ['a', [hitOf(other), hitOf(red)]],
        ['b', [hitOf({ ...rule, color: '#EA580C' })]],
        ['c', [hitOf(red)]],
      ]),
      new Set(['a', 'b']),
    )
    const flags = featureFlags(check, 'mm', MILLING_RULES)
    // Palette order whatever the hits' order; a note replaces the sentence; a feature some other reading stands in for is left out.
    expect([...flags.keys()]).toEqual(['a', 'b'])
    expect(flags.get('a')).toEqual([
      { color: 'red', words: 'Too slender' },
      { color: 'yellow', words: describeRule(other, 'mm', MILLING_RULES) },
    ])
    expect(flags.get('b')?.[0]?.color).toBe('orange')
  })
})

describe('featuresByType', () => {
  it('groups by feature type in the order the types first appear', () => {
    const groups = featuresByType([
      feature('a', 'pocket'),
      feature('b', 'through_hole'),
      feature('c', 'pocket'),
    ])
    expect(groups.map((group) => [group.featureType, group.features.map((f) => f.tag)])).toEqual([
      ['pocket', ['a', 'c']],
      ['through_hole', ['b']],
    ])
    expect(featuresByType([])).toEqual([])
  })
})

describe('bodiesByRule', () => {
  it("lists each rule's bodies in the summary order with their violations", () => {
    const two = checkOf([
      { rule, tags: ['t1', 't2'], otherTags: [] },
      { rule: other, tags: ['t1'], otherTags: [] },
    ])
    const summary = combineBodyChecks(
      [
        { ...body('a'), features: [feature('t1'), feature('t2')], check: two },
        { ...body('b'), features: [], check: null },
        { ...body('c') },
      ],
      [rule, other],
    )
    const byRule = bodiesByRule(summary)
    expect(byRule.get('rule')!.map((entry) => [entry.body.id, entry.violations.length])).toEqual([
      ['a', 2],
      ['c', 1],
    ])
    expect(byRule.get('other')!.map((entry) => entry.body.id)).toEqual(['a'])
    expect(
      byRule.get('other')!.every((entry) => entry.violations.every((v) => v.rule === other)),
    ).toBe(true)
    expect(bodiesByRule(combineBodyChecks([], [rule])).size).toBe(0)
  })
})
