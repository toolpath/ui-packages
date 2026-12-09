import { RANGE_HIGHS, RANGE_LOWS, OPS, opSymbol, withOp } from './rule.js'
import { metricsForSubject, subjectLabel } from './vocabulary.js'
import type { Rule, RuleOp, RuleVocabulary } from './types.js'

export interface Choice {
  value: string
  label: string
}

export interface ChoiceGroup {
  heading?: string
  choices: Choice[]
}

export interface Choices {
  groups: ChoiceGroup[]
  more?: string
}

export const OP_TITLES = {
  gte: 'at least',
  gt: 'more than',
  lte: 'at most',
  lt: 'less than',
  eq: 'equal to',
  ne: 'not equal to',
  between: 'a range, between two numbers',
} as const satisfies Record<RuleOp, string>

const LOW_SYMBOLS = { gte: '≤', gt: '<' } as const
export const LOW_TITLES = { gte: 'at most', gt: 'less than' } as const

export type OpLabel = (symbol: string, op: RuleOp, title: string) => string
const symbolOnly: OpLabel = (symbol) => symbol
const symbolAndTitle: OpLabel = (symbol, _op, title) => `${symbol} ${title}`

const ONE_SIDED = 'one:'

/** How a picker words one comparison. */
export const comparisonChoices = (label: OpLabel = symbolOnly): Choices => ({
  groups: [
    { choices: OPS.map((op) => ({ value: op, label: label(opSymbol(op), op, OP_TITLES[op]) })) },
  ],
})

const oneSidedChoices = (label: OpLabel): ChoiceGroup => ({
  heading: 'One-sided',
  choices: OPS.filter((op) => op !== 'between').map((op) => ({
    value: `${ONE_SIDED}${op}`,
    label: label(opSymbol(op), op, OP_TITLES[op]),
  })),
})

/** A range's low end, held either way, and the one-sided comparisons to leave it by. */
export const rangeLowChoices = (label?: OpLabel): Choices => ({
  groups: [
    {
      heading: 'Range',
      choices: RANGE_LOWS.map((op) => ({
        value: op,
        label: (label ?? symbolOnly)(LOW_SYMBOLS[op], op, LOW_TITLES[op]),
      })),
    },
    oneSidedChoices(label ?? symbolAndTitle),
  ],
})

/** A range's high end, held either way, and the one-sided comparisons to leave it by. */
export const rangeHighChoices = (label?: OpLabel): Choices => ({
  groups: [
    {
      heading: 'Range',
      choices: RANGE_HIGHS.map((op) => ({
        value: op,
        label: (label ?? symbolOnly)(opSymbol(op), op, OP_TITLES[op]),
      })),
    },
    oneSidedChoices(label ?? symbolAndTitle),
  ],
})

/** A range end's choice made: the end held a new way, or a one-sided comparison in its place. */
export const rangeEnd = (rule: Rule, chosen: string, hold: (op: string) => Partial<Rule>): Rule =>
  chosen.startsWith(ONE_SIDED)
    ? withOp(rule, chosen.slice(ONE_SIDED.length) as RuleOp)
    : ({ ...rule, ...hold(chosen) } as Rule)

/** What a rule can be about: the short list, then every other subject once asked for. */
export const subjectChoices = (
  current: string,
  all: boolean,
  vocabulary: RuleVocabulary,
): Choices => {
  const quick = vocabulary.quickSubjects ?? []
  const firstValues = [...quick, ...(quick.includes(current) ? [] : [current])]
  const first = {
    choices: firstValues.map((value) => ({
      value,
      label: subjectLabel(value, vocabulary),
    })),
  }
  if (!all) {
    return {
      groups: [first],
      ...(vocabulary.subjects.length > firstValues.length ? { more: 'More…' } : {}),
    }
  }
  const rest = vocabulary.subjects.filter((each) => !firstValues.includes(each.value))
  return {
    groups: [
      first,
      ...(rest.length > 0
        ? [
            {
              heading: 'More',
              choices: rest.map((each) => ({ value: each.value, label: each.label })),
            },
          ]
        : []),
    ],
  }
}

/** What a rule can measure on its subject: the short list, then everything else under headings. */
export const metricChoices = (
  subject: string,
  current: string,
  all: boolean,
  vocabulary: RuleVocabulary,
): Choices => {
  const quick = vocabulary.quickMetrics ?? []
  const offered = metricsForSubject(subject, vocabulary)
  const quickMetrics = offered
    .filter((metric) => quick.includes(metric.key) || metric.key === current)
    .sort(
      (a, b) =>
        (quick.indexOf(a.key) === -1 ? quick.length : quick.indexOf(a.key)) -
        (quick.indexOf(b.key) === -1 ? quick.length : quick.indexOf(b.key)),
    )
  const rest = offered.filter((metric) => !quickMetrics.includes(metric))
  const first = { choices: quickMetrics.map(choice) }
  if (!all) {
    return {
      groups: [first],
      ...(rest.length > 0 ? { more: 'More measures…' } : {}),
    }
  }
  const groups = new Map<string, Choice[]>()
  for (const metric of rest) {
    groups.set(metric.group, [...(groups.get(metric.group) ?? []), choice(metric)])
  }
  return {
    groups: [first, ...[...groups].map(([heading, choices]) => ({ heading, choices }))],
  }
}

const choice = ({ key, label }: { key: string; label: string }): Choice => ({
  value: key,
  label,
})
