import { describe, expect, it } from 'vitest'
import {
  breaks,
  baseOf,
  defineMetric,
  describeRule,
  formatMeasured,
  makeRule,
  OPERATION_RULES,
  overshoot,
  TOOL_RULES,
  ruleWords,
  withMetric,
  withOp,
  withSubject,
  type Rule,
  type RuleVocabulary,
} from '../src/index.js'

const ld = defineMetric({
  key: 'ld',
  label: 'L/D',
  group: 'Size',
  quantity: 'ratio',
  op: 'gte',
  start: 5,
  hint: 'Depth over clearance',
})
const diameter = defineMetric({
  key: 'diameter',
  label: 'diameter',
  group: 'Hole',
  quantity: 'length',
  op: 'lte',
  start: { mm: 3, inch: 3.175 },
  hint: 'A hole’s bore',
  tags: ['hole'],
})
const corner = defineMetric({
  key: 'cornerRadius',
  label: 'corner radius',
  group: 'Access',
  quantity: 'length',
  op: 'lte',
  start: { mm: 1, inch: 0.79375 },
  hint: 'The tightest inside corner',
  tags: ['pocket'],
})
const cutTime = defineMetric({
  key: 'cutTime',
  label: 'cutting time',
  group: 'Time',
  quantity: 'minutes',
  op: 'gte',
  start: 300,
  hint: 'Minutes cutting it',
})
const sharp = defineMetric({
  key: 'sharpCorner',
  label: 'a sharp inside corner',
  group: 'Access',
  quantity: 'flag',
  op: 'gte',
  start: 0,
  hint: 'No radius',
})

const VOCABULARY: RuleVocabulary = {
  target: 'feature',
  process: 'milling',
  metrics: [ld, diameter, corner, cutTime, sharp],
  subjects: [
    { value: 'any', label: 'Any feature', group: 'Groups' },
    { value: 'hole', label: 'Holes', group: 'Groups', tags: ['hole'] },
    { value: 'pocket', label: 'Pockets', group: 'Groups', tags: ['pocket'] },
  ],
  quickSubjects: ['any', 'hole'],
  quickMetrics: ['ld', 'diameter'],
  fallbackMetric: ld,
  fileName: 'dfm-rules.json',
}

describe('makeRule and edits', () => {
  it('makes a rule in the vocabulary’s target at the metric’s starting value', () => {
    const rule = makeRule(VOCABULARY, 'hole', 'ld', 'mm', { id: 'r1' })
    expect(rule).toEqual({
      id: 'r1',
      target: 'feature',
      subject: 'hole',
      metric: 'ld',
      op: 'gte',
      value: 5,
      color: 'yellow',
    })
  })

  it('turns a one-sided rule into a range and back', () => {
    const rule = makeRule(VOCABULARY, 'hole', 'ld', 'mm', { id: 'r1' })
    const range = withOp(rule, 'between')
    expect(range).toMatchObject({
      op: 'between',
      min: 5,
      max: 10,
      minInclusive: true,
      maxInclusive: false,
    })
    expect(withOp(range, 'lte')).toMatchObject({ op: 'lte', value: 5 })
  })

  it('moves a metric to its own way and starting value', () => {
    const rule = makeRule(VOCABULARY, 'hole', 'ld', 'mm', { id: 'r1' })
    expect(withMetric(rule, 'diameter', 'mm', VOCABULARY)).toMatchObject({
      metric: 'diameter',
      op: 'lte',
      value: 3,
    })
  })

  it('moves a subject, and its metric when the new subject lacks it', () => {
    const rule = makeRule(VOCABULARY, 'hole', 'ld', 'mm', { id: 'r1' })
    expect(withSubject(rule, 'pocket', 'mm', VOCABULARY).metric).toBe('ld')
    const onlyCorner = makeRule(VOCABULARY, 'pocket', 'cornerRadius', 'mm', { id: 'r2' })
    expect(withSubject(onlyCorner, 'hole', 'mm', VOCABULARY).metric).toBe('ld')
  })
})

describe('breaks and overshoot', () => {
  const rule = makeRule(VOCABULARY, 'hole', 'ld', 'mm', { id: 'r1' })

  it('reads each comparison', () => {
    expect(breaks(rule, ld, 5)).toBe(true)
    expect(breaks(rule, ld, 4.9)).toBe(false)
    expect(breaks(withOp(rule, 'gt'), ld, 5)).toBe(false)
    expect(breaks(withOp(rule, 'gt'), ld, 5.1)).toBe(true)
    expect(breaks(withOp(rule, 'lte'), ld, 5)).toBe(true)
    expect(breaks(withOp(rule, 'lt'), ld, 5)).toBe(false)
    expect(breaks(withOp(rule, 'eq'), ld, 5.01)).toBe(true)
    expect(breaks(withOp(rule, 'eq'), ld, 5.1)).toBe(false)
    expect(breaks(withOp(rule, 'ne'), ld, 5.1)).toBe(true)
  })

  it('reads a range as its two ends', () => {
    const range = withOp(rule, 'between')
    expect(breaks(range, ld, 5)).toBe(true)
    expect(breaks(range, ld, 9.9)).toBe(true)
    expect(breaks(range, ld, 10)).toBe(false)
    const inclusive = { ...range, maxInclusive: true }
    expect(breaks(inclusive, ld, 10)).toBe(true)
  })

  it('reads flags and presence', () => {
    expect(breaks(makeRule(VOCABULARY, 'any', 'sharpCorner', 'mm'), sharp, 1)).toBe(true)
    expect(breaks(makeRule(VOCABULARY, 'any', 'sharpCorner', 'mm'), sharp, 0)).toBe(false)
    expect(
      breaks(makeRule(VOCABULARY, 'any', 'sharpCorner', 'mm'), { quantity: 'presence' }, 0),
    ).toBe(true)
  })

  it('says how far past the line a value is', () => {
    expect(overshoot(rule, ld, 4)).toBeNull()
    expect(overshoot(rule, ld, 10)).toBe(2)
    expect(overshoot(withOp(rule, 'lte'), ld, 2.5)).toBe(2)
  })
})

describe('wording and formats', () => {
  it('writes a rule as its sentence', () => {
    const made = makeRule(VOCABULARY, 'hole', 'ld', 'mm', { id: 'r1' })
    const rule: Rule = made.op === 'between' ? made : { ...made, value: 8 }
    expect(describeRule(rule, 'mm', VOCABULARY)).toBe('Holes with L/D ≥ 8')
    expect(
      describeRule(
        { ...baseOf(rule), op: 'between', min: 4, max: 8, minInclusive: true, maxInclusive: false },
        'mm',
        VOCABULARY,
      ),
    ).toBe('Holes with 4 ≤ L/D < 8')
  })

  it('joins a yes/no measure to its subject as the measure says', () => {
    const sentence = (vocabulary: RuleVocabulary, subject: string, metric: string): string =>
      describeRule(makeRule(vocabulary, subject, metric, 'mm', { id: 'r1' }), 'mm', vocabulary)
    expect(sentence(TOOL_RULES, 'any', 'outsideCrib')).toBe('Any tool made outside the tool crib')
    expect(sentence(TOOL_RULES, 'any', 'fromLibrary')).toBe('Any tool from the shop’s tool library')
    expect(sentence(OPERATION_RULES, 'AdaptiveRough', 'tilted')).toBe(
      'Adaptive rough on a tilted setup',
    )
  })

  it('uses the note in place of the sentence', () => {
    const rule = makeRule(VOCABULARY, 'hole', 'ld', 'mm', {
      id: 'r1',
      note: 'Needs the long drill',
    })
    expect(ruleWords(rule, 'mm', VOCABULARY)).toBe('Needs the long drill')
  })

  it('formats a rule’s figures as its hits are formatted', () => {
    expect(formatMeasured('percent', 720.877, 'mm')).toBe('720.9%')
    expect(formatMeasured('minutes', 600, 'mm')).toBe('10m')
    expect(formatMeasured('minutes', 3600, 'mm')).toBe('1h')
    expect(formatMeasured('minutes', 5400, 'mm')).toBe('1h 30m')
    expect(formatMeasured('minutes', 119.6 * 60, 'mm')).toBe('2h')
    expect(formatMeasured('minutes', 59.6 * 60, 'mm')).toBe('1h')
    expect(formatMeasured('length', 1.5875, 'inch')).toBe('0.0625"')
  })
})
