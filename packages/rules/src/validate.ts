import { DEFAULT_RULE_COLOR, nearestColor, readColor } from './palette.js'
import { OPS } from './rule.js'
import { metricInfo, metricsForSubject, subjectInfo, vocabularyOf } from './vocabulary.js'
import type {
  Rule,
  RuleComparison,
  RuleMetric,
  RuleOp,
  RuleProblem,
  RuleVocabulary,
} from './types.js'

/** How long a rule's note can be: a sentence or two. */
export const RULE_NOTE_MAX = 500
/** How many rules one set or file may hold. */
export const MAX_RULES = 200
/** How long a rule's id may be. */
export const RULE_ID_MAX = 40

/** A value a metric can take: not below zero unless signed, and whole if a count. */
const isValue = (value: unknown, metric: RuleMetric | undefined): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  (value >= 0 || metric?.signed === true) &&
  (metric?.quantity !== 'count' || Number.isInteger(value))

const problem = (index: number, field: string | undefined, message: string): RuleProblem => ({
  index,
  ...(field ? { field } : {}),
  message: `Rule ${index + 1} ${message}`,
})

/**
 * The colour a rule carries: its id, a palette or retired value, the palette
 * colour nearest a hex of its own, or an old severity.
 */
const colorOf = (raw: Record<string, unknown>): string | null => {
  const color = readColor(raw.color) ?? nearestColor(raw.color)
  if (color) return color
  return raw.severity === 'critical' ? 'red' : raw.severity === 'warning' ? 'yellow' : null
}

/** The id a rule that has none is read with: its place, so the same list always reads the same. */
const placeId = (index: number): string => `rule-${index + 1}`

/** One rule read against one vocabulary, with the first problem that stops it. */
const readOne = (
  raw: unknown,
  vocabulary: RuleVocabulary,
  index: number,
): { rule: Rule } | { problem: RuleProblem } => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { problem: problem(index, undefined, 'is not a rule.') }
  }
  const stored = raw as Record<string, unknown>
  const named = typeof stored.subject === 'string' ? stored.subject : ''
  // A subject taken out reads as the one that replaced it.
  const subject = subjectInfo(named, vocabulary)
    ? named
    : (vocabulary.renamedSubjects?.[named] ?? named)
  if (!subjectInfo(subject, vocabulary)) {
    return { problem: problem(index, 'subject', 'flags something this set does not know.') }
  }
  const key = typeof stored.metric === 'string' ? stored.metric : ''
  const metric = metricInfo(key, vocabulary)
  if (!metric) {
    return { problem: problem(index, 'metric', 'measures something this set does not know.') }
  }
  if (!metricsForSubject(subject, vocabulary).some((each) => each.key === metric.key)) {
    return {
      problem: problem(
        index,
        'metric',
        `measures ${metric.label.toLowerCase()}, which ${subjectInfo(subject, vocabulary)?.label.toLowerCase() ?? 'that subject'} do not have.`,
      ),
    }
  }
  const flagLike = metric.quantity === 'flag' || metric.quantity === 'presence'
  let comparison: RuleComparison
  if (flagLike) {
    comparison = { op: 'gte', value: 0 }
  } else if (stored.op === 'between') {
    const min = typeof stored.min === 'number' ? stored.min : stored.value
    const max = stored.max
    if (!isValue(min, metric) || !isValue(max, metric)) {
      return { problem: problem(index, 'max', 'needs a range with two numbers.') }
    }
    if (!(max > min)) {
      return { problem: problem(index, 'max', 'needs a range’s high end above its low end.') }
    }
    comparison = {
      op: 'between',
      min,
      max,
      ...(typeof stored.minInclusive === 'boolean'
        ? { minInclusive: stored.minInclusive }
        : stored.lowOp === 'gt'
          ? { minInclusive: false }
          : {}),
      ...(typeof stored.maxInclusive === 'boolean'
        ? { maxInclusive: stored.maxInclusive }
        : stored.highOp === 'lte'
          ? { maxInclusive: true }
          : {}),
    }
  } else {
    const op = stored.op
    if (op !== 'gte' && op !== 'gt' && op !== 'lte' && op !== 'lt' && op !== 'eq' && op !== 'ne') {
      return { problem: problem(index, 'op', 'needs a comparison it knows.') }
    }
    if (!isValue(stored.value, metric)) {
      return { problem: problem(index, 'value', 'needs a value it can measure.') }
    }
    comparison = { op, value: stored.value }
  }
  const color = colorOf(stored)
  if (!color) {
    return { problem: problem(index, 'color', 'needs a colour from the palette.') }
  }
  const id =
    typeof stored.id === 'string' && stored.id.trim()
      ? stored.id.trim().slice(0, RULE_ID_MAX)
      : placeId(index)
  const note = typeof stored.note === 'string' ? stored.note.trim().slice(0, RULE_NOTE_MAX) : ''
  return {
    rule: {
      id,
      target: vocabulary.target,
      subject,
      metric: metric.key,
      ...comparison,
      color,
      ...(note ? { note } : {}),
    },
  }
}

/** The vocabulary a rule names, or the only one offered when it names none. */
const vocabularyFor = (
  raw: unknown,
  vocabularies: readonly RuleVocabulary[],
  index: number,
): { vocabulary: RuleVocabulary } | { problem: RuleProblem } => {
  const target =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>).target
      : undefined
  if (target === undefined || target === null) {
    return vocabularies.length === 1
      ? { vocabulary: vocabularies[0]! }
      : { problem: problem(index, 'target', 'must say which kind of rule it is.') }
  }
  if (typeof target !== 'string') {
    return { problem: problem(index, 'target', 'must say which kind of rule it is.') }
  }
  const vocabulary = vocabularyOf(target, vocabularies)
  return vocabulary
    ? { vocabulary }
    : { problem: problem(index, 'target', `is a ${target} rule, a kind this set does not hold.`) }
}

/** An id not yet taken, from a taken one: `r1` becomes `r1-2`, then `r1-3`. */
const freeId = (id: string, taken: ReadonlySet<string>): string => {
  for (let n = 2; ; n++) {
    const suffix = `-${n}`
    const next = `${id.slice(0, RULE_ID_MAX - suffix.length)}${suffix}`
    if (!taken.has(next)) return next
  }
}

/** A rule read, or the problem that stops it. */
export type RuleRead = { rule: Rule } | { problem: RuleProblem }

/** One stored rule, checked against one vocabulary. */
export const readRule = (raw: unknown, vocabulary: RuleVocabulary, index = 0): RuleRead =>
  readOne(raw, vocabulary, index)

/** What a list of rules read to: the rules that read, and every problem found. */
export interface RulesRead {
  rules: Rule[]
  problems: RuleProblem[]
}

/**
 * Every stored rule read against the vocabularies offered. A rule that names
 * no target is read as the only vocabulary's; one that names a target the set
 * does not hold is a problem rather than being guessed at.
 */
export const readRules = (
  raw: unknown,
  vocabularies: readonly RuleVocabulary[],
  { max = MAX_RULES }: { max?: number } = {},
): RulesRead => {
  if (!Array.isArray(raw)) {
    return { rules: [], problems: [problem(-1, undefined, 'must be a list.')] }
  }
  if (raw.length > max) {
    return {
      rules: [],
      problems: [problem(-1, undefined, `holds more than ${max} rules.`)],
    }
  }
  const rules: Rule[] = []
  const problems: RuleProblem[] = []
  const ids = new Set<string>()
  raw.forEach((entry, index) => {
    const found = vocabularyFor(entry, vocabularies, index)
    if ('problem' in found) {
      problems.push(found.problem)
      return
    }
    const read = readOne(entry, found.vocabulary, index)
    if ('problem' in read) {
      problems.push(read.problem)
      return
    }
    const rule = ids.has(read.rule.id) ? { ...read.rule, id: freeId(read.rule.id, ids) } : read.rule
    ids.add(rule.id)
    rules.push(rule)
  })
  return { rules, problems }
}

/**
 * Stored rules, the ones that read in this vocabulary; null when what is
 * stored is not a list at all. This is the lenient wrapper an app uses to read
 * data it already trusts; server input uses {@link readRules}.
 */
export const parseRules = (raw: unknown, vocabulary: RuleVocabulary): Rule[] | null =>
  Array.isArray(raw) ? readRules(raw, [vocabulary]).rules : null

/** Whether a comparison is one of the one-sided ones. */
export const isOneSided = (op: RuleOp): boolean => op !== 'between'

/** Every comparison, for an editor's picker. */
export const COMPARISONS = OPS

/** A valid colour for a rule, or the default when none is given. */
export const ruleColor = (color: unknown): string => readColor(color) ?? DEFAULT_RULE_COLOR
