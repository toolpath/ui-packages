import { describe, expect, it } from 'vitest'
import {
  OPERATION_RULES,
  TOOL_RULES,
  llmRulePrompt,
  makeRule,
  metricInfo,
  metricsForSubject,
  parseRules,
  readRules,
  toolIsSubject,
} from '../src/index.js'

describe('tool and operation vocabularies', () => {
  it('has the plan’s tool measures and the plan’s tool subjects', () => {
    expect(metricInfo('outsideCrib', TOOL_RULES)).toBeDefined()
    expect(metricInfo('ld', TOOL_RULES)).toBeDefined()
    expect(TOOL_RULES.subjects.map((each) => each.value)).toContain('endmill')
    expect(TOOL_RULES.subjects.map((each) => each.value)).toContain('milling')
  })

  it('reads the plan’s operation names, with Adaptive rough standing in for Rough 3D', () => {
    expect(OPERATION_RULES.subjects.map((each) => each.value)).toContain('AdaptiveRough')
    expect(OPERATION_RULES.subjects.map((each) => each.value)).not.toContain('Rough3d')
    expect(OPERATION_RULES.renamedSubjects).toEqual({ Rough3d: 'AdaptiveRough' })
  })

  it('reads an operation rule saved on Rough 3D as Adaptive rough', () => {
    const saved = {
      id: 'o',
      target: 'operation',
      subject: 'Rough3d',
      metric: 'cutTime',
      op: 'gte',
      value: 600,
      color: 'yellow',
    }
    expect(parseRules([saved], OPERATION_RULES)).toEqual([{ ...saved, subject: 'AdaptiveRough' }])
    const { rules, problems } = readRules([saved], [OPERATION_RULES, TOOL_RULES])
    expect(problems).toEqual([])
    expect(rules[0]?.subject).toBe('AdaptiveRough')
  })

  it('renames a subject only in the vocabulary that took it out', () => {
    const saved = {
      id: 't',
      target: 'tool',
      subject: 'Rough3d',
      metric: 'ld',
      op: 'gte',
      value: 6,
      color: 'yellow',
    }
    expect(readRules([saved], [TOOL_RULES]).problems[0]?.field).toBe('subject')
  })

  it('groups end mills and milling tools without counting drills as milling', () => {
    expect(toolIsSubject('endmill', 'ballEndmill')).toBe(true)
    expect(toolIsSubject('milling', 'chamfer')).toBe(true)
    expect(toolIsSubject('milling', 'drill')).toBe(false)
    expect(toolIsSubject('any', 'drill')).toBe(true)
  })

  it('makes a tool rule with its own target', () => {
    const rule = makeRule(TOOL_RULES, 'any', 'ld', 'mm', { id: 't1' })
    expect(rule).toMatchObject({ target: 'tool', metric: 'ld', op: 'gte', value: 6 })
  })

  it('offers every tool and operation measure to every subject', () => {
    expect(metricsForSubject('any', TOOL_RULES)).toHaveLength(TOOL_RULES.metrics.length)
    expect(metricsForSubject('roughing', OPERATION_RULES)).toHaveLength(
      OPERATION_RULES.metrics.length,
    )
  })
})

describe('llmRulePrompt', () => {
  it('covers every target, metric and palette id', () => {
    const prompt = llmRulePrompt([TOOL_RULES, OPERATION_RULES])
    expect(prompt).toContain('`"target":"tool"`')
    expect(prompt).toContain('`"target":"operation"`')
    expect(prompt).toContain('outsideCrib')
    expect(prompt).toContain('AdaptiveRough')
    expect(prompt).toContain('`brown`')
    expect(prompt).toContain('"version":2')
  })

  it('carries the user’s current rules', () => {
    const rule = makeRule(TOOL_RULES, 'any', 'ld', 'mm', { id: 't1' })
    expect(llmRulePrompt([TOOL_RULES], [rule])).toContain('"id": "t1"')
  })
})
