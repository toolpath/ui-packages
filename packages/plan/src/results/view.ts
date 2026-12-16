import type { EnginePlan, EnginePlanSetup, PlanDirection } from './plan'
import {
  frameIdOf,
  framesOf,
  plannedSetups,
  sameDirection,
  type Constraints,
  type DraftSetup,
} from '../draft/constraints'
import { draftRef, type DraftRef } from '../draft/refusals'
import { planFeaturesOf, tagKey, type CoverageFeature } from '../faces/coverage'
import {
  planView,
  type PlanFeatureRow,
  type PlanPart,
  type PlannedSetupView,
  type PlanSetupView,
} from './plan-view'

/*
  Toolpath's plan as the Results view lays it out: its setups in machining order, each named by the
  setup of the constraints it was planned from — the stated setup Toolpath says it came from
  (`plannedSetups`) — with its rows, each with the tool that cuts it. No times: the plan says what
  is cut, and how long it takes is another answer.

  A 3+2 setup's rows are grouped into frames by each feature's own direction in the plan: the
  `machiningDirection` of the feature its tag names (`planFeaturesOf`: the report's, else one the
  plan trimmed or added from a tilt), never an action's. A row whose feature has none is in the
  setup's own direction; with none for any row, the setup is one frame. The frames are the setup's
  frames in Plan Part (`framesOf`), with their ids and names, then any other direction, numbered
  after them. A setup of the plan planned from it is machined from the same ways (`waysOf`), so
  what paints its faces reads them as the tree does.
*/

/** A row's red mark: nothing cuts it, or a pass roughs it but none finishes it (MP-22). */
export type UnmachinedMark = false | 'notMachined' | 'notFinished'

/** One feature a setup takes: what cuts it, and whether it is left short. */
export interface ResultsFeatureRow extends PlanFeatureRow {
  /** The tools whose passes cut it, each once; null where none does. */
  tool: string | null
  mark: UnmachinedMark
  /**
   * The direction its feature is read from in the plan (`machiningDirection`, by `planFeaturesOf`):
   * its frame in a 3+2 setup. Absent where no feature it names says.
   */
  direction?: PlanDirection
}

/** A setup of Toolpath's plan, as the Results tree lists it. */
export interface ResultsSetupView
  extends PlannedSetupView, Pick<EnginePlanSetup, 'statedSetup' | 'workholding' | 'machineName'> {
  /** Its place in the plan: `plan.setups[idx]`. */
  idx: number
  /** Each feature it takes once, in the order its orientations list them. */
  rows: Array<ResultsFeatureRow>
  /** Its passes, as the plan has them. */
  actions: EnginePlanSetup['actions']
  /** The setup of the constraints it was planned from, or null for one Toolpath added. */
  fromSetup: string | null
}

/**
 * A setup of the constraints the plan is of, as the Results tree lists it — with its name, what
 * Toolpath machines in it and, for a 3+2 setup whose rows' directions are known, its frames — or a
 * setup Toolpath added, after them.
 */
export interface ResultsTreeView extends PlanSetupView {
  /** The first of Toolpath's setups it is machined in, `plan.setups[idx]`; null for none. */
  idx: number | null
  /** What Toolpath's setups planned from it machine: in a frame, from its direction. */
  rows: Array<ResultsFeatureRow>
  frames: Array<ResultsTreeView>
  /**
   * A setup Toolpath added after the constraints' own. Absent for the constraints' own, and for
   * every setup where none is stated.
   */
  added?: true
}

export interface ResultsView {
  setups: Array<ResultsSetupView>
  /** The setups as the constraints hold them, then each Toolpath added; with none stated, its setups. */
  tree: Array<ResultsTreeView>
  /** Setups of the constraints no setup was planned from: nothing to machine from there. */
  leftOut: Array<DraftRef>
  /**
   * The setups as their faces are shown (`shownFaces`): one planned from a 3+2 setup in frames, as
   * Plan Part shows a 3+2 setup, each frame with the id of its tree's frame; every other as it is.
   */
  faceSetups: Array<PlanSetupView>
}

const EMPTY: ResultsView = { setups: [], tree: [], leftOut: [], faceSetups: [] }

/**
 * Toolpath's plan laid out for the Results view. A setup takes the name of the setup of the
 * constraints it was planned from (`plannedSetups`), else `Setup N`; the constraints' setups no
 * setup is planned from are `leftOut`. The setups are the constraints the plan is of, as saved:
 * with none (edits not saved, or the plan of an earlier version) nothing is named and nothing is
 * left out.
 */
export const resultsView = ({
  plan,
  constraints,
  part,
  reportFeatures = [],
}: {
  plan: EnginePlan | null
  /** The saved constraints the plan is of; null where it is not of the constraints as saved. */
  constraints: Pick<Constraints, 'setups'> | null
  part: PlanPart
  /**
   * The part's features as analyzed, each with its direction: with the plan's trimmed features,
   * what a 3+2 setup's rows are framed by. None before the analysis is read.
   */
  reportFeatures?: ReadonlyArray<CoverageFeature & { machiningDirection?: PlanDirection }>
}): ResultsView => {
  if (!plan) {
    return EMPTY
  }
  const stated = constraints?.setups ?? []
  const views = planView(plan, part)
  const refs = views.map((view, idx) => ({
    directions: view.orientations.map((orientation) => orientation.direction),
    statedSetup: plan.setups[idx]?.statedSetup,
    workholding: plan.setups[idx]?.workholding,
  }))
  const matched = plannedSetups(stated, refs)
  const directions: Directions = new Map(
    planFeaturesOf(reportFeatures, plan).flatMap(({ tag, machiningDirection }) =>
      machiningDirection ? [[tagKey(tag), machiningDirection] as const] : [],
    ),
  )
  const setups = views.map((view, idx) =>
    resultsSetup(view, idx, plan.setups[idx]!, matched[idx] ?? null, directions, part),
  )
  const of = (setup: DraftSetup) => setups.filter((each) => each.fromSetup === setup.id)
  return {
    setups,
    tree: [
      ...stated.map((setup) => statedView(setup, of(setup), part)),
      ...setups
        .filter((setup) => setup.fromSetup === null)
        .map((setup) => ({
          ...setup,
          name: views[setup.idx]!.name,
          frames: [],
          ...(stated.length > 0 ? { added: true as const } : {}),
        })),
    ],
    leftOut: stated.filter((setup) => of(setup).length === 0).map(draftRef),
    faceSetups: setups.map((setup, idx) => faceSetup(setup, matched[idx] ?? null)),
  }
}

/**
 * A setup of the plan as its faces are shown. Planned from a 3+2 setup, its orientations are its
 * frames, each with the id of the tree's frame from that way (`frameIdOf`): open, every frame is
 * selected; a frame open, only that one, as in Plan Part (`shownFaces`). Every other, as it is.
 */
const faceSetup = (setup: ResultsSetupView, from: DraftSetup | null): PlanSetupView =>
  from?.process === '3+2'
    ? {
        ...setup,
        orientations: [],
        frames: setup.orientations.map((orientation) => ({
          id: frameIdOf(from.id, orientation.direction),
          name: setup.name,
          process: setup.process,
          orientations: [orientation],
          depth: 1,
          setupId: setup.setupId,
          parentId: setup.id,
          isFrame: true,
          frames: [],
        })),
      }
    : setup

/** Each feature's direction in the plan, by lower-case tag. */
type Directions = ReadonlyMap<string, PlanDirection>

/**
 * One setup of the plan, named by the setup it was planned from, with its rows and what it was
 * planned with: its stated setup, workholding and machine, where the plan says. Planned from a 3+2
 * setup, it is machined from each way its tree's frames are (`waysOf`), each taking the features
 * it lists that are cut from there, whatever orientations the plan gives it.
 */
const resultsSetup = (
  view: PlannedSetupView,
  idx: number,
  setup: EnginePlanSetup,
  from: DraftSetup | null,
  directions: Directions,
  part: PlanPart,
): ResultsSetupView => {
  const rows = setupRows(view, setup, directions)
  return {
    ...view,
    ...(from ? framedOrientations(view, from, rows, part) : {}),
    idx,
    name: from?.name ?? view.name,
    rows,
    actions: setup.actions,
    fromSetup: from?.id ?? null,
    ...(setup.statedSetup === undefined ? {} : { statedSetup: setup.statedSetup }),
    ...(setup.workholding === undefined ? {} : { workholding: setup.workholding }),
    ...(setup.machineName === undefined ? {} : { machineName: setup.machineName }),
  }
}

/**
 * A planned setup's orientations as the frames of the 3+2 setup it was planned from: one per way
 * with a feature it lists (`waysOf`), with those features. None for a 3 axis setup, or where no
 * row's direction is known.
 */
const framedOrientations = (
  view: PlannedSetupView,
  from: DraftSetup,
  rows: ReadonlyArray<ResultsFeatureRow>,
  part: PlanPart,
): Pick<PlannedSetupView, 'process' | 'orientations'> | null => {
  const listed = new Map(listedOnce(view).map((feature) => [tagKey(feature.tag), feature]))
  const orientations = (waysOf(from, rows) ?? [])
    .map(({ direction, rows: cut }) => ({
      direction,
      features: cut.flatMap((row) => listed.get(tagKey(row.tag)) ?? []),
    }))
    .filter((way) => way.features.length > 0)
    .map(({ direction, features }, at) => ({
      id: `${view.id}-${at}`,
      direction,
      directionIndex: part.directionIndex(direction),
      features,
    }))
  return orientations.length > 0
    ? { process: orientations.length > 1 ? '3+2' : '3axis', orientations }
    : null
}

/**
 * The ways a 3+2 setup's rows are cut from, each with its rows: by each row's direction in the
 * plan, else the setup's own. Plan Part's frames come first (`framesOf`), each in its place and
 * kept with no row, then the plan's other directions. Null for a 3 axis setup, or where no row's
 * direction is known: it is then one way, its own.
 */
const waysOf = (
  setup: DraftSetup,
  rows: ReadonlyArray<ResultsFeatureRow>,
): Array<{ direction: PlanDirection; rows: Array<ResultsFeatureRow> }> | null => {
  if (setup.process === '3axis' || !rows.some((row) => row.direction)) {
    return null
  }
  const wayOf = (row: ResultsFeatureRow) => row.direction ?? setup.direction
  return [...framesOf(setup).map((frame) => frame.direction), ...rows.map(wayOf)]
    .filter((each, at, all) => all.findIndex((other) => sameDirection(other, each)) === at)
    .map((direction) => ({
      direction,
      rows: rows.filter((row) => sameDirection(wayOf(row), direction)),
    }))
}

/**
 * A setup of the constraints with what Toolpath's setups planned from it machine, each feature
 * once: a 3+2 setup's in frames by each feature's direction in the plan (its row's), where any
 * is known; else as the setup's one orientation. Its frames are its Plan Part frames (`framesOf`)
 * that have a row, then each other direction, numbered after them.
 */
const statedView = (
  setup: DraftSetup,
  machinedIn: ReadonlyArray<ResultsSetupView>,
  part: PlanPart,
): ResultsTreeView => {
  const rows = unionOfRows(machinedIn.flatMap((each) => each.rows))
  const orientation = (
    id: string,
    direction: PlanDirection,
    features: Array<ResultsFeatureRow>,
  ) => ({
    id: `${id}-0`,
    direction,
    directionIndex: part.directionIndex(direction),
    features,
  })
  const base = {
    id: setup.id,
    name: setup.name,
    process: setup.process,
    depth: 0,
    setupId: setup.id,
    parentId: null,
    isFrame: false,
    idx: machinedIn[0]?.idx ?? null,
  }
  const ways = waysOf(setup, rows)
  if (!ways) {
    return {
      ...base,
      orientations: [orientation(setup.id, setup.direction, rows)],
      rows,
      frames: [],
    }
  }
  // Each keeps its name by its place among the ways, Plan Part's frames first.
  const frames = ways
    .map((way, at) => ({ ...way, name: `Frame ${at + 1}` }))
    .filter((way) => way.rows.length > 0)
    .map(({ direction, name, rows: cut }): ResultsTreeView => {
      const id = frameIdOf(setup.id, direction)
      return {
        ...base,
        id,
        name,
        orientations: [orientation(id, direction, cut)],
        depth: 1,
        parentId: setup.id,
        isFrame: true,
        rows: cut,
        frames: [],
      }
    })
  return { ...base, orientations: [], rows, frames }
}

/** How short a row is left: cut, not finished, not machined. */
const MARK_RANK: Record<string, number> = { false: 0, notFinished: 1, notMachined: 2 }

/**
 * Rows of the setups planned from one setup, each feature once, where it is first listed: the row
 * cutting it most where they differ — a setup the planner split leaves a feature it cut in one part
 * not machined in another, and it is cut.
 */
const unionOfRows = (rows: ReadonlyArray<ResultsFeatureRow>): Array<ResultsFeatureRow> => {
  const byTag = new Map<string, ResultsFeatureRow>()
  for (const row of rows) {
    const key = tagKey(row.tag)
    const had = byTag.get(key)
    if (!had || MARK_RANK[String(row.mark)]! < MARK_RANK[String(had.mark)]!) {
      byTag.set(key, row)
    }
  }
  return [...byTag.values()]
}

/** A setup's rows: each feature it lists once, then what it was meant to machine and lists not. */
const setupRows = (
  view: PlannedSetupView,
  setup: EnginePlanSetup,
  directions: Directions,
): Array<ResultsFeatureRow> => {
  const listed = listedOnce(view)
  const listedKeys = new Set(listed.map((feature) => feature.tag.toLowerCase()))
  // What the setup was meant to machine and no pass cuts, where it is not a row already.
  const unlisted = view.notMachined.filter((each) => !listedKeys.has(each.tag.toLowerCase()))
  const notFinished = new Set(view.notFinished.map((tag) => tag.toLowerCase()))
  const notMachined = new Set(view.notMachined.map((row) => row.tag.toLowerCase()))
  return [...listed, ...unlisted].map((feature) => {
    const key = feature.tag.toLowerCase()
    const direction = directions.get(key)
    return {
      ...feature,
      tool: toolsCutting(setup, key),
      mark: markOf(key, notFinished, notMachined),
      ...(direction ? { direction } : {}),
    }
  })
}

/** Each feature the setup's orientations list, once: a tag two orientations list is the first's row. */
const listedOnce = (view: PlannedSetupView): Array<PlanFeatureRow> => {
  const keys = new Set<string>()
  return view.orientations
    .flatMap((orientation) => orientation.features)
    .filter((feature) => {
      const key = feature.tag.toLowerCase()
      if (keys.has(key)) {
        return false
      }
      keys.add(key)
      return true
    })
}

/** The tools whose passes cut a feature, by lowercase tag, each once; null where none does. */
const toolsCutting = (setup: EnginePlanSetup, key: string): string | null => {
  const cuts = (action: { featureTags?: ReadonlyArray<string> | null }) =>
    (action.featureTags ?? []).some((tag) => tag.toLowerCase() === key)
  const tools = [...new Set(setup.actions.filter(cuts).map((action) => action.toolName))]
  return tools.length > 0 ? tools.join(', ') : null
}

/** A row's red mark, by lowercase tag: not finished before not machined. */
const markOf = (
  key: string,
  notFinished: ReadonlySet<string>,
  notMachined: ReadonlySet<string>,
): UnmachinedMark => {
  if (notFinished.has(key)) {
    return 'notFinished'
  }
  return notMachined.has(key) ? 'notMachined' : false
}

/** Whether a setup machines a feature, by tag in any case: lists it, as more than not machined. */
export const machines = (setup: ResultsSetupView, tag: string): boolean => {
  const key = tag.toLowerCase()
  return setup.rows.some((row) => row.tag.toLowerCase() === key && row.mark !== 'notMachined')
}

/** The setup a feature is machined in, by tag in any case: the first listing it, or null. */
export const setupOf = (
  setups: ReadonlyArray<ResultsSetupView>,
  tag: string,
): ResultsSetupView | null => setups.find((setup) => machines(setup, tag)) ?? null
