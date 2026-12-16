/**
 * `@toolpath/plan` — plan mode for Toolpath, with no React, no DOM and no database. A plan goes
 * from a draft, through its checks, to Toolpath's results, and each step is a group:
 *
 * - `draft/`: the constraints a person asks for — setups, each on its machine with its tool crib,
 *   the features stated in each from the directions it reaches, and the faces done
 *   (`constraints`); setups one after another with one machine, crib and workholding, the
 *   machine's tilt sent with both or neither (`sendsTilt`), are a group (`setupGroupsOf`), which
 *   Toolpath plans together. A 3+2 setup stores its frames' directions; `framesOf` reads them with
 *   their features.
 *   Every edit is a function from one draft to the next, or a refusal with its reason; `actions`
 *   lists them all as one closed list, and `session` holds a page's edits until Apply: Undo, Redo,
 *   Discard and the history. `custom` turns the constraints into the Engine's plan spec
 *   (`planSpecOf`), and `legacy` reads a draft stored in the earlier shape, a tree of
 *   folders (`upgradeDraft`).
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
  addedSetup,
  type AddSetupOptions,
  addFeatures,
  assignedIn,
  assignedSetupByTag,
  type Assigned,
  type AssignedFeature,
  assignFrom,
  type AssignFromOptions,
  assignInto,
  assignmentsWhere,
  type Constraints,
  copyDirection,
  DEFAULT_VISE_GRIP_MM,
  type CribLibrary,
  type CustomFeature,
  directionTwice,
  doneAs,
  doneAsSaved,
  type DraftDefaults,
  type DraftFeature,
  type DraftFrame,
  type DraftInvalid,
  type DraftPlan,
  type DraftSetup,
  directionsOf,
  type Edited,
  featureDirection,
  featureIn,
  featureIndex,
  type FeaturePlace,
  type FeatureRef,
  frameIdOf,
  type FrameRef,
  frameDirectionsOf,
  framesOf,
  gripHeld,
  type Hold,
  holdsFor,
  idsOf,
  isDirection,
  isTagFeature,
  isViseGrip,
  isWorkholding,
  type Located,
  MACHINE_PROCESSES,
  type MachineProcess,
  matchDirection,
  MAX_CRIB_LIBRARIES,
  MAX_FEATURES,
  MAX_FUSION_LIBRARIES,
  MAX_NAME,
  MAX_SETUP_GROUPS,
  MAX_SETUPS,
  type MaxTiltOf,
  move,
  moveFeatures,
  moveWithin,
  newDirectionTwice,
  newlyOutOfReach,
  nextName,
  outOfReach,
  type OwnFeature,
  parseDirections,
  parseDraftPlan,
  type PlanMadeFrom,
  type PlannedRef,
  plannedSetups,
  planFromResults,
  type PlannedSetup,
  type PlanRules,
  type ProcessesOf,
  removeFromPlan,
  rename,
  restoreFeature,
  roomForSetup,
  sameDirection,
  setDirection,
  setMachine,
  setProcess,
  setToolCrib,
  SETUP_PROCESSES,
  sendsTilt,
  setupGroupsOf,
  type SetupProcess,
  setupReaches,
  type SetupSettings,
  setupsFromPlan,
  setViseGrip,
  setWorkholding,
  type TagFeature,
  tagsOf,
  tiltOf,
  unassignFeature,
  reframed,
  withFrames,
  type Unreached,
  type ViseGrip,
  withDone,
  withoutDone,
  type Workholding,
  WORKHOLDINGS,
} from './draft/constraints'
export { type OldPartOptions, upgradeDraft } from './draft/legacy'
export {
  customBySetup,
  customFeaturesOf,
  customKey,
  type DraftPlanSpec,
  planSpecOf,
  type PlanSpecStatement,
  type SpecDraft,
  type SpecFeature,
  type SpecFeatureStatement,
  type SpecSource,
  staleCustomOf,
} from './draft/custom'
export { piecesOf } from './draft/pieces'
export { type DraftRef, type Refusal, type Refused } from './draft/refusals'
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
  refusedSpecOf,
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
  type ResultsTreeView,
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
