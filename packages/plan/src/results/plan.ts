import type { ViseGrip, Workholding } from '../draft/constraints'

/*
  Toolpath's plan for a part, as a Plan page reads it: an app parses the Engine's answer at its
  boundary, and the page shows it. Only what the page uses is kept.
*/

/** A feature type as a person says it: `open_pocket` → `Open pocket`. */
export const featureTypeLabel = (type: string): string => {
  const words = type.replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * A feature not among those the part's analysis reads, named from one it does: `Pocket (custom)`.
 * Trimmed features are named so (`trimmedFeatureLabel`), and an app can name its own the same way.
 */
export const customLabel = (base: string): string => `${base} (custom)`

/** A direction token, exactly as Toolpath served it: the kernel compares directions bit-exactly. */
export interface PlanDirection {
  x: number
  y: number
  z: number
}

/** One pass of a setup: its tool, and the features (tags, hex) it cuts. */
export interface EnginePlanAction {
  idx: number
  toolName: string
  featureTags: Array<string>
  /**
   * The direction its tool points from: its setup's, or in a 3+2 setup one of its tilts. Served on
   * every action from Engine API 1.53 (its setup's on a plan made before); absent on a plan read
   * before then, whose setups' results are not grouped by direction (`resultsView`).
   */
  direction?: PlanDirection | null
}

export interface EnginePlanSetup {
  idx: number
  /** The setup's first direction — a 3+2 setup has more, in {@link EnginePlan.setupPlan}. */
  direction: PlanDirection | null
  /** Features this setup was meant to machine that no pass in it does. */
  unmachined: Array<string>
  actions: Array<EnginePlanAction>
  /**
   * The setup of the plan spec sent it was planned from, by its place (`statedSetup`, API 1.53.0):
   * the draft's setup of that place. Absent for a setup Toolpath added, and on a plan made before.
   */
  statedSetup?: number
  /** How it holds the part, where the Engine says (every setup, from API 1.53.0). */
  workholding?: Workholding
  /** How far apart its vise gripped the part, where the Engine says (experimental). */
  viseGrip?: ViseGrip
  /**
   * The name of the machine it was planned on, null for none, where the Engine says (every setup,
   * from API 1.53.0).
   */
  machineName?: string | null
  /**
   * The pinch points of its `unmachined` features, as this setup measured them. Absent or empty on
   * plans made before Toolpath said (Engine API 1.53.0).
   */
  pinchPoints?: Array<PlanPinchPoint>
}

/** Where a feature a setup leaves unmachined is at its tightest, as that setup measured it. */
export interface PlanPinchPoint {
  /** One of the setup's `unmachined` tags. */
  featureTag: string
  /** In part coordinates, mm. */
  point: { x: number; y: number; z: number }
  /** The clearance there, mm: 0 where no cutter fits at all. */
  diameter: number
}

/** What a setup was meant to machine and no pass in it does — Engine's `unmachined` — by tag. */
export const notMachinedOf = (setup: Pick<EnginePlanSetup, 'unmachined'>): Array<string> =>
  setup.unmachined

/** One direction of a setup, and the features planned from it. */
export interface StatedOrientation {
  direction: PlanDirection
  features: Array<string>
}

/**
 * A plan's statement of itself — every setup in order, each with all of its directions and the
 * features planned from each. What Toolpath takes back to plan from a statement.
 */
export interface SetupPlan {
  setups: Array<{ orientations: Array<StatedOrientation> }>
}

/** What the plan leaves uncut: `Unseen`, `OutOfPlay` or `Incomplete`, with its area (mm²). */
export interface PlanIssue {
  kind: string
  area: number
  regionCount: number
  /**
   * For an `OutOfPlay` shortfall, the features holding its regions that no setup was given, and
   * why. Absent on other kinds and on plans made before Toolpath said.
   */
  features?: Array<PlanIssueFeature>
  /** How many of its regions no feature in `features` holds. Absent where `features` is. */
  unattributedRegionCount?: number
}

/** A feature holding regions of a plan issue, and why no setup machines it. Codes may grow. */
export interface PlanIssueFeature {
  /** The kernel's feature tag: a report feature's, or one of the plan's trimmed features'. */
  featureTag: string
  /** Why no setup machines it: `ToolsRefused`, `Revoked`, `RefusesEveryTool`, `MeasurementFailed`, `FallbackNotNeeded`, `Unmeasured`. */
  cause: string
  /** The passes no tool of the plan meets: `Rough`, `Finish`, `Thread`. */
  owed: Array<string>
  /** For `ToolsRefused`, the kernel's rejection codes: why no tool was made for those passes. */
  rejections: Array<string>
}

/**
 * What is left of a part's feature once a statement keeps some of its regions away: done
 * regions (from API 1.30.0) or, from the Engine release that plans with tp-kernel 0.29, an assigned
 * feature sharing faces with it, maybe from another direction. A plan's tags can name it, and a
 * draft can assign it; the part's report does not list it.
 */
export interface TrimmedFeature {
  featureTag: string
  /** As on a part feature, in snake case: `open_pocket`. */
  featureType: string
  machiningDirection: PlanDirection
  regionIdxs: Array<number>
  /** The report feature it was trimmed from, or null where Toolpath does not say. */
  fromFeatureTag: string | null
}

/**
 * A trimmed feature as a person says it: its origin's label (`labelOf`), else its type's, as a
 * `customLabel` — `Pocket (custom)`.
 */
export const trimmedFeatureLabel = (
  feature: Pick<TrimmedFeature, 'featureType' | 'fromFeatureTag'>,
  labelOf: (tag: string) => string,
): string => {
  const origin = feature.fromFeatureTag
  return customLabel(origin ? labelOf(origin) : featureTypeLabel(feature.featureType))
}

export interface EnginePlan {
  planId: string
  /**
   * The job that made this run of the plan. Every run is a new plan now, but plans recalculated in
   * place before that share a plan id, so a run is told by plan and job together (`runKey`). Null
   * from a plan copy stored before it was read.
   */
  jobId: string | null
  /**
   * How far the plan has got: `planned`, its setups built but not timed yet, or `toolpathed`, with
   * its toolpaths and times. Null from a copy stored before Toolpath said.
   */
  level: 'planned' | 'toolpathed' | null
  kernelVersion: string | null
  issues: Array<PlanIssue>
  setups: Array<EnginePlanSetup>
  /** Null from an Engine that does not serve it (before API 1.19), or for a plan with no setup. */
  setupPlan: SetupPlan | null
  /**
   * The features the plan's tags can name that the part's report does not list (`TrimmedFeature`).
   * Null or absent from an Engine that does not serve it (before API 1.30.0): none.
   */
  trimmedFeatures?: ReadonlyArray<TrimmedFeature> | null
}

/** What reads a plan's trimmed features takes: the plan, or as little of it, or none. */
export type WithTrimmedFeatures = Pick<EnginePlan, 'trimmedFeatures'> | null

/** A plan's trimmed features: none with no plan, or from an Engine that does not serve them. */
export const trimmedFeaturesOf = (plan: WithTrimmedFeatures): ReadonlyArray<TrimmedFeature> =>
  plan?.trimmedFeatures ?? []

/**
 * Which run of a plan this is: its id and the job that made it. What the Plan page stamps a taken-out
 * list or an added group with, so both are let go once Toolpath has planned again. A plan read
 * without a job falls back to its id.
 */
export const planRunOf = (plan: Pick<EnginePlan, 'planId' | 'jobId'>): string =>
  plan.jobId ? `${plan.planId}/${plan.jobId}` : plan.planId
