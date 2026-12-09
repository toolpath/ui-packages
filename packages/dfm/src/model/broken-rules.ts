import { hitFigure } from './dfm-explain.js'
import type { DfmCheck, DfmHit, RuleResult } from './dfm-flags.js'
import { colorValue, compareColors, ruleWords, type Rule } from '@toolpath/rules'
import { MILLING_RULES, type FeatureVocabulary } from './dfm-metrics.js'
import type { Units } from './units.js'

/**
 * A rule a feature breaks, as a row of its details says it: a coloured dot,
 * the rule, and the figure that broke it. Neutral, so an app with a checker of
 * its own fills it from its own hits, and an app on this package's checker
 * fills it with {@link brokenRules}.
 */
export interface BrokenRule {
  /** Unique among one feature's rows: the rule's id. */
  readonly key: string
  /** The dot: the rule's palette colour. */
  readonly color: string
  /** The rule: `Holes with L/D to top of part ≥ 8`, or a short label where `limit` says the rest. */
  readonly text: string
  /** What the feature measured: `9.8`. Absent for a yes/no. */
  readonly figure?: string
  /** The line it crossed, where `text` does not already say it: `≥ 8`. */
  readonly limit?: string
  /** On hover: the rule written out, and why it matters. */
  readonly note?: string
}

/**
 * A feature's hits, the one whose colour it is painted first: red before
 * yellow, by the palette's order (`compareColors`), never the list's.
 */
const byColor = (hits: readonly DfmHit[]): DfmHit[] =>
  [...hits].sort((a, b) => compareColors(a.rule.color, b.rule.color))

/**
 * The rules a feature breaks, as its details list them: one line a rule, worst
 * first by the palette, then in the rules' order, each in words — its note where it has one, else its
 * sentence — in the vocabulary its rules are in.
 */
export const brokenRules = (
  check: DfmCheck,
  tag: string,
  units: Units,
  vocabulary: FeatureVocabulary = MILLING_RULES,
): BrokenRule[] =>
  byColor(check.hitsByTag.get(tag.toLowerCase()) ?? []).map((hit) => {
    const figure = hitFigure(hit, units)
    return {
      key: hit.rule.id,
      color: colorValue(hit.rule.color),
      text: ruleWords(hit.rule, units, vocabulary),
      ...(figure ? { figure } : {}),
    }
  })

/**
 * The colour a feature is painted on the part: the one earliest in the
 * palette of the rules it breaks, for a required feature. Read from a face
 * painted alone (`region`), that face's colour where it is painted for this
 * feature; a feature painted whole, its colour. Undefined otherwise.
 */
export const featureColor = (
  check: DfmCheck,
  tag: string,
  region: number | null = null,
): string | undefined => {
  const key = tag.toLowerCase()
  const face = region === null ? undefined : check.paintedFaces.get(region)
  if (face && face.tag.toLowerCase() === key) return colorValue(face.color)
  const whole = check.paintedWhole.get(key)
  if (whole) return colorValue(whole.color)
  if (!check.required.has(key)) return undefined
  const best = byColor(check.hitsByTag.get(key) ?? [])[0]?.rule.color
  return best ? colorValue(best) : undefined
}

/**
 * A rule in the list: its result from the check, when there is one, and
 * whether it is quiet — the check is in, nothing breaks it, and it is not the
 * rule just added. A view sinks quiet rules and dims them.
 */
export interface ListedRule {
  readonly rule: Rule
  readonly result: RuleResult | null
  readonly quiet: boolean
}

/**
 * The rules in the order the list shows them. Once the check is in, rules
 * nothing breaks sink below the rest, quiet. Where a rule sits changes no
 * colour — the palette's order settles that — so they can move. `keep`, a
 * rule just added, stays where it is, so it does not jump away as it is made.
 * Before the check (`check` null), the list is as it is kept.
 */
export const ruleListOrder = (
  rules: readonly Rule[],
  check: DfmCheck | null,
  keep: string | null = null,
): ListedRule[] => {
  const byId = new Map(check?.byRule.map((result) => [result.rule.id, result]))
  const listed = rules.map((rule): ListedRule => {
    const result = byId.get(rule.id) ?? null
    const found = (result?.tags.length ?? 0) + (result?.otherTags.length ?? 0) > 0
    return { rule, result, quiet: check !== null && rule.id !== keep && !found }
  })
  return [...listed.filter((each) => !each.quiet), ...listed.filter((each) => each.quiet)]
}
