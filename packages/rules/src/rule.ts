import { DEFAULT_RULE_COLOR } from './palette.js'
import { formatMeasured } from './units.js'
import { metricInfo, metricsForSubject, subjectLabel } from './vocabulary.js'
import type {
  NewRuleOptions,
  Rule,
  RuleComparison,
  RuleMetric,
  RuleOp,
  RuleVocabulary,
  Units,
} from './types.js'

/** How near a measured figure must be to count as equal: half a percent of the rule's value. */
export const EQUAL_TOLERANCE = 0.005

export const OPS: readonly RuleOp[] = ['gte', 'gt', 'lte', 'lt', 'eq', 'ne', 'between']

const OP_SYMBOLS: Record<RuleOp, string> = {
  gte: '≥',
  gt: '>',
  lte: '≤',
  lt: '<',
  eq: '=',
  ne: '≠',
  between: 'range',
}

export const opSymbol = (op: RuleOp): string => OP_SYMBOLS[op]

export const RANGE_LOWS: readonly ('gte' | 'gt')[] = ['gte', 'gt']
export const RANGE_HIGHS: readonly ('lt' | 'lte')[] = ['lt', 'lte']

/** The non-comparison fields of a rule: identity, target, subject, metric, colour and note. */
export type RuleBase = Omit<Rule, keyof RuleComparison>

/** A rule without its comparison fields. */
export const baseOf = (rule: Rule): RuleBase => {
  const copy = { ...rule } as Record<string, unknown>
  delete copy.op
  delete copy.value
  delete copy.min
  delete copy.max
  delete copy.minInclusive
  delete copy.maxInclusive
  return copy as RuleBase
}

/**
 * A rule's own fields and nothing else, for writing it where it leaves the
 * app: a rule-set file or a prompt. An app's extra fields (which materials,
 * whether it is on) mean nothing outside it.
 */
export const ruleFields = (rule: Rule): Rule => {
  const base = {
    id: rule.id,
    target: rule.target,
    subject: rule.subject,
    metric: rule.metric,
    color: rule.color,
    ...(rule.note ? { note: rule.note } : {}),
  }
  return rule.op === 'between'
    ? {
        ...base,
        op: 'between',
        min: rule.min,
        max: rule.max,
        ...(rule.minInclusive === undefined ? {} : { minInclusive: rule.minInclusive }),
        ...(rule.maxInclusive === undefined ? {} : { maxInclusive: rule.maxInclusive }),
      }
    : { ...base, op: rule.op, value: rule.value }
}

/** The number a comparison starts from when it becomes a range: a one-sided rule's value, or a range's low end. */
export const lowValueOf = (rule: Rule): number => (rule.op === 'between' ? rule.min : rule.value)

/** A range's high end: its own, or as far again above its low one (at least 1) where it has none yet. */
export const upperOf = (rule: Rule): number =>
  rule.op === 'between' ? rule.max : rule.value + Math.max(Math.abs(rule.value), 1)

/** How a range holds its low end. */
export const lowOf = (rule: Rule): 'gte' | 'gt' =>
  rule.op === 'between' ? (rule.minInclusive === false ? 'gt' : 'gte') : 'gte'

/** How a range holds its high end. */
export const highOf = (rule: Rule): 'lt' | 'lte' =>
  rule.op === 'between' ? (rule.maxInclusive === true ? 'lte' : 'lt') : 'lt'

/** A fresh id for a rule: unique enough within the list. */
export const newRuleId = (): string => Math.random().toString(36).slice(2, 10)

/** The comparison a metric starts in. */
const startComparison = (metric: RuleMetric, units: Units): RuleComparison =>
  metric.op === 'between'
    ? {
        op: 'between',
        min: metric.start[units],
        max: metric.start[units] + Math.max(Math.abs(metric.start[units]), 1),
        minInclusive: true,
        maxInclusive: false,
      }
    : { op: metric.op, value: metric.start[units] }

/**
 * A new rule for a subject and metric, at the metric's own starting value in
 * the reader's units, in the vocabulary's colour for a new rule.
 */
export const makeRule = (
  vocabulary: RuleVocabulary,
  subject: string,
  metricKey: string,
  units: Units,
  { id = newRuleId(), color = DEFAULT_RULE_COLOR, note }: NewRuleOptions = {},
): Rule => {
  const metric = metricInfo(metricKey, vocabulary) ?? vocabulary.fallbackMetric
  return {
    id,
    target: vocabulary.target,
    subject,
    metric: metric.key,
    ...startComparison(metric, units),
    color,
    ...(note?.trim() ? { note: note.trim() } : {}),
  }
}

/** A rule with its comparison changed: a range gets a high end, and anything else loses it. */
export const withOp = (rule: Rule, op: RuleOp): Rule => {
  const base = baseOf(rule)
  if (op === 'between') {
    return {
      ...base,
      op,
      min: lowValueOf(rule),
      max: upperOf(rule),
      minInclusive: rule.op === 'between' ? rule.minInclusive !== false : true,
      maxInclusive: rule.op === 'between' ? rule.maxInclusive === true : false,
    }
  }
  return { ...base, op, value: lowValueOf(rule) }
}

/** A rule with its metric moved: the metric's own way and starting value, since the old ones meant something else. */
export const withMetric = (
  rule: Rule,
  metricKey: string,
  units: Units,
  vocabulary: RuleVocabulary,
): Rule => {
  const metric = metricInfo(metricKey, vocabulary)
  if (!metric) return rule
  return { ...baseOf(rule), metric: metric.key, ...startComparison(metric, units) }
}

/** A rule with its subject moved, and its metric too when the new subject has no such measure. */
export const withSubject = (
  rule: Rule,
  subject: string,
  units: Units,
  vocabulary: RuleVocabulary,
): Rule => {
  const metrics = metricsForSubject(subject, vocabulary)
  const moved = { ...rule, subject }
  return metrics.some((each) => each.key === rule.metric)
    ? moved
    : withMetric(moved, (metrics[0] ?? vocabulary.fallbackMetric).key, units, vocabulary)
}

/** A rule as one plain line: "Holes with L/D ≥ 8", "Holes with 4 ≤ L/D < 8", "Any tool with reach L/D ≥ 6". */
export const describeRule = (rule: Rule, units: Units, vocabulary: RuleVocabulary): string => {
  const metric = metricInfo(rule.metric, vocabulary)
  const subject = subjectLabel(rule.subject, vocabulary)
  if (!metric) return subject
  if (metric.quantity === 'presence') return `${subject}, ${metric.label}`
  if (metric.quantity === 'flag') {
    const joiner = metric.joiner ?? 'with'
    return joiner ? `${subject} ${joiner} ${metric.label}` : `${subject} ${metric.label}`
  }
  const shown = (value: number): string => formatMeasured(metric.quantity, value, units)
  if (rule.op === 'between') {
    const low = rule.minInclusive === false ? '<' : '≤'
    const high = rule.maxInclusive === true ? '≤' : '<'
    return `${subject} with ${shown(rule.min)} ${low} ${metric.label} ${high} ${shown(rule.max)}`
  }
  return `${subject} with ${metric.label} ${opSymbol(rule.op)} ${shown(rule.value)}`
}

/**
 * What a rule holds a figure to, without its subject: `L/D ≥ 8`,
 * `diameter ≤ 0.0625"`, or a flag's own name. Empty for a measure the
 * vocabulary does not know.
 */
export const describeLimit = (rule: Rule, units: Units, vocabulary: RuleVocabulary): string => {
  const metric = metricInfo(rule.metric, vocabulary)
  if (!metric) return ''
  if (metric.quantity === 'flag' || metric.quantity === 'presence') return metric.label
  const shown = (value: number): string => formatMeasured(metric.quantity, value, units)
  if (rule.op === 'between') {
    const low = rule.minInclusive === false ? '<' : '≤'
    const high = rule.maxInclusive === true ? '≤' : '<'
    return `${shown(rule.min)} ${low} ${metric.label} ${high} ${shown(rule.max)}`
  }
  return `${metric.label} ${opSymbol(rule.op)} ${shown(rule.value)}`
}

/** A rule in words wherever it is named: its note where it has one, else its default sentence. */
export const ruleWords = (rule: Rule, units: Units, vocabulary: RuleVocabulary): string =>
  rule.note?.trim() || describeRule(rule, units, vocabulary)

/** Whether a measured value breaks a rule. */
export const breaks = (
  rule: Rule,
  metric: Pick<RuleMetric, 'quantity'>,
  value: number,
): boolean => {
  if (metric.quantity === 'presence') return true
  if (metric.quantity === 'flag') return value > 0
  switch (rule.op) {
    case 'gte':
      return value >= rule.value
    case 'gt':
      return value > rule.value
    case 'lte':
      return value <= rule.value
    case 'lt':
      return value < rule.value
    case 'between': {
      const aboveLow = rule.minInclusive === false ? value > rule.min : value >= rule.min
      const belowHigh = rule.maxInclusive === true ? value <= rule.max : value < rule.max
      return aboveLow && belowHigh
    }
    default: {
      // Measured figures carry noise: equal is within half a percent (or a hair, at zero).
      const equal =
        Math.abs(value - rule.value) <= Math.max(Math.abs(rule.value) * EQUAL_TOLERANCE, 1e-6)
      return rule.op === 'ne' ? !equal : equal
    }
  }
}

/**
 * How far past a rule a value is: null when it does not break it, 1 at the
 * line, 2 twice past it. Useful for ordering hits and wording the furthest.
 */
export const overshoot = (
  rule: Rule,
  metric: Pick<RuleMetric, 'quantity'>,
  value: number,
): number | null => {
  if (!breaks(rule, metric, value)) return null
  if (metric.quantity === 'flag' || metric.quantity === 'presence') return 2
  if (rule.op === 'gte' || rule.op === 'gt') {
    return rule.value > 0 ? value / rule.value : 2
  }
  if (rule.op === 'lte' || rule.op === 'lt') {
    return value > 0 ? rule.value / value : 2
  }
  return 1
}

/**
 * Which way a measured figure is worse against a rule: up for ≥ and >, down
 * for ≤ and <, and for a range or an equality the measure's own way.
 */
export const worseUpward = (rule: Rule, metric: Pick<RuleMetric, 'op'>): boolean => {
  if (rule.op === 'gte' || rule.op === 'gt') return true
  if (rule.op === 'lte' || rule.op === 'lt') return false
  return metric.op !== 'lte' && metric.op !== 'lt'
}
