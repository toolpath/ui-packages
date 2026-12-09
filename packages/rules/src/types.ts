/**
 * The rule model: what a rule is, what an app can say with one, and the
 * vocabularies that bound it.
 *
 * Values are canonical: millimetres, square millimetres, degrees, seconds,
 * mm/min, m/min and plain ratios. A rule's `color` names a palette entry, not
 * a hex value, so saved rules outlive a palette change.
 */

/** The unit a length is shown in. Canonical values are always millimetres. */
export type Units = 'mm' | 'inch'

/** How a figure is read, typed and shown. */
export type RuleQuantity =
  | 'length'
  | 'area'
  | 'angle'
  | 'ratio'
  | 'count'
  | 'percent'
  | 'flag'
  | 'presence'
  | 'minutes'
  | 'feed'
  | 'rpm'
  | 'surfaceSpeed'

/** Every comparison a rule can use. `between` carries a range instead of a value. */
export type RuleOp = 'gte' | 'gt' | 'lte' | 'lt' | 'eq' | 'ne' | 'between'

/** How a range holds its low end: at or above it, or above it. */
export type RangeLow = 'gte' | 'gt'
/** How a range holds its high end: below it, or at or below it. */
export type RangeHigh = 'lt' | 'lte'

/**
 * A rule's comparison. The union exists so a range cannot carry a stray
 * `value`, and a one-sided rule cannot carry range ends.
 */
export type RuleComparison =
  | {
      op: 'gte' | 'gt' | 'lte' | 'lt' | 'eq' | 'ne'
      /** Canonical value the measured figure is held to. */
      value: number
    }
  | {
      op: 'between'
      /** The low end, canonical. */
      min: number
      /** The high end, canonical. Always above `min`. */
      max: number
      /** Whether the low end itself is inside the range. Defaults to true. */
      minInclusive?: boolean
      /** Whether the high end itself is inside the range. Defaults to false. */
      maxInclusive?: boolean
    }

/** One colour a rule can wear. The palette's order is the rank. */
export interface RuleColor {
  /** Stable id saved on a rule. */
  id: string
  /** The colour's name in words. */
  name: string
  /** `#rrggbb`, for rendering. */
  value: string
}

/** What a rule reads: a feature, a tool, one operation, or an app's own target. */
export type RuleTarget = string

/** A rule: a subject and metric held to a comparison, with a palette colour and an optional note. */
export type Rule = {
  /** Stable within its set, so a list can key its rows and a flag can name the rule it broke. */
  id: string
  /** Which vocabulary its subject and metric belong to. */
  target: RuleTarget
  /** A value from its vocabulary's subjects. */
  subject: string
  /** A key from its vocabulary's metrics. */
  metric: string
  /** A palette entry's id, such as `red`; never a raw hex value. */
  color: string
  /** The shop's own words for the rule, said in place of its default sentence. */
  note?: string
} & RuleComparison

/** A measure a rule can test: its key, words, unit, starting value and where it is grouped. */
export interface RuleMetric {
  key: string
  /** As the rule sentence reads it: "L/D", "depth below top". */
  label: string
  /** The heading it is listed under when choosing. */
  group: string
  quantity: RuleQuantity
  /** Which way is worse for a new rule: deep is bad (gte), a tiny corner is bad (lte). */
  op: RuleOp
  /** What a new rule starts at, kept apart per unit so both read as round numbers. */
  start: Record<Units, number>
  /** A plain explanation shown when choosing it. */
  hint: string
  /** Whether a rule may name a value below zero. */
  signed?: true
  /** Tags a subject must share for this measure to apply; every subject when left out. */
  tags?: readonly string[]
  /**
   * The word between the subject and a yes/no measure's label in a rule's sentence: "with"
   * when left out ("Holes with a thread"), another word ("Adaptive rough on a tilted setup"),
   * or '' for a label that reads straight after the subject ("Any tool made outside the tool crib").
   */
  joiner?: string
}

/** A subject a rule can name: "Holes", "Any tool", "Roughing". */
export interface RuleSubject {
  value: string
  label: string
  group: string
  /** Tags a measure must share for it to apply; every measure when left out. */
  tags?: readonly string[]
}

/** An LLM prompt section for one process's rules. */
export interface PromptScript {
  /** The opening line: what the user is setting checks up for. */
  intro: string
  /** How the interview runs, and what not to ask about. */
  how: string
  /** The interview's rounds, a question to a line. */
  rounds: readonly string[]
  /** Which things a rule fires on. */
  counting: string
  /** One rule of each shape, which the parser reads back. */
  example: readonly Rule[]
}

/**
 * Everything a set of rules can say for one target: its measures, subjects,
 * short lists, file name and prompt. Pure data, so an editor, a checker and a
 * file reader all read it the same way.
 */
export interface RuleVocabulary {
  /** What these rules are about: `feature`, `tool`, `operation`, or an app's own key. */
  target: RuleTarget
  /** The process the vocabulary belongs to, when a file needs to say: milling or turning. */
  process?: string
  metrics: readonly RuleMetric[]
  subjects: readonly RuleSubject[]
  /** Values offered first when choosing a subject. */
  quickSubjects?: readonly string[]
  /** Keys offered first when choosing a measure. */
  quickMetrics?: readonly string[]
  /** What a new or moved rule falls back on when its own measure is unknown. */
  fallbackMetric: RuleMetric
  /**
   * Subjects taken out of the vocabulary, each read as the subject that
   * replaced it, so a rule saved on one is not lost: `{ Rough3d: 'AdaptiveRough' }`.
   */
  renamedSubjects?: Readonly<Record<string, string>>
  /** What an exported set is saved as. */
  fileName?: string
  /** The LLM interview for this vocabulary, where it has one of its own. */
  prompt?: PromptScript
}

/** A new rule's optional overrides. */
export interface NewRuleOptions {
  id?: string
  color?: string
  note?: string
}

/** A problem found while reading a rule, with the rule's place in its list. */
export interface RuleProblem {
  /** Zero-based position in the list that was read. */
  index: number
  /** The field at fault, where one can be named. */
  field?: string
  /** A sentence an app can show as it is. */
  message: string
}
