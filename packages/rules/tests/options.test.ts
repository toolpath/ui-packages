import { describe, expect, it } from 'vitest'
import {
  OPERATION_RULES,
  OP_TITLES,
  TOOL_RULES,
  comparisonChoices,
  makeRule,
  rangeEnd,
  rangeHighChoices,
  rangeLowChoices,
  subjectChoices,
  withOp,
  type Rule,
} from '../src/index.js'

describe('subjectChoices', () => {
  it('offers the short list, and more on asking', () => {
    const choices = subjectChoices('any', false, TOOL_RULES)
    expect(choices.groups).toHaveLength(1)
    expect(choices.groups[0]!.choices.map((each) => each.value)).toEqual(TOOL_RULES.quickSubjects)
    expect(choices.more).toBe('More…')
  })

  it('puts Milling tools and End mills first among tools', () => {
    const [first] = subjectChoices('any', false, TOOL_RULES).groups
    expect(first!.choices.slice(0, 3).map((each) => each.label)).toEqual([
      'Any tool',
      'Milling tools',
      'End mills',
    ])
  })

  it('adds the rule’s own subject when it is not on the short list', () => {
    const [first] = subjectChoices('keyseat', false, TOOL_RULES).groups
    expect(first!.choices.at(-1)).toEqual({ value: 'keyseat', label: 'Keyseat cutters' })
  })

  it('lists the rest under their groups’ headings once asked, each subject once', () => {
    const choices = subjectChoices('any', true, OPERATION_RULES)
    expect(choices.more).toBeUndefined()
    const [first, ...rest] = choices.groups
    expect(first!.heading).toBeUndefined()
    expect(rest.map((group) => group.heading)).toEqual(['Kinds', 'As the plan names them'])
    expect(rest[0]!.choices.map((each) => each.value)).toEqual([
      'facing',
      'threading',
      'chamfering',
    ])
    const all = choices.groups.flatMap((group) => group.choices.map((each) => each.value))
    expect(new Set(all).size).toBe(all.length)
    expect([...all].sort()).toEqual(OPERATION_RULES.subjects.map((each) => each.value).sort())
  })
})

const labels = (choices: ReturnType<typeof comparisonChoices>) =>
  choices.groups.map((group) => [group.heading, group.choices.map((choice) => choice.label)])

describe('the comparison pickers', () => {
  it('offers every comparison by its symbol', () => {
    expect(labels(comparisonChoices())).toEqual([
      [undefined, ['≥', '>', '≤', '<', '=', '≠', 'range']],
    ])
  })

  it('words each choice as the caller asks', () => {
    const titled = comparisonChoices((symbol, op) => `${symbol} ${OP_TITLES[op]}`)
    expect(titled.groups[0]?.choices[0]).toEqual({ value: 'gte', label: '≥ at least' })
  })

  it('words a range’s ends the same way their symbols read', () => {
    const wordy = (symbol: string, _op: string, title: string) => `${symbol} ${title}`
    expect(labels(rangeLowChoices(wordy))[0]).toEqual(['Range', ['≤ at most', '< less than']])
    expect(labels(rangeHighChoices(wordy))[0]).toEqual(['Range', ['< less than', '≤ at most']])
  })

  it('words the one-sided comparisons as the caller asks, and by symbol and title by default', () => {
    const wordy = (symbol: string, _op: string, title: string) => `${symbol}  ${title}`
    expect(labels(rangeLowChoices(wordy))[1]?.[1]).toContain('≥  at least')
    expect(labels(rangeHighChoices(wordy))[1]?.[1]).toContain('≠  not equal to')
    expect(labels(rangeLowChoices())[1]?.[1]).toContain('≥ at least')
  })

  it('offers a range’s ends held either way, then the one-sided comparisons', () => {
    const low = labels(rangeLowChoices())
    const high = labels(rangeHighChoices())
    expect(low[0]).toEqual(['Range', ['≤', '<']])
    expect(high[0]).toEqual(['Range', ['<', '≤']])
    expect(low[1]?.[0]).toBe('One-sided')
    expect(high[1]?.[0]).toBe('One-sided')
  })
})

describe('leaving a range or holding its end', () => {
  const range: Rule = withOp(makeRule(TOOL_RULES, 'any', 'ld', 'mm'), 'between')

  it('offers every one-sided comparison, marked apart from a range’s ends', () => {
    const values = rangeHighChoices().groups[1]!.choices.map((choice) => choice.value)
    expect(values).toHaveLength(6)
    expect(values.every((value) => value.startsWith('one:'))).toBe(true)
    expect(values).not.toContain('one:between')
  })

  it('leaves the range for a one-sided comparison', () => {
    const left = rangeEnd(range, 'one:lte', () => ({}))
    expect(left.op).toBe('lte')
  })

  it('holds an end the new way, and stays a range', () => {
    const held = rangeEnd(range, 'gt', (op) => ({ minInclusive: op !== 'gt' }))
    expect(held.op).toBe('between')
    expect('minInclusive' in held ? held.minInclusive : undefined).toBe(false)
  })
})
