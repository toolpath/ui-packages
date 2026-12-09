/**
 * `@toolpath/dfm` — the feature vocabulary and the part checker, with no
 * React and no DOM: what a feature rule can say, and how a part's features
 * break it. The rule model, palette, wording and rule-set files are
 * `@toolpath/rules`', which these rules are written in. The root entry and
 * `/model` are this one barrel.
 *
 * A named list, not `export *`: everything here is public for good once it
 * ships, so a helper becomes public only when an app needs it. The rule list,
 * feature panel and reach chart in `@toolpath/ui` count as an app: the data
 * types, fold store and section drawing's geometry here are what those views
 * read, and a view in another renderer reads them the same way.
 */

export {
  brokenRules,
  featureColor,
  ruleListOrder,
  type BrokenRule,
  type ListedRule,
} from './broken-rules.js'
export { featureTypeLabel, hitFigure } from './dfm-explain.js'
export {
  comparisonRows,
  faceLetter,
  type ComparisonRow,
  type ComparisonRowKind,
} from './comparison-rows.js'
export {
  checkPart,
  featureIs,
  featureMeasure,
  withSurroundedFaces,
  type DfmCheck,
  type DfmHit,
  type DfmSources,
  type RuleResult,
} from './dfm-flags.js'
export {
  MILLING_RULES,
  PRESENCE_METRIC,
  QUICK_SUBJECTS,
  type DfmMetric,
  type DfmSubject,
  type FactsKind,
  type FeatureVocabulary,
  type RuleProcess,
} from './dfm-metrics.js'
export {
  featureMeasurements,
  isSurfaceType,
  maxBallDiameter,
  type Measurement,
  type SurfaceToolKind,
} from './feature-details.js'
export {
  PINCH_TOOL_MM,
  featureSheet,
  invalidFeatureTags,
  isNoReading,
  unplannableFeatureTags,
  type FeatureSheet,
  type FeatureSheets,
  type FeatureThreading,
  type FeatureUndercut,
} from './feature-sheet.js'
export type {
  CandidateRowData,
  ComparedFace,
  ComparedFaceList,
  DfmRules,
  FeatureIdentity,
  Hovered,
  InspectedFaceData,
} from './view-types.js'
export { storageFolds, type FoldOptions, type FoldStorage, type FoldStore } from './fold-store.js'
export { MAX_DATASHEET_FIELDS, datasheetFields, type FeatureRecord } from './feature-record.js'
export { dfmFeatures, type DfmFeature, type ReportFeature } from './geometry.js'
export { directionLabel } from './direction-label.js'
export { featureRows, sameDepth, type FeatureRow } from './hole-groups.js'
export { readPinch, type ClearanceFit, type FeaturePinch, type PinchDisc } from './pinch.js'
export { pinchLabel, pinchMark, type PinchMark } from './pinch-mark.js'
export { placePinchTool, type FaceTriangles, type PlacedTool, type Vec3 } from './tool-frame.js'
export {
  featureProfile,
  peakHeight,
  readReachCurve,
  runStart,
  trimmedCurve,
  type FeatureAcross,
  type FeatureProfile,
  type ReachCurve,
} from './reach.js'
export {
  offsetUnder,
  readingAt,
  readingLabelX,
  readingText,
  type ReachReading,
} from './reach-reading.js'
export { sectionGeometry, type SectionGeometry } from './section-geometry.js'
export {
  AXIS_LABEL_HALF_PX,
  DEPTH_WORD_PX,
  FLOOR_STRIP,
  READ_CHAR_PX,
  READ_INSET,
  SECTION_LABEL,
  SECTION_PAD,
  SECTION_TYPE,
  featureBreak,
  type Riser,
} from './section-layout.js'
export {
  checkTurnedPart,
  turnedStretches,
  type TurnedReportFeature,
  type TurnedStretch,
} from './turned-check.js'
export { TURNING_RULES, turnedTypeLabel, type TurnedFactsKind } from './turning-metrics.js'
export { lengthValue, unitLabel, type Units } from './units.js'
export {
  bodiesByRule,
  combineBodyChecks,
  featureColors,
  featureFlags,
  featuresByType,
  type BodyDfmCheck,
  type BodyDfmFeature,
  type BodyDfmViolation,
  type BodyDfmSummary,
  type FeatureFlag,
} from './body-checks.js'
