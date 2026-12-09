import { describe, expect, it } from 'vitest'
import { metricChoices, subjectChoices } from '@toolpath/rules'
import { MILLING_RULES } from '../../src/model/dfm-metrics.js'

const values = (group: { choices: readonly { value: string }[] } | undefined) =>
  group?.choices.map((choice) => choice.value) ?? []

describe('subjectChoices', () => {
  const quick = MILLING_RULES.quickSubjects

  it('offers the short list, and more on asking', () => {
    const choices = subjectChoices(quick[0] ?? '', false, MILLING_RULES)
    expect(values(choices.groups[0])).toEqual([...quick])
    expect(choices.more).toBe('More…')
  })

  it('adds the rule’s own subject when it is not on the short list', () => {
    const other = MILLING_RULES.subjects.find((each) => !quick.includes(each.value))?.value ?? ''
    expect(values(subjectChoices(other, false, MILLING_RULES).groups[0])).toEqual([...quick, other])
  })

  it('lists every other subject once asked, under its group, without repeating the short list', () => {
    const choices = subjectChoices(quick[0] ?? '', true, MILLING_RULES)
    expect(choices.groups.slice(1).map((group) => group.heading)).toEqual([
      'Groups',
      'Feature types',
    ])
    const rest = choices.groups.slice(1).flatMap(values)
    expect(rest.some((value) => quick.includes(value))).toBe(false)
    expect(rest).toHaveLength(MILLING_RULES.subjects.length - quick.length)
    expect(choices.more).toBeUndefined()
  })
})

describe('metricChoices', () => {
  it('puts the short list first, in its own order', () => {
    const first = values(metricChoices('any', '', false, MILLING_RULES).groups[0])
    const order = first.map((key) => MILLING_RULES.quickMetrics.indexOf(key))
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('adds the rule’s own measure when it is not on the short list', () => {
    const everything = metricChoices('any', '', true, MILLING_RULES)
    const other = everything.groups.slice(1).flatMap(values)[0] ?? ''
    expect(values(metricChoices('any', other, false, MILLING_RULES).groups[0])).toContain(other)
  })

  it('lists everything else under headings once asked, each measure once', () => {
    const groups = metricChoices('any', '', true, MILLING_RULES).groups
    expect(groups.slice(1).every((group) => group.heading)).toBe(true)
    const all = groups.flatMap(values)
    expect(new Set(all).size).toBe(all.length)
  })
})
