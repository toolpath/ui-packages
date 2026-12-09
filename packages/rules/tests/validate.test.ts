import { describe, expect, it } from 'vitest'
import {
  OPERATION_RULES,
  RULE_NOTE_MAX,
  TOOL_RULES,
  defineMetric,
  parseRules,
  readRules,
  type RuleVocabulary,
} from '../src/index.js'

const FEATURE: RuleVocabulary = {
  target: 'feature',
  process: 'milling',
  metrics: [
    defineMetric({
      key: 'ld',
      label: 'L/D',
      group: 'Size',
      quantity: 'ratio',
      op: 'gte',
      start: 5,
      hint: 'Depth over clearance',
    }),
    defineMetric({
      key: 'diameter',
      label: 'diameter',
      group: 'Hole',
      quantity: 'length',
      op: 'lte',
      start: 3,
      hint: 'A hole’s bore',
      tags: ['hole'],
    }),
    defineMetric({
      key: 'sharpCorner',
      label: 'a sharp inside corner',
      group: 'Access',
      quantity: 'flag',
      op: 'gte',
      start: 0,
      hint: 'No radius',
    }),
  ],
  subjects: [
    { value: 'any', label: 'Any feature', group: 'Groups' },
    { value: 'hole', label: 'Holes', group: 'Groups', tags: ['hole'] },
  ],
  fallbackMetric: defineMetric({
    key: 'ld',
    label: 'L/D',
    group: 'Size',
    quantity: 'ratio',
    op: 'gte',
    start: 5,
    hint: 'Depth over clearance',
  }),
}

const base = {
  id: 'r1',
  target: 'feature',
  subject: 'hole',
  metric: 'ld',
  op: 'gte' as const,
  value: 8,
  color: 'red',
}

describe('readRules', () => {
  it('reads a v2 rule', () => {
    const read = readRules([base], [FEATURE])
    expect(read.problems).toEqual([])
    expect(read.rules[0]).toEqual(base)
  })

  it('reads a v1 range', () => {
    const read = readRules(
      [{ ...base, op: 'between', value: 4, max: 8, lowOp: 'gt', highOp: 'lte' }],
      [FEATURE],
    )
    expect(read.problems).toEqual([])
    expect(read.rules[0]).toMatchObject({
      op: 'between',
      min: 4,
      max: 8,
      minInclusive: false,
      maxInclusive: true,
    })
  })

  it('reads an old severity and an old hex colour', () => {
    const { color: _color, ...withoutColor } = base
    expect(readRules([{ ...withoutColor, severity: 'critical' }], [FEATURE]).rules[0]?.color).toBe(
      'red',
    )
    expect(readRules([{ ...base, color: '#854d0e' }], [FEATURE]).rules[0]?.color).toBe('brown')
  })

  it('normalises a flag to gte 0', () => {
    const read = readRules(
      [{ ...base, metric: 'sharpCorner', op: 'between', value: 7, color: 'brown' }],
      [FEATURE],
    )
    expect(read.rules[0]).toMatchObject({ op: 'gte', value: 0 })
  })

  it('names an unknown target, subject or metric', () => {
    expect(readRules([{ ...base, target: 'nope' }], [FEATURE]).problems[0]?.message).toContain(
      'Rule 1',
    )
    expect(readRules([{ ...base, subject: 'nope' }], [FEATURE]).problems[0]?.message).toContain(
      'does not know',
    )
    expect(readRules([{ ...base, metric: 'nope' }], [FEATURE]).problems[0]?.message).toContain(
      'does not know',
    )
  })

  it('refuses a range whose high end is not above its low end', () => {
    const read = readRules([{ ...base, op: 'between', min: 8, max: 8, color: 'red' }], [FEATURE])
    expect(read.problems[0]?.message).toContain('high end above its low end')
  })

  it('reads a hex colour of its own as the nearest palette colour', () => {
    const read = readRules([{ ...base, color: '#c81e1e' }], [FEATURE])
    expect(read.problems).toEqual([])
    expect(read.rules[0]?.color).toBe('red')
  })

  it('refuses a colour that is neither a palette id nor a hex', () => {
    const read = readRules([{ ...base, color: 'mauve' }], [FEATURE])
    expect(read.problems[0]?.message).toContain('colour')
  })

  it('gives a missing or repeated id the same new one on every read', () => {
    const stored = [{ ...base, id: undefined }, base, base]
    const first = readRules(stored, [FEATURE]).rules.map((each) => each.id)
    expect(first).toEqual(['rule-1', 'r1', 'r1-2'])
    expect(readRules(stored, [FEATURE]).rules.map((each) => each.id)).toEqual(first)
  })

  it('trims and clips a note, and drops an empty one', () => {
    expect(readRules([{ ...base, note: '  hi  ' }], [FEATURE]).rules[0]?.note).toBe('hi')
    expect(readRules([{ ...base, note: '   ' }], [FEATURE]).rules[0]?.note).toBeUndefined()
    const long = readRules([{ ...base, note: 'x'.repeat(RULE_NOTE_MAX + 20) }], [FEATURE])
    expect(long.rules[0]?.note).toHaveLength(RULE_NOTE_MAX)
  })

  it('reads mixed targets when every vocabulary is offered', () => {
    const read = readRules(
      [
        base,
        {
          id: 't1',
          target: 'tool',
          subject: 'any',
          metric: 'ld',
          op: 'gte',
          value: 6,
          color: 'amber',
        },
        {
          id: 'o1',
          target: 'operation',
          subject: 'roughing',
          metric: 'cutTime',
          op: 'gte',
          value: 1800,
          color: 'orange',
        },
      ],
      [FEATURE, TOOL_RULES, OPERATION_RULES],
    )
    expect(read.problems).toEqual([])
    expect(read.rules.map((rule) => rule.target)).toEqual(['feature', 'tool', 'operation'])
  })

  it('needs a target when several vocabularies are offered', () => {
    const { target: _target, ...withoutTarget } = base
    const read = readRules([withoutTarget], [FEATURE, TOOL_RULES])
    expect(read.problems[0]?.message).toContain('which kind')
  })

  it('drops an invalid rule from parseRules but keeps the rest', () => {
    expect(parseRules([base, { ...base, id: 'bad', metric: 'nope' }], FEATURE)).toHaveLength(1)
    expect(parseRules('nope', FEATURE)).toBeNull()
  })
})
