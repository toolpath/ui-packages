import type { RuleMetric, RuleSubject, RuleVocabulary, Units } from './types.js'

/** A metric's start as one number for both units, or one per unit. */
type MetricStart = number | Record<Units, number>

/** Build a metric, normalising its starting value to both units. */
export const defineMetric = ({
  start,
  ...metric
}: Omit<RuleMetric, 'start'> & { start: MetricStart }): RuleMetric => ({
  ...metric,
  start: typeof start === 'number' ? { mm: start, inch: start } : start,
})

/** The vocabulary a target's rules are written in, if it is offered. */
export const vocabularyOf = (
  target: string,
  vocabularies: readonly RuleVocabulary[],
): RuleVocabulary | undefined => vocabularies.find((each) => each.target === target)

export const subjectInfo = (value: string, vocabulary: RuleVocabulary): RuleSubject | undefined =>
  vocabulary.subjects.find((each) => each.value === value)

export const metricInfo = (key: string, vocabulary: RuleVocabulary): RuleMetric | undefined =>
  vocabulary.metrics.find((each) => each.key === key)

export const subjectLabel = (value: string, vocabulary: RuleVocabulary): string =>
  subjectInfo(value, vocabulary)?.label ?? value

/**
 * The measures a subject's things can have: those with no tags, and those that
 * share one with the subject. A subject with no tags takes every measure.
 */
export const metricsForSubject = (
  subject: string,
  vocabulary: RuleVocabulary,
): readonly RuleMetric[] => {
  const tags = subjectInfo(subject, vocabulary)?.tags
  if (!tags || tags.length === 0) return vocabulary.metrics
  return vocabulary.metrics.filter(
    (metric) => !metric.tags || metric.tags.some((tag) => tags.includes(tag)),
  )
}

/** Whether a metric applies to a subject. */
export const metricApplies = (
  subject: string,
  metric: Pick<RuleMetric, 'key'>,
  vocabulary: RuleVocabulary,
): boolean => metricsForSubject(subject, vocabulary).some((each) => each.key === metric.key)
