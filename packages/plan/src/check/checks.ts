import type { PlanDirection } from '../results/plan'
import {
  directionsOf as statedDirectionsOf,
  featureDirection,
  isTagFeature,
  sameDirection,
  tagsOf as tagsIn,
  type Constraints,
  type DraftSetup,
  type FrameRef,
} from '../draft/constraints'
import { draftRef, type DraftRef } from '../draft/refusals'
import { directionAnalysis, type DirectionAnalysis, type DirectionsKnown } from './directions'

/**
 * One thing worth saying about the plan before it is sent, as a `kind` and its facts: the app says
 * it in its own words. `blocking` stops the plan being sent. `setup` is the setup it is about.
 *
 * - `unknownFeature`: a feature stated in `setup` is not one of the part's.
 * - `notAnalyzed`: `setup` is held in, or states features from, a `direction` the part was not
 *   analyzed from (`undetected`), is being analyzed from (`analyzing`), or can still be analyzed
 *   from (`unanalyzed`).
 * - `otherWay`: `feature` is read from another direction than `setup` states it from.
 * - `kernelMoved`: Toolpath was updated since the features were assigned, so it may refuse them.
 */
export type PlanCheck =
  | { kind: 'unknownFeature'; severity: 'blocking'; setup: DraftRef; tag: string }
  | {
      kind: 'notAnalyzed'
      severity: 'blocking' | 'warning'
      setup: DraftRef
      direction: PlanDirection
      analysis: Exclude<DirectionAnalysis, 'analyzed'>
    }
  | {
      kind: 'otherWay'
      severity: 'blocking'
      setup: DraftRef
      feature: { tag: string; label: string }
    }
  | { kind: 'kernelMoved'; severity: 'warning' }

/** What the checks know of the part: its analysis, and the kernel Toolpath last planned with. */
export interface CheckContext {
  /**
   * The part's directions: analyzed, detected, and being analyzed. `analyzed` is null before its
   * model has been read.
   */
  directions: DirectionsKnown
  /**
   * A feature's type, label and the direction it is cut from, by tag — or null for a tag the part's
   * model does not have.
   */
  feature: (tag: string) => { type: string; label: string; direction?: PlanDirection } | null
  /** The kernel Toolpath's plan was made by, whose tags the assignments have to be. */
  kernelVersion: string | null
}

/** What the checks read of a draft: its setups, and the kernel whose tags its assignments name. */
export interface CheckedDraft extends Pick<Constraints, 'setups'> {
  /** The kernel whose tags the assignments name; null until something is assigned. */
  kernelVersion: string | null
}

/**
 * What would stop Toolpath taking the plan as the person has stated it, and what is worth knowing
 * before sending it: the rules its stated plan is held to (tp-kernel's `UserSetupPlan`), checked
 * here where they can be, so the answer comes before the round trip rather than after it.
 */
export const planChecks = (draft: CheckedDraft, context: CheckContext): Array<PlanCheck> => [
  ...draft.setups.flatMap((setup) => statedChecks(setup, context)),
  ...draft.setups.flatMap((setup) => otherWayChecks(setup, context)),
  ...kernelChecks(draft, context),
]

/** Each direction a setup is held in or states a feature from, its own first. */
const directionsOf = (setup: DraftSetup): Array<PlanDirection> => {
  const all = [setup.direction, ...setup.features.map((each) => featureDirection(setup, each))]
  return all.filter((each, at) => all.findIndex((other) => sameDirection(other, each)) === at)
}

/**
 * A setup's checks: each of its directions' analysis, then each assignment that is not one of the
 * part's features.
 */
const statedChecks = (setup: DraftSetup, context: CheckContext): Array<PlanCheck> => {
  const ref = draftRef(setup)
  return [
    ...directionsOf(setup).flatMap((direction) =>
      analysisChecks(ref, direction, directionAnalysis(direction, context.directions)),
    ),
    // One check for each assignment of a feature the part does not have.
    ...tagsIn(setup)
      .filter((tag) => isUnknownFeature(tag, context))
      .map((tag): PlanCheck => ({ kind: 'unknownFeature', severity: 'blocking', setup: ref, tag })),
  ]
}

/**
 * A plan may be sent while a direction is analyzed: only its features are late. The analysis is the
 * part's (`pending` is part-wide), so a direction whose request failed reads as analyzing until the
 * job ends; Toolpath refuses such a plan and the page explains it.
 */
const analysisChecks = (
  setup: DraftRef,
  direction: PlanDirection,
  analysis: DirectionAnalysis,
): Array<PlanCheck> => {
  if (analysis === 'analyzed') {
    return []
  }
  return [
    {
      kind: 'notAnalyzed',
      severity: analysis === 'analyzing' ? 'warning' : 'blocking',
      setup,
      direction,
      analysis,
    },
  ]
}

/**
 * What `planChecks` blocks on, as edits can take it back: the assigned features it names — one that
 * is not the part's (`unknownFeature`), or one cut from another way (`otherWay`) — the setups held
 * in a direction nothing can be planned from (`notAnalyzed`), and of the rest each such direction a
 * setup states features from (`tilts`). A new blocking kind fails to compile here until it says how.
 */
export const blockedByChecks = (
  draft: CheckedDraft,
  context: CheckContext,
): { tags: Array<string>; setups: Array<string>; tilts: Array<FrameRef> } => {
  const tags: Array<string> = []
  const setups: Array<string> = []
  const tilts: Array<FrameRef> = []
  const heldIn = new Map(draft.setups.map((setup) => [setup.id, setup.direction]))
  for (const check of planChecks(draft, context)) {
    if (check.severity !== 'blocking') {
      continue
    }
    switch (check.kind) {
      case 'unknownFeature':
        tags.push(check.tag)
        break
      case 'otherWay':
        tags.push(check.feature.tag)
        break
      case 'notAnalyzed':
        if (sameDirection(heldIn.get(check.setup.id) ?? check.direction, check.direction)) {
          setups.push(check.setup.id)
        } else {
          tilts.push({ setupId: check.setup.id, direction: check.direction })
        }
        break
      default: {
        const unhandled: never = check
        return unhandled
      }
    }
  }
  return { tags, setups, tilts }
}

/** Whether an assigned tag is not one of the part's features, once its model has been read. */
const isUnknownFeature = (tag: string, context: CheckContext): boolean => {
  const feature = context.feature(tag)
  return Boolean(context.directions.analyzed) && !feature
}

/**
 * A feature stated from another direction than it is read from — a 3 axis setup turned, or a
 * reading picked in another frame — is one Toolpath refuses: a feature is machined from its own
 * direction.
 */
const otherWayChecks = (setup: DraftSetup, context: CheckContext): Array<PlanCheck> =>
  setup.features.flatMap((each): Array<PlanCheck> => {
    const feature = isTagFeature(each) ? context.feature(each.tag) : null
    if (
      !isTagFeature(each) ||
      !feature?.direction ||
      sameDirection(feature.direction, featureDirection(setup, each))
    ) {
      return []
    }
    return [
      {
        kind: 'otherWay',
        severity: 'blocking',
        setup: draftRef(setup),
        feature: { tag: each.tag, label: feature.label },
      },
    ]
  })

/** Assigns named in a kernel other than the one Toolpath last planned with may be refused. */
const kernelChecks = (draft: CheckedDraft, context: CheckContext): Array<PlanCheck> => {
  const assigned = draft.setups.some((setup) => tagsIn(setup).length > 0)
  const kernelMoved =
    draft.kernelVersion && context.kernelVersion && draft.kernelVersion !== context.kernelVersion
  if (!assigned || !kernelMoved) {
    return []
  }
  return [{ kind: 'kernelMoved', severity: 'warning' }]
}

/** A tag as the kernel prints it (`FeatureTag(0af3…)`), padded or not, compared as a number. */
const sameTag = (a: string, b: string): boolean =>
  a.replace(/^0+/, '').toLowerCase() === b.replace(/^0+/, '').toLowerCase()

/**
 * One of Toolpath's refusal clauses with its setup and features named (`describeClause`), as a
 * kind for the app to word:
 *
 * - `clause`: the clause, named.
 * - `notOffered`: a feature the plan states that Toolpath did not offer — `text` is the clause up
 *   to that, naming the feature. Toolpath offers every feature a plan states that it measured: one
 *   it did not is a kind it cannot measure, or one whose measurement failed — not something a
 *   reshuffle of setups fixes.
 */
export type DescribedClause =
  | { kind: 'clause'; text: string }
  | { kind: 'notOffered'; text: string }

/** How Toolpath ends a clause about a stated feature it did not offer. */
const NOT_OFFERED = / is not among the features offered$/

/**
 * One of Toolpath's refusal clauses in the person's own terms: its setup by name, and its features
 * by their labels. Setups are counted from zero in what was sent: a `setupPlan` states a 3+2 setup
 * once for each direction (`statementOf`), each of them the draft's one setup; a `planSpec` states
 * each setup once.
 */
export const describeClause = (
  clause: string,
  draft: Pick<Constraints, 'setups'>,
  label: (tag: string) => string | null,
  tags: ReadonlyArray<string>,
  form: 'setupPlan' | 'planSpec' = 'setupPlan',
): DescribedClause => {
  const stated =
    form === 'planSpec'
      ? draft.setups
      : draft.setups.flatMap((setup) => statedDirectionsOf(setup).map(() => setup))
  const text = clause
    .replace(/\bsetup (\d+)(, orientation \d+)?/, (whole, index: string) => {
      const setup = stated[Number(index)]
      return setup ? setup.name : whole
    })
    .replace(/FeatureTag\(([0-9a-fA-F]+)\)/g, (whole, hex: string) => {
      const tag = tags.find((candidate) => sameTag(candidate, hex))
      return (tag && label(tag)) ?? whole
    })
  return NOT_OFFERED.test(text)
    ? { kind: 'notOffered', text: text.replace(NOT_OFFERED, '') }
    : { kind: 'clause', text }
}

/**
 * Where a check's Show goes: the Not machined list, a setup of the person's, or one of Toolpath's
 * setups in the Results view (`planned`) — the first the check finds a feature in — with the
 * features the check counts (`tags`), each once however many setups count it, for the page to
 * light together.
 */
export type ShowTarget =
  | { kind: 'notMachined' }
  | { kind: 'setup'; id: string }
  | { kind: 'planned'; idx: number; tags: Array<string> }

/**
 * One line of the confirm checklist, as a `kind` and its facts: the plan's own checks (as
 * {@link PlanCheck}), then these. `show` is where its Show goes.
 *
 * - `changed`: the constraints changed since these results.
 * - `notMachined`: `count` features nothing machines; `allMachined` says every face that needs
 *   machining is machined.
 * - `notFinished`: a pass roughs `count` features, but none finishes them.
 * - `cannotCut`: `count` features can't be cut as planned; `allCut` says every setup can cut what
 *   is in it.
 * - `emptySetups`: `count` of the person's setups have nothing machined in them.
 */
export type ConfirmCheck =
  | PlanCheck
  | { kind: 'changed'; severity: 'info' }
  | { kind: 'notMachined'; severity: 'warning'; count: number; show: ShowTarget }
  | { kind: 'allMachined'; severity: 'ok' }
  | { kind: 'notFinished'; severity: 'warning'; count: number; show: ShowTarget }
  | { kind: 'cannotCut'; severity: 'warning'; count: number; show: ShowTarget }
  | { kind: 'allCut'; severity: 'ok' }
  | { kind: 'emptySetups'; severity: 'warning'; count: number; show: ShowTarget }

/** What the confirm checklist looks at, beside the plan's own checks. */
export interface ConfirmContext {
  /**
   * The constraints as saved changed since Toolpath's results: the results are of an earlier
   * version.
   */
  changed: boolean
  /** How many features nothing in Toolpath's plan machines: null before known. */
  notMachined: number | null
  /**
   * Each of the person's setups and whether the plan machines something in it. Empty unless the
   * results are of the current constraints.
   */
  stated: ReadonlyArray<{ id: string; name: string; machined: boolean }>
  /** Each setup of Toolpath's plan, with what it was meant to machine and no pass in it cuts. */
  setups: ReadonlyArray<{
    /** Its place in the plan: where Show goes. */
    idx: number
    notMachined: Array<string>
    /** Of `notMachined`, what a pass roughs but none finishes. */
    notFinished: Array<string>
  }>
}

/**
 * Whether the constraints changed since Toolpath's results: only with results to have changed
 * from — a part never planned has none. The Results banner's rule and
 * the checklist's, one place.
 */
export const changedSinceResults = (changed: boolean, setups: number): boolean =>
  changed && setups > 0

/**
 * The checklist a move out of Plan shows: what stops the part moving on, what is worth a look
 * first — each with where to look — and what is fine. The plan's own checks come first.
 */
export const confirmChecks = (
  own: ReadonlyArray<PlanCheck>,
  context: ConfirmContext,
): Array<ConfirmCheck> => [
  ...own,
  ...changedChecks(context.changed),
  ...notMachinedChecks(context.notMachined),
  ...setupChecks(context.setups),
  ...emptySetupChecks(context.stated),
]

/** One of Toolpath's setups, as the confirm checklist reads it. */
type ResultSetup = ConfirmContext['setups'][number]

const changedChecks = (changed: boolean): Array<ConfirmCheck> =>
  changed ? [{ kind: 'changed', severity: 'info' }] : []

/** How many features nothing machines, where that is known. */
const notMachinedChecks = (notMachined: number | null): Array<ConfirmCheck> => {
  if (notMachined === null) {
    return []
  }
  if (notMachined > 0) {
    return [
      {
        kind: 'notMachined',
        severity: 'warning',
        count: notMachined,
        show: { kind: 'notMachined' },
      },
    ]
  }
  return [{ kind: 'allMachined', severity: 'ok' }]
}

/**
 * What a setup was meant to machine and no pass cuts, apart from what a pass roughs but none
 * finishes: the two are said apart (Plan mode UI MP-22). Each Show opens the first of Toolpath's
 * setups with such a feature, in the Results view.
 */
const setupChecks = (setups: ReadonlyArray<ResultSetup>): Array<ConfirmCheck> => {
  const count = countOf(setups, cutByNoneOf)
  const roughCount = countOf(setups, notFinishedOf)
  const checks: Array<ConfirmCheck> = []
  if (roughCount > 0) {
    checks.push(
      notFinishedCheck(roughCount, firstWith(setups, notFinishedOf), tagsOf(setups, notFinishedOf)),
    )
  }
  if (count > 0) {
    checks.push({
      kind: 'cannotCut',
      severity: 'warning',
      count,
      show: {
        kind: 'planned',
        idx: firstWith(setups, cutByNoneOf).idx,
        tags: tagsOf(setups, cutByNoneOf),
      },
    })
  } else if (roughCount === 0 && setups.length > 0) {
    // With no plan yet there is no setup to vouch for.
    checks.push({ kind: 'allCut', severity: 'ok' })
  }
  return checks
}

/** Of what a setup was meant to machine and no pass cuts, what a pass roughs but none finishes. */
const notFinishedOf = (setup: ResultSetup): Array<string> =>
  setup.notMachined.filter((tag) => setup.notFinished.includes(tag))

/** Of what a setup was meant to machine and no pass cuts, what no pass cuts at all. */
const cutByNoneOf = (setup: ResultSetup): Array<string> =>
  setup.notMachined.filter((tag) => !setup.notFinished.includes(tag))

/** How many features `left` finds, over every setup. */
const countOf = (
  setups: ReadonlyArray<ResultSetup>,
  left: (setup: ResultSetup) => Array<string>,
): number => setups.reduce((sum, setup) => sum + left(setup).length, 0)

/** The first setup `left` finds a feature in: only asked where one does. */
const firstWith = (
  setups: ReadonlyArray<ResultSetup>,
  left: (setup: ResultSetup) => Array<string>,
): ResultSetup => setups.find((setup) => left(setup).length > 0)!

/** Every feature `left` finds, over every setup, each once as first spelled. */
const tagsOf = (
  setups: ReadonlyArray<ResultSetup>,
  left: (setup: ResultSetup) => Array<string>,
): Array<string> => {
  const byKey = new Map<string, string>()
  for (const tag of setups.flatMap(left)) {
    if (!byKey.has(tag.toLowerCase())) {
      byKey.set(tag.toLowerCase(), tag)
    }
  }
  return [...byKey.values()]
}

/** Features a pass roughs but none finishes, with Show on the first setup holding one. */
const notFinishedCheck = (
  count: number,
  first: ResultSetup,
  tags: Array<string>,
): ConfirmCheck => ({
  kind: 'notFinished',
  severity: 'warning',
  count,
  show: { kind: 'planned', idx: first.idx, tags },
})

/**
 * A setup with nothing stated is a normal constraint that Toolpath fills: empty is what its plan
 * leaves empty, a setup it left out or planned with no feature in.
 */
const emptySetupChecks = (stated: ConfirmContext['stated']): Array<ConfirmCheck> => {
  const empty = stated.filter((setup) => !setup.machined)
  if (!empty[0]) {
    return []
  }
  return [
    {
      kind: 'emptySetups',
      severity: 'warning',
      count: empty.length,
      show: { kind: 'setup', id: empty[0].id },
    },
  ]
}

/** Every line passed: the move goes straight on without asking. */
export const allClear = (checks: ReadonlyArray<ConfirmCheck>): boolean =>
  checks.every((check) => check.severity === 'ok')
