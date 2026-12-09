import { describe, expect, it } from 'vitest'
import { brokenRules, featureColor, ruleListOrder } from '../../src/model/broken-rules.js'
import { checkPart, type DfmCheck, type DfmHit } from '../../src/model/dfm-flags.js'
import { describeRule as sentence, RULE_COLORS, type Rule } from '@toolpath/rules'
import { MILLING_RULES, metricInfo } from '../../src/model/dfm-metrics.js'
import { featureSheet } from '../../src/model/feature-sheet.js'
import type { DfmFeature } from '../../src/model/geometry.js'
import { checkTurnedPart, turnedStretches } from '../../src/model/turned-check.js'
import { TURNING_RULES } from '../../src/model/turning-metrics.js'

/** A rule's sentence in the milling vocabulary. */
const describeRule = (rule: Rule, units: 'mm' | 'inch'): string =>
  sentence(rule, units, MILLING_RULES)
const [RED = '', , YELLOW = ''] = RULE_COLORS.map((each) => each.value)

const rule = (over: Partial<Rule>): Rule =>
  ({
    id: 'r',
    target: 'feature',
    subject: 'any',
    metric: 'ld',
    op: 'gte',
    value: 5,
    color: YELLOW,
    ...over,
  }) as Rule

const hit = (over: Partial<Rule>, value = 9): DfmHit => {
  const metric = metricInfo(over.metric ?? 'ld')
  if (!metric) throw new Error('no such metric')
  return { rule: rule(over), metric, value }
}

const emptyCheck = (over: Partial<DfmCheck> = {}): DfmCheck => ({
  hitsByTag: new Map(),
  required: new Set(),
  byRule: [],
  paintedFaces: new Map(),
  paintedWhole: new Map(),
  ...over,
})

describe('the rules a feature breaks, one line a rule (B-2, D-19)', () => {
  it('lists two rules on one measure both, worst first, then in the rules’ order', () => {
    const hits = [
      hit({ id: 'ld8', color: YELLOW, value: 8 }),
      hit({ id: 'ld12', color: RED, value: 12 }),
      hit({ id: 'depth', metric: 'featureDepth', color: YELLOW }),
    ]
    const check = emptyCheck({ hitsByTag: new Map([['hole1', hits]]) })
    expect(brokenRules(check, 'Hole1', 'mm').map((each) => each.key)).toEqual([
      'ld12',
      'ld8',
      'depth',
    ])
  })
})

describe('brokenRules', () => {
  const feature: DfmFeature = {
    tag: 'Hole1',
    featureType: 'blind_hole',
    machiningDirection: { x: 0, y: 0, z: 1 },
    regionIdxs: [0],
    number: 1,
  }
  const datasheet = {
    zMin: -40,
    zMax: 0,
    extendedZMax: 0,
    facts: { kind: 'Hole', diameter: 5, fullConeDeg: 118 },
  }
  const rules = [
    rule({ id: 'deep', subject: 'hole', metric: 'ld', value: 5 }),
    rule({ id: 'any', subject: 'hole', metric: 'present', color: RED }),
  ]
  const check = checkPart(
    [feature],
    {
      sheets: { hole1: featureSheet(datasheet) },
      datasheets: { hole1: datasheet },
      regionAreas: new Map(),
    },
    rules,
  )

  it('writes each rule as its sentence, with the figure that broke it', () => {
    const rows = brokenRules(check, 'HOLE1', 'mm')
    expect(rows).toEqual([
      { key: 'any', color: RED, text: describeRule(rules[1]!, 'mm') },
      { key: 'deep', color: YELLOW, text: describeRule(rules[0]!, 'mm'), figure: '8' },
    ])
  })

  it('writes the sentence in the units asked for', () => {
    const lengthRule = rule({
      id: 'deep',
      subject: 'hole',
      metric: 'featureDepth',
      op: 'gte',
      value: 25.4,
    })
    const inches = checkPart(
      [feature],
      {
        sheets: { hole1: featureSheet(datasheet) },
        datasheets: { hole1: datasheet },
        regionAreas: new Map(),
      },
      [lengthRule],
    )
    expect(brokenRules(inches, 'Hole1', 'inch')[0]?.text).toBe(describeRule(lengthRule, 'inch'))
  })

  it('names a rule by its note where it has one, else by its sentence', () => {
    const noted = [{ ...rules[0]!, note: ' Too slender for our drills ' }, rules[1]!]
    const rows = brokenRules(
      checkPart(
        [feature],
        {
          sheets: { hole1: featureSheet(datasheet) },
          datasheets: { hole1: datasheet },
          regionAreas: new Map(),
        },
        noted,
      ),
      'Hole1',
      'mm',
    )
    expect(rows.map((row) => row.text)).toEqual([
      describeRule(rules[1]!, 'mm'),
      'Too slender for our drills',
    ])
  })

  it('has no rows for a feature that breaks nothing', () => {
    expect(brokenRules(check, 'other', 'mm')).toEqual([])
  })
})

describe('featureColor', () => {
  const hits = new Map([
    ['a', [hit({ color: YELLOW }), hit({ id: 'x', metric: 'featureDepth', color: RED })]],
  ])

  it('is the colour of a face painted alone for this feature, read from that face', () => {
    const check = emptyCheck({
      hitsByTag: hits,
      paintedFaces: new Map([[3, { tag: 'A', color: YELLOW }]]),
    })
    expect(featureColor(check, 'a', 3)).toBe(YELLOW)
  })

  it("is a whole-painted feature's colour", () => {
    const check = emptyCheck({ paintedWhole: new Map([['a', { tag: 'A', color: RED }]]) })
    expect(featureColor(check, 'A', 7)).toBe(RED)
  })

  it("is a required feature's worst colour, and nothing for one that is not required", () => {
    expect(featureColor(emptyCheck({ hitsByTag: hits, required: new Set(['a']) }), 'A')).toBe(RED)
    expect(featureColor(emptyCheck({ hitsByTag: hits }), 'A')).toBeUndefined()
  })
})

describe('brokenRules for a turned part', () => {
  const groove = {
    featureTag: 'G1',
    featureType: 'od_groove',
    approach: 'PlusZ' as const,
    regionIdxs: [4],
    datasheet: { rMin: 8, rMax: 10, facts: { kind: 'OdGroove', width: 1.2, depth: 2 } },
  }
  const rules = [
    rule({ id: 'narrow', subject: 'groove', metric: 'grooveWidth', op: 'lte', value: 1.5 }),
  ]
  const check = checkTurnedPart(turnedStretches([groove]), rules)

  it('writes the rule in turning words, with the figure that broke it', () => {
    expect(brokenRules(check, 'g1', 'mm', TURNING_RULES)).toEqual([
      {
        key: 'narrow',
        color: YELLOW,
        text: 'Grooves with groove width ≤ 1.5 mm',
        figure: '1.2 mm',
      },
    ])
  })
})

describe('ruleListOrder', () => {
  const rules = [rule({ id: 'a' }), rule({ id: 'b' }), rule({ id: 'c' })]
  const ids = (listed: ReturnType<typeof ruleListOrder>) =>
    listed.map((each) => `${each.rule.id}${each.quiet ? ' quiet' : ''}`)

  it('keeps the list as it is before the check is in', () => {
    expect(ids(ruleListOrder(rules, null))).toEqual(['a', 'b', 'c'])
  })

  it('sinks the rules nothing breaks below the rest, quiet', () => {
    const check = emptyCheck({
      byRule: [
        { rule: rules[1]!, tags: ['f1'], otherTags: [] },
        { rule: rules[2]!, tags: [], otherTags: ['f2'] },
      ],
    })
    expect(ids(ruleListOrder(rules, check))).toEqual(['b', 'c', 'a quiet'])
  })

  it('leaves a rule just added where it is', () => {
    expect(ids(ruleListOrder(rules, emptyCheck(), 'b'))).toEqual(['b', 'a quiet', 'c quiet'])
  })

  it('hands each rule its result, or null before the check or without one', () => {
    const result = { rule: rules[1]!, tags: ['f1'], otherTags: [] }
    const listed = ruleListOrder(rules, emptyCheck({ byRule: [result] }))
    expect(listed.find((each) => each.rule.id === 'b')?.result).toBe(result)
    expect(listed.find((each) => each.rule.id === 'a')?.result).toBeNull()
    expect(ruleListOrder(rules, null).every((each) => each.result === null)).toBe(true)
  })
})
