/**
 * `@toolpath/rules` — the rule model, vocabularies, palette, validation,
 * wording and rule-set files. Logic only: no React, DOM or CSS.
 *
 * A rule is a subject and a metric held to a comparison, wearing a palette
 * colour and optionally carrying the shop's own note. Values are canonical:
 * millimetres, square millimetres, degrees, seconds, mm/min, m/min and plain
 * ratios.
 */

export type {
  NewRuleOptions,
  PromptScript,
  RangeHigh,
  RangeLow,
  Rule,
  RuleColor,
  RuleComparison,
  RuleMetric,
  RuleOp,
  RuleProblem,
  RuleQuantity,
  RuleSubject,
  RuleTarget,
  RuleVocabulary,
  Units,
} from './types.js'

export {
  CRITICAL_COLOR_ID,
  DEFAULT_RULE_COLOR,
  NOT_MACHINED_COLOR,
  NOT_MACHINED_ID,
  RETIRED_COLOR_KEYS,
  RETIRED_COLORS,
  RULE_COLORS,
  WARNING_COLOR_ID,
  colorValue,
  compareColors,
  nearestColor,
  rankOf,
  readColor,
} from './palette.js'

export {
  FIELD_LENGTH_PLACES,
  LENGTH_PLACES,
  formatMeasured,
  fromField,
  quantityUnit,
  takesNumber,
  toField,
  toUnits,
  trim,
  type FieldOptions,
} from './units.js'

export {
  EQUAL_TOLERANCE,
  OPS,
  RANGE_HIGHS,
  RANGE_LOWS,
  baseOf,
  breaks,
  describeLimit,
  describeRule,
  highOf,
  lowOf,
  lowValueOf,
  makeRule,
  newRuleId,
  opSymbol,
  overshoot,
  ruleFields,
  ruleWords,
  upperOf,
  withMetric,
  withOp,
  withSubject,
  worseUpward,
  type RuleBase,
} from './rule.js'

export {
  MAX_RULES,
  RULE_ID_MAX,
  RULE_NOTE_MAX,
  COMPARISONS,
  isOneSided,
  parseRules,
  readRule,
  readRules,
  ruleColor,
  type RuleRead,
  type RulesRead,
} from './validate.js'

export {
  FILE_KIND,
  importError,
  importNote,
  parseRuleSetFile,
  serializeRuleSet,
  type RuleSetFile,
  type RuleSetMeta,
  type RuleSetRead,
} from './files.js'

export {
  LOW_TITLES,
  OP_TITLES,
  comparisonChoices,
  metricChoices,
  rangeEnd,
  rangeHighChoices,
  rangeLowChoices,
  subjectChoices,
  type Choice,
  type ChoiceGroup,
  type Choices,
  type OpLabel,
} from './options.js'

export {
  BUILT_IN_VOCABULARIES,
  OPERATION_RULES,
  TOOL_RULES,
  TOOL_SUBJECT_FAMILIES,
  toolIsSubject,
} from './vocabularies.js'

export {
  defineMetric,
  metricApplies,
  metricInfo,
  metricsForSubject,
  subjectInfo,
  subjectLabel,
  vocabularyOf,
} from './vocabulary.js'

export { llmRulePrompt } from './prompt.js'
