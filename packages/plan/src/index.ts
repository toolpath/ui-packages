/**
 * `@toolpath/plan` — plan mode for Toolpath, with no React, no DOM and no database. A plan goes
 * from a draft, through its checks, to Toolpath's results, and each step is a group:
 *
 * - `draft/`: the constraints a person asks for — setups and the groups inside them, the features
 *   assigned to each, and the faces done (`constraints`). Every edit is a function from one draft
 *   to the next, or a refusal with its reason; `actions` lists them all as one closed list, and
 *   `session` holds a page's edits until Apply: Undo, Redo, Discard and the history. `statement`
 *   turns the constraints into Toolpath's `setupPlan`.
 * - `check/`: what would stop Toolpath taking the constraints, what is worth knowing before the part
 *   moves on, and where Toolpath's analysis of each direction stands.
 * - `results/`: what Toolpath planned from them (`plan`) — setups, each with its direction and its
 *   actions, and what it could not reach — in the kernel's shape (`plan-view`), as a tree
 *   (`view`), and why a feature is left (`leftovers`).
 * - `faces/`: what a draft and a plan leave of each face: assigned, at shape in stock, done, open,
 *   machined or not machined.
 * - `holes/`: holes as a person treats them — identical holes as one group (`holes`), and the
 *   threads a hole can be given (`catalog`).
 * - `details/`: the plan's details in one call (`planDetails`): its constraints, Toolpath's plan, its
 *   lookups, how each face shows and where a feature is (`state`). The functions it is built from
 *   are `@toolpath/plan/parts`.
 * An app keeps its own fields beside the constraints: `applyDraftAction` takes any draft that holds
 * them, and hands its other fields back unchanged.
 */
export {
  areaOf,
  type Coverage,
  COVERAGE_KINDS,
  type CoverageFeature,
  type CoverageKind,
  type Face,
  type FaceGroup,
  facesByRegion,
  isFallback,
  type PlanFeature,
  planFeaturesOf,
  tagKey,
  unlistedTrimmedFeatures,
} from './faces/coverage'
export * from './check/directions'
export * from './draft/actions'
export * from './results/plan'
export * from './draft/sort'
export { type DoneAs, markDoneEdit, takeBackDone, unmarkDoneEdit } from './draft/done'
export * from './results/leftovers'
export * from './draft/assign'
export {
  type ConfirmCheck,
  type DescribedClause,
  describeClause,
  type PlanCheck,
  type ShowTarget,
} from './check/checks'
export {
  addGroup,
  type AddGroupOptions,
  addSetup,
  type Constraints,
  copyDirection,
  parseDirections,
  type DraftGroup,
  type DraftSetup,
  additionalDirectionsSent,
  type DraftInvalid,
  type Edited,
  groupsFromPlan,
  type Frame,
  frameFacing,
  heightOf,
  type Hold,
  holdsFor,
  doneAs,
  doneAsSaved,
  indexedFor,
  isDirection,
  isIndexed,
  type Landing,
  liftLoneGroup,
  MAX_DEPTH,
  MAX_NAME,
  MAX_SETUPS,
  moveFeature,
  type MoveFeatureOptions,
  moveGroup,
  type MoveGroupOptions,
  moveSetup,
  moveWithin,
  type NameGroup,
  nextGroupName,
  parseDraftSetups,
  assignFrom,
  type AssignFromOptions,
  assignedGroupByTag,
  assignInto,
  type AssignIntoOptions,
  type Assigned,
  type AssignedFeature,
  assignmentsWhere,
  type PlacedGroup,
  placedGroups,
  planFromResults,
  type PlannedSetup,
  type PlanRules,
  removeGroup,
  removeGroups,
  renameGroup,
  restoreFeature,
  matchDirection,
  sameDirection,
  setSetupProcess,
  setOrientation,
  type SetupProcess,
  unassignFeature,
  withGroups,
  withDone,
  withoutDone,
  type CustomFeature,
} from './draft/constraints'
export {
  customByFrame,
  customFeaturesOf,
  customKey,
  type DraftPlanSpec,
  type FeatureRef,
  type PlanSpecStatement,
  planSpecOf,
  type SpecFeature,
  type SpecSource,
  staleCustomOf,
} from './draft/custom'
export { piecesOf } from './draft/pieces'
export { type GroupRef, type Refusal, type Refused } from './draft/refusals'
export { type Statement, statementOf } from './draft/statement'
export * from './details/details'
export * from './draft/session'
export {
  type FaceDirection,
  featureSections,
  type FeatureSectionView,
  featureTypeLabel,
  featureTypePlural,
  isHoleType,
  type PlanHighlight,
  type RefusalClause,
  refusalClauses,
  rowsOf,
  type SharedFace,
  type ShownFace,
} from './details/view'
export * from './details/state'
export {
  type FeatureBore,
  featureRow,
  type PlanFeatureRow,
  type PlannedSetupView,
  type PlanOrientationView,
  type PlanPart,
  type PlanSetupView,
  planView,
  trimmedByTag,
  type TrimmedByTag,
  trimmedOrigin,
} from './results/plan-view'
export {
  type ResultsFeatureRow,
  type ResultsGroupView,
  type ResultsSetupView,
  type UnmachinedMark,
} from './results/view'
export * from './draft/compare'
export {
  catalogThread,
  catalogThreadOf,
  THREAD_CATALOG,
  type CatalogThread,
  type ThreadDimensions,
  type ThreadFamily,
} from './holes/catalog'
export {
  holeGroupsOf,
  holeKey,
  holeKindOf,
  holeRows,
  holesAmong,
  isReadHole,
  sameHoleShape,
  regionsKey,
  type HoleGroup,
  type HoleKind,
  type HoleRow,
  type HoleShape,
  type HoleThreadSize,
  type PlacedHole,
} from './holes/holes'
export {
  closestThreads,
  defaultPercentage,
  parseThreads,
  regionThreadingOf,
  setThreadsEdit,
  staleThreadsOf,
  statedThreadOf,
  tapDrill,
  statedThreadLookup,
  holeFitOf,
  sharpCrestOf,
  threadRefusalOf,
  tooNarrowFor,
  tooWideFor,
  type HoleFit,
  type HoleThread,
  type RegionThreadingStatement,
  type StatedThread,
  type ThreadProcess,
} from './holes/threads'
