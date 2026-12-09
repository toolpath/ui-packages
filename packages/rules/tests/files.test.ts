import { describe, expect, it } from 'vitest'
import {
  OPERATION_RULES,
  RULE_COLORS,
  TOOL_RULES,
  importNote,
  parseRuleSetFile,
  serializeRuleSet,
  defineMetric,
  type Rule,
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
  ],
  subjects: [{ value: 'hole', label: 'Holes', group: 'Groups' }],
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

const rule: Rule = {
  id: 'r1',
  target: 'feature',
  subject: 'hole',
  metric: 'ld',
  op: 'gte',
  value: 8,
  color: 'red',
  note: 'Needs the long drill',
}

describe('rule-set files', () => {
  it('writes v2 with every target in one list', () => {
    const text = serializeRuleSet([rule], { name: 'Mine', process: 'milling' })
    const file = JSON.parse(text) as Record<string, unknown>
    expect(file.version).toBe(2)
    expect(file.name).toBe('Mine')
    expect((file.rules as Rule[])[0]).toMatchObject({ target: 'feature', color: '#b91c1c' })
  })

  it('writes each colour as its palette hex, which reads back as its id', () => {
    const colors = ['red', 'orange', 'amber', 'yellow', 'brown']
    const rules = colors.map((color, at) => ({ ...rule, id: `r${at}`, color }))
    const file = JSON.parse(serializeRuleSet(rules)) as { rules: Array<{ color: string }> }
    expect(file.rules.map((each) => each.color)).toEqual(RULE_COLORS.map((each) => each.value))
    const read = parseRuleSetFile(JSON.stringify(file), [FEATURE])
    if ('error' in read) throw new Error(read.error)
    expect(read.rules.map((each) => each.color)).toEqual(colors)
  })

  it('writes another target’s colour as its id, which a reader of feature rules only skips', () => {
    const tool: Rule = { ...rule, id: 't', target: 'tool', subject: 'any', metric: 'ld' }
    const file = JSON.parse(serializeRuleSet([rule, tool])) as { rules: Array<{ color: string }> }
    expect(file.rules.map((each) => each.color)).toEqual(['#b91c1c', 'red'])
    const read = parseRuleSetFile(JSON.stringify(file), [FEATURE, TOOL_RULES])
    if ('error' in read) throw new Error(read.error)
    expect(read.rules.map((each) => each.color)).toEqual(['red', 'red'])
  })

  it('reads its own file back', () => {
    const read = parseRuleSetFile(serializeRuleSet([rule], { name: 'Mine' }), [FEATURE])
    expect('error' in read).toBe(false)
    if ('error' in read) return
    expect(read.rules[0]).toEqual(rule)
    expect(read.byTarget.get('feature')).toEqual([rule])
    expect(importNote(read)).toBe('Imported 1 rule (Mine)')
  })

  it('reads a v1 single-kind file with no target', () => {
    const text = JSON.stringify({
      kind: 'toolpath-dfm-rules',
      version: 1,
      process: 'milling',
      units: 'mm',
      rules: [
        {
          id: 'old',
          subject: 'hole',
          metric: 'ld',
          op: 'between',
          value: 4,
          max: 8,
          lowOp: 'gte',
          highOp: 'lt',
          color: '#fde047',
        },
      ],
    })
    const read = parseRuleSetFile(text, [FEATURE])
    expect('error' in read).toBe(false)
    if ('error' in read) return
    expect(read.rules[0]).toMatchObject({
      target: 'feature',
      op: 'between',
      min: 4,
      max: 8,
      color: 'yellow',
    })
  })

  it('reads a v1 top-level target for tool rules', () => {
    const text = JSON.stringify({
      target: 'tool',
      units: 'mm',
      rules: [
        {
          id: 't1',
          subject: 'any',
          metric: 'ld',
          op: 'gte',
          value: 6,
          color: 'amber',
        },
      ],
    })
    const read = parseRuleSetFile(text, [TOOL_RULES])
    expect('error' in read).toBe(false)
    if ('error' in read) return
    expect(read.rules[0]?.target).toBe('tool')
  })

  it('keeps every target a file holds', () => {
    const file = serializeRuleSet([
      rule,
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
    ])
    const read = parseRuleSetFile(file, [FEATURE, TOOL_RULES, OPERATION_RULES])
    expect('error' in read).toBe(false)
    if ('error' in read) return
    expect([...read.byTarget.keys()]).toEqual(['feature', 'tool', 'operation'])
  })

  it('reports skipped rules and still imports the rest', () => {
    const text = serializeRuleSet([rule, { ...rule, id: 'bad', metric: 'nope' }])
    const read = parseRuleSetFile(text, [FEATURE])
    expect('error' in read).toBe(false)
    if ('error' in read) return
    expect(read.rules).toHaveLength(1)
    expect(read.skipped).toBe(1)
    expect(read.problems).toHaveLength(1)
  })

  it('writes only a rule’s own fields', () => {
    const own = { ...rule, enabled: false, materialIds: ['m1'], time: null }
    const file = JSON.parse(serializeRuleSet([own])) as { rules: Array<Record<string, unknown>> }
    expect(file.rules[0]).toEqual({ ...rule, color: '#b91c1c' })
  })

  it('refuses another kind of file or a version it does not know', () => {
    const text = (extra: Record<string, unknown>): string =>
      JSON.stringify({ ...JSON.parse(serializeRuleSet([rule])), ...extra })
    expect(parseRuleSetFile(text({ kind: 'something-else' }), [FEATURE])).toHaveProperty('error')
    expect(parseRuleSetFile(text({ version: 3 }), [FEATURE])).toHaveProperty('error')
    expect(parseRuleSetFile(text({ version: 1 }), [FEATURE])).not.toHaveProperty('error')
  })

  it('judges a file’s process by the vocabularies that have one', () => {
    const turning: RuleVocabulary = { ...FEATURE, process: 'turning' }
    const tool: Rule = {
      id: 't1',
      target: 'tool',
      subject: 'any',
      metric: 'ld',
      op: 'gte',
      value: 6,
      color: 'amber',
    }
    const read = parseRuleSetFile(serializeRuleSet([rule, tool], { process: 'milling' }), [
      turning,
      TOOL_RULES,
    ])
    if ('error' in read) throw new Error(read.error)
    expect([...read.byTarget.keys()]).toEqual(['tool'])
    expect(read.skipped).toBe(1)
    expect(
      parseRuleSetFile(serializeRuleSet([rule], { process: 'milling' }), [turning]),
    ).toHaveProperty('error')
  })

  it('refuses another process, another unit or bad JSON', () => {
    expect(
      'error' in parseRuleSetFile(serializeRuleSet([rule], { process: 'turning' }), [FEATURE]),
    ).toBe(true)
    expect(
      'error' in parseRuleSetFile(JSON.stringify({ units: 'inch', rules: [rule] }), [FEATURE]),
    ).toBe(true)
    expect('error' in parseRuleSetFile('nope', [FEATURE])).toBe(true)
  })
})
