import { colorValue, nearestColor, readColor } from './palette.js'
import { ruleFields } from './rule.js'
import { readRules } from './validate.js'
import type { Rule, RuleProblem, RuleVocabulary } from './types.js'

/** What this file is. */
export const FILE_KIND = 'toolpath-dfm-rules'

/** A rule-set file as this package writes it. One file may hold rules of every target. */
export interface RuleSetFile {
  kind: typeof FILE_KIND
  version: 2
  /** The process the rules are for, where the app says. */
  process?: string
  name?: string
  description?: string
  /** Every length in `rules` is in millimetres. */
  units: 'mm'
  rules: Rule[]
}

/** What a file read holds: the rules that read, by target, and what was skipped. */
export interface RuleSetRead {
  rules: Rule[]
  /** Each target the file held, by target key. */
  byTarget: Map<string, Rule[]>
  /** How many rules the file held that could not be read. */
  skipped: number
  /** Why rules were skipped, naming each by its place. */
  problems: RuleProblem[]
  name?: string
}

export interface RuleSetMeta {
  name?: string
  description?: string
  process?: string
}

/** The target a rule of a file from before targets is: features. */
const V1_TARGET = 'feature'

/**
 * A rule's colour as a file writes it. A reader from before targets (the CAD
 * Viewer before ranked colours) took every rule as a feature rule and only a
 * `#rrggbb` colour: a feature rule's colour is its palette's hex, so that
 * reader imports it, and any other target's is its palette id, so that reader
 * skips the rule rather than read it as a feature rule. This package reads
 * both back as the id.
 */
const fileColor = (rule: Rule): string =>
  rule.target === V1_TARGET
    ? colorValue(rule.color)
    : (readColor(rule.color) ?? nearestColor(rule.color) ?? rule.color)

/**
 * The rules as a pretty-printed file, every target in one list, each with only
 * its own fields and its colour as {@link fileColor} writes it.
 */
export const serializeRuleSet = (rules: readonly Rule[], meta: RuleSetMeta = {}): string => {
  const file: RuleSetFile = {
    kind: FILE_KIND,
    version: 2,
    ...(meta.process ? { process: meta.process } : {}),
    ...(meta.name ? { name: meta.name } : {}),
    ...(meta.description ? { description: meta.description } : {}),
    units: 'mm',
    rules: rules.map((rule) => ({ ...ruleFields(rule), color: fileColor(rule) })),
  }
  return JSON.stringify(file, null, 2)
}

/** The target a v1 file's rules are, when a rule does not say: features. */
const defaultTarget = (
  wrapper: Record<string, unknown>,
  vocabularies: readonly RuleVocabulary[],
): string | undefined => {
  if (typeof wrapper.target === 'string') return wrapper.target
  return vocabularies.some((each) => each.target === V1_TARGET) ? V1_TARGET : undefined
}

/**
 * A rule-set file read: v2's one list with a target on every rule, or v1's
 * one-kind file, flat ranges and hex colours included. A file of another
 * process is refused rather than read as rules it is not; an unknown target is
 * skipped and reported.
 */
export const parseRuleSetFile = (
  text: string,
  vocabularies: readonly RuleVocabulary[],
): RuleSetRead | { error: string; problems?: RuleProblem[] } => {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { error: 'This is not JSON.' }
  }
  const wrapper =
    Array.isArray(raw) || typeof raw !== 'object' || raw === null
      ? {}
      : (raw as Record<string, unknown>)
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && raw !== null && Array.isArray(wrapper.rules)
      ? (wrapper.rules as unknown[])
      : null
  if (!list) return { error: 'No rules in it: expected an object with a "rules" list.' }
  if (wrapper.kind !== undefined && wrapper.kind !== FILE_KIND) {
    return { error: `It is a ${JSON.stringify(wrapper.kind)} file, not a rule set.` }
  }
  if (wrapper.version !== undefined && wrapper.version !== 1 && wrapper.version !== 2) {
    return {
      error: `It is version ${JSON.stringify(wrapper.version)} of the format; this reads versions 1 and 2.`,
    }
  }
  if (wrapper.units !== undefined && wrapper.units !== 'mm') {
    return { error: `Its lengths are in ${JSON.stringify(wrapper.units)}; only "mm" can be read.` }
  }
  // A file of one process reads only into vocabularies of that process (or of
  // none): milling and turning feature rules share a target but not a meaning.
  const process = wrapper.process
  const usable =
    typeof process === 'string'
      ? vocabularies.filter((each) => each.process === undefined || each.process === process)
      : vocabularies
  if (vocabularies.length > 0 && usable.length === 0) {
    return {
      error: `This is a ${String(process)} rule set, and this editor does not take ${String(process)} rules.`,
    }
  }
  const fallbackTarget = defaultTarget(wrapper, usable)
  const withTargets = list.map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry
    const rule = entry as Record<string, unknown>
    return rule.target === undefined && fallbackTarget !== undefined
      ? { ...rule, target: fallbackTarget }
      : rule
  })
  const read = readRules(withTargets, usable)
  if (read.rules.length === 0) {
    return {
      error: read.problems[0]?.message ?? 'None of its rules could be read.',
      problems: read.problems,
    }
  }
  const byTarget = new Map<string, Rule[]>()
  for (const rule of read.rules) {
    byTarget.set(rule.target, [...(byTarget.get(rule.target) ?? []), rule])
  }
  const name = typeof wrapper.name === 'string' ? wrapper.name : undefined
  return {
    rules: read.rules,
    byTarget,
    skipped: list.length - read.rules.length,
    problems: read.problems,
    ...(name ? { name } : {}),
  }
}

/** What an app says once a set is imported: `Imported 3 rules (Aluminium), 1 skipped`. */
export const importNote = ({ rules, skipped, name }: RuleSetRead): string => {
  const count = `Imported ${rules.length} rule${rules.length === 1 ? '' : 's'}`
  const named = name ? ` (${name})` : ''
  const some = skipped > 0 ? `, ${skipped} skipped` : ''
  return `${count}${named}${some}`
}

/** What an app says when a set cannot be imported. */
export const importError = (reason: string): string => `Could not import: ${reason}`
