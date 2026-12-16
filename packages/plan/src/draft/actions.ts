import { blockedByChecks, type CheckContext } from '../check/checks'
import { tagKey } from '../faces/coverage'
import type { PlanDirection, TrimmedFeature } from '../results/plan'
import { markDoneEdit, takeBackDone, unmarkDoneEdit, type DoneAs } from './done'
import {
  chooseReading,
  toggleAssignment,
  assignEdit,
  unmarkAssigned,
  unmarkRegions,
} from './assign'
import {
  addedSetup,
  addFeatures,
  assignedIn,
  assignedSetupByTag,
  assignmentsWhere,
  assignTargetOf,
  currentFor,
  directionTwice,
  frameDirectionsOf,
  framesOf,
  frameIdOf,
  idsOf,
  isTagFeature,
  limitPassed,
  locate,
  move,
  moveFeatures,
  moveWithin,
  newDirectionTwice,
  newlyOutOfReach,
  removeFromPlan,
  rename,
  roomForSetup,
  setDirection,
  setMachine,
  setProcess,
  setToolCrib,
  setupReaches,
  setViseGrip,
  setWorkholding,
  statedFrom,
  tiltOf,
  unassignFeature,
  reframed,
  isDirection,
  matchDirection,
  copyDirection,
  type AssignedFeature,
  type Constraints,
  type CribLibrary,
  type DraftFeature,
  type DraftSetup,
  type Edited,
  type FeaturePlace,
  type FeatureRef,
  type FrameRef,
  type Located,
  type MachineProcess,
  type PlanMadeFrom,
  type PlannedSetup,
  type PlanRules,
  type SetupProcess,
  type ViseGrip,
  type Workholding,
  tagsOf,
} from './constraints'
import {
  assignRegionsEdit,
  editFeatureEdit,
  openRegionsEdit,
  keptToRegionRules,
  withoutRegionsEdit,
  withTrimmedAsOwn,
  customFeaturesOf,
  unassignCustomEdit,
  adoptEdit,
  ignoreRegionsEdit,
} from './custom'
import { leftoverCut } from './pieces'
import { setThreadsEdit, type StatedThread } from '../holes/threads'
import { draftRef, GONE, NOT_AN_ACTION, type Refusal, type Refused } from './refusals'

/*
  Every edit a person can make to a plan, as one closed list (`DraftAction`), carried out by one
  function (`applyDraftAction`), with one question a page asks before it offers any (`actionsFor`):
  what can be done here? A click on the part, a row dropped in the tree and a button all make the
  same edit through `applyDraftAction`, with the plan the app's own helpers (`assignEdit`,
  `toggleAssignment`, `chooseReading`, `markDoneEdit`, …) make for that click.

  An action carries everything it needs, ids for anything it makes included, so applying it to the
  same draft gives the same plan. Nothing here throws on typed input. An action that can't be made
  answers `{ refused }`, a `Refusal` the app words for the person; one that changes nothing answers
  the draft as it was. A setup edit names the setup; a feature edit names a setup and, where it
  needs one, the direction a feature is cut from there — a frame (`FrameRef`), which is never
  stored. Groups are no target: they follow from the setups (`setupGroupsOf`).
*/

/**
 * One edit to a plan's constraints: its setups, their features and done faces, and whether
 * Toolpath may add setups. Every id an action names for something it makes must be new to the
 * draft, even where the edit ends up not needing it; ids from `crypto.randomUUID()` are.
 * `direction` on a feature is the direction that reading of it was read from, as the part's
 * features name it: the package can't check it.
 */
export type DraftAction =
  /**
   * A setup held in `direction`, stating nothing, at `index` among the setups (last where absent),
   * copying the machine, crib, workholding and process of the setup before it — first, the app's
   * defaults (`PlanRules.defaults`, `addedSetup`).
   */
  | { kind: 'addSetup'; direction: PlanDirection; id: string; index?: number }
  | { kind: 'rename'; id: string; name: string }
  /**
   * What Delete removes: setups with all they state, frames (`frameIdOf`) with their features — the
   * frame itself too — and assigned features, each taken out of the setup named. Those gone already
   * are passed over.
   */
  | { kind: 'remove'; ids: ReadonlyArray<string>; features?: ReadonlyArray<AssignedFeature> }
  /** A setup dropped at a place among the setups (`move`). */
  | { kind: 'move'; id: string; index: number }
  /** A setup moved `by` whole places up (negative) or down among the setups. */
  | { kind: 'moveWithin'; id: string; by: number }
  /**
   * A setup's machine, given the processes it runs (`setMachine`); its tilt is the rules'
   * (`PlanRules.maxTiltOf`), none for no machine: refused where it no longer reaches the setup's
   * features (`beyondTilt`).
   */
  | {
      kind: 'setMachine'
      setupId: string
      machineProfileId: string
      processes: ReadonlyArray<MachineProcess>
    }
  | { kind: 'setToolCrib'; setupId: string; toolCrib: ReadonlyArray<CribLibrary> }
  /** Whether Toolpath may add setups, in any direction, after the plan's own. */
  | { kind: 'setMayAddSetups'; mayAddSetups: boolean }
  /**
   * A setup's workholding, given the processes its machine runs (`setWorkholding`): held other than
   * in a vise, its vise grip goes.
   */
  | {
      kind: 'setWorkholding'
      setupId: string
      workholding: Workholding
      processes: ReadonlyArray<MachineProcess>
    }
  /** A vise setup's grip, in millimetres (`setViseGrip`). */
  | { kind: 'setViseGrip'; setupId: string; viseGrip: ViseGrip }
  /** A setup's process, given the processes its machine runs (`setProcess`). */
  | {
      kind: 'setProcess'
      setupId: string
      process: SetupProcess
      processes: ReadonlyArray<MachineProcess>
    }
  /** A setup's workholding orientation (`setDirection`). */
  | { kind: 'setDirection'; setupId: string; direction: PlanDirection }
  /**
   * Features stated in a setup, each from its direction (absent, the setup's): features the
   * person picked, read from directions the setup reaches (`addFeatures`), each leaving wherever
   * else it was stated. Their faces leave every other feature of the plan (Take Over), what's left
   * of one staying where it was as one of its setup's own, as `adopt` takes them — or, with
   * `share` (Keep Both), stay there too, so overlapping faces are cut from both — and are no
   * longer done.
   */
  | {
      kind: 'addFeatures'
      setupId: string
      features: ReadonlyArray<DraftFeature>
      share?: boolean
    }
  /** Features stated elsewhere moved into a setup, each keeping its direction (`moveFeatures`). */
  | { kind: 'moveFeatures'; features: ReadonlyArray<FeaturePlace>; setupId: string }
  /**
   * A setup made frames of a 3+2 setup: every feature of setup `id` moved into `setupId`, each
   * keeping the direction it is cut from (one with none, setup `id`'s), and setup `id` taken out,
   * its machine, crib and workholding with it. Refused (`notAnAction`) onto itself, onto a setup
   * that is not 3+2, or for a setup stating no features, which would only be taken out.
   */
  | { kind: 'joinSetup'; id: string; setupId: string }
  /**
   * An empty frame of a 3+2 setup, cut from `direction` made unit length — the setup's own where
   * within 0.1° of it — after its others. Refused (`notAnAction`) on a setup that is not 3+2, or at
   * a direction within 0.1° of a frame it has (`matchDirection`).
   */
  | { kind: 'addFrame'; setupId: string; direction: PlanDirection }
  /**
   * An empty frame turned from `from` to `to`, in its place, each matched as `addFrame` matches a
   * direction. Refused (`notAnAction`) where the frame holds features, or the setup has a frame at
   * `to` already; `gone` where it has none at `from`.
   */
  | { kind: 'setFrameDirection'; setupId: string; from: PlanDirection; to: PlanDirection }
  /**
   * A click on the part in an open frame of a setup (`toggleAssignment`), or an assignment into a
   * setup named (`assignEdit`): the feature stated there, from its `direction` — or, stated there
   * already, taken out.
   */
  | { kind: 'assignInto'; tag: string; direction: PlanDirection; setupId: string }
  /**
   * Machine a feature from its direction (`assignEdit`): stated in the first setup reaching that
   * way, or in a new setup held that way (`id`, made as `addSetup` makes one, last) — or, stated
   * there already, let go.
   */
  | { kind: 'assignFrom'; tag: string; direction: PlanDirection; id: string }
  /**
   * A pick among the features a click in a frame read (`chooseReading`): `reading` meant instead
   * of `tag`, which a left click assigned (`target: 'assign'`) or left in the setup (`'add'`), or
   * a right click took out (`'takeOut'`), in the frame of `setupId` facing `direction`. Where the
   * click's edit no longer stands — Undo, Discard — it is made again first, in the same step. Needs
   * the plan as saved. A setup gone since — Undo — changes nothing.
   */
  | {
      kind: 'chooseAssignReading'
      tag: string
      target: 'assign' | 'add' | 'takeOut'
      reading: string
      setupId: string
      direction: PlanDirection
    }
  /**
   * A pick among the features a Mark done click read: `tag` done instead of what the click took
   * (`click`, an `DoneAs`), whose faces go back as saved where its edit still
   * stands. The click's own feature, its edit standing, changes nothing. Needs the plan as saved.
   */
  | { kind: 'chooseDoneReading'; tag: string; click: DoneAs }
  /**
   * Start from Toolpath's plan, on a draft with no setups: a setup for each of its setups
   * (`setupsFromPlan`), each with the machine, crib and workholding it was planned with
   * (`madeFrom`), and with `assignments` every feature stated where it was planned, from the
   * direction it was planned from (`planFromResults`), trimmed ones too, its faces no longer done.
   * Whether Toolpath may add setups stays as the draft has it. Refused (`directionsJoined`) where
   * two of the plan's groups come to be one and that passes over a setup of it. With `checks`,
   * nothing the checklist would block is stated: such a feature is left open and such a setup left
   * out, for Toolpath to plan, and so is the later of two setups that then are held one way in a
   * group, or one past the plan's limit, its features left open. New ids are `idSeed`, `-` and a
   * count.
   */
  | {
      kind: 'fromPlan'
      planned: ReadonlyArray<PlannedSetup>
      assignments: boolean
      idSeed: string
      /**
       * What the plan was made from: the setups sent (the plan as saved), whose settings each of
       * its setups takes by its stated setup, and the part's own machine and crib for a plan of none.
       */
      madeFrom: PlanMadeFrom
      /**
       * Features the plan cut as stated by region: no features of the part's, so on a part with a
       * `preparationId` each is stated as one of its setup's own, its regions and type as the plan
       * cut them (`withTrimmedAsOwn`); on one without, by its tag.
       */
      trimmed?: ReadonlyArray<TrimmedCut>
      /**
       * What the checklist reads of the part (`planChecks`). Left out, what the checklist would
       * block is stated as planned.
       */
      checks?: CheckContext
    }
  /**
   * Pins of features the plan cut, a draft held from before, made their setups' own as `fromPlan`
   * makes them; their faces no longer done. Changes nothing on a part with no `preparationId`.
   */
  | { kind: 'trimmedAsOwn'; trimmed: ReadonlyArray<TrimmedCut> }
  /** Let an assigned feature go: Toolpath decides again where it is machined. */
  | { kind: 'unassign'; tag: string }
  /** Mark done faces: region indices, in the kernel `PlanRules` names. */
  | { kind: 'markDone'; regions: ReadonlyArray<number> }
  | { kind: 'unmarkDone'; regions: ReadonlyArray<number> }
  /**
   * Regions stated in a setup, from `direction`, as one feature of its own; `share` keeps them in
   * other setups' features too (Keep Both), else they leave them (Take Over).
   */
  | {
      kind: 'assignRegions'
      setupId: string
      direction: PlanDirection
      regions: ReadonlyArray<number>
      share: boolean
    }
  /**
   * A feature's regions replaced, as one of the setup's own; none lets it go. With `into`, another
   * setup, the edited feature moves there, from the same direction (D-18).
   */
  | {
      kind: 'editFeature'
      setupId: string
      feature: FeatureRef
      regions: ReadonlyArray<number>
      into?: string
    }
  /** One of a setup's own features let go, by its place among the setup's features. */
  | { kind: 'unassignCustom'; setupId: string; index: number }
  /**
   * Regions open: in no feature, not done, for Toolpath to decide; with `frame`, out of the
   * features cut from that frame's direction in its setup only.
   */
  | { kind: 'openRegions'; regions: ReadonlyArray<number>; frame?: FrameRef }
  /**
   * Adopt's Confirm, one step: features pinned in a setup, each from the direction it is read from
   * (else `direction`, the frame's), others taken out of it; `share` keeps pinned regions in other
   * setups' features too (Keep Both), else they leave them (Take Over).
   */
  | {
      kind: 'adopt'
      setupId: string
      direction: PlanDirection
      pin: ReadonlyArray<string>
      takeOut: ReadonlyArray<FeatureRef>
      share: boolean
    }
  /** The tray's Ignore Confirm, one step: regions ignored, others no longer. */
  | { kind: 'ignoreRegions'; ignore: ReadonlyArray<number>; unignore: ReadonlyArray<number> }
  /**
   * Holes given one thread, or made plain (`threading: null`), each by its regions: whatever was
   * stated over any of those regions goes. Stamped with the part's `preparationId`, without which
   * it is refused.
   */
  | {
      kind: 'setThreads'
      holes: ReadonlyArray<ReadonlyArray<number>>
      threading: StatedThread | null
    }

export type DraftActionKind = DraftAction['kind']

/** A feature a plan cut, as far as a draft states it. */
type TrimmedCut = Pick<TrimmedFeature, 'featureTag' | 'featureType' | 'regionIdxs'>

/** Every kind of action, in the order `actionsFor` lists them. */
export const DRAFT_ACTION_KINDS: ReadonlyArray<DraftActionKind> = [
  'addSetup',
  'rename',
  'remove',
  'move',
  'moveWithin',
  'setMachine',
  'setToolCrib',
  'setMayAddSetups',
  'setWorkholding',
  'setViseGrip',
  'setProcess',
  'setDirection',
  'addFeatures',
  'moveFeatures',
  'joinSetup',
  'addFrame',
  'setFrameDirection',
  'assignInto',
  'assignFrom',
  'unassign',
  'markDone',
  'unmarkDone',
  'chooseAssignReading',
  'chooseDoneReading',
  'fromPlan',
  'assignRegions',
  'editFeature',
  'unassignCustom',
  'openRegions',
  'adopt',
  'ignoreRegions',
  'trimmedAsOwn',
  'setThreads',
]

/**
 * What an action did to the plan beyond the draft's own change: effects that comparing two drafts
 * does not show plainly. Empty lists and `false` where there are none.
 */
export interface DraftFacts {
  /**
   * An assignment's: the person's assignments it let go, because it covers every face of each —
   * or, `addFeatures` taking over, because it took any of them: what's left of one is a feature of
   * its setup's own now. By tag; a setup's own features it trimmed have none, and are not here.
   */
  replaced: ReadonlyArray<string>
  /**
   * Faces done before the action and not after, ascending: what an assignment, `fromPlan` with
   * assignments and `unmarkDone` give back. A pick among a Mark done click's readings says only
   * what it marks done, so the faces it gives back are not here.
   */
  unmarked: ReadonlyArray<number>
  /** Marking done's: the assignments it let go, each with the setup it was in. */
  unassigned: ReadonlyArray<AssignedFeature>
  /** An assignment's: a setup was added for it, held its way. */
  added: boolean
}

/** What an action made of the draft, and what else it did; or why it can't be made. */
export type DraftResult<T extends Constraints> = { draft: T; facts: DraftFacts } | Refused

const NO_FACTS: DraftFacts = Object.freeze({
  replaced: Object.freeze([]),
  unmarked: Object.freeze([]),
  unassigned: Object.freeze([]),
  added: false,
})

const TAKEN: Refusal = { kind: 'idTaken' }
const NEEDS_SAVED: Refusal = { kind: 'needsSaved' }
const NOT_EMPTY: Refusal = { kind: 'notEmpty' }
const NO_TOOL: Refusal = { kind: 'noTool' }

/**
 * The kinds that assign a feature someone chose: each is refused where it assigns one anew that
 * Toolpath plans no pass for (`PlanRules.unplannable`).
 */
const ASSIGNING: ReadonlySet<DraftActionKind> = new Set([
  'addFeatures',
  'assignInto',
  'assignFrom',
  'chooseAssignReading',
  'adopt',
])

/** Whether `after` assigns a feature `before` does not that Toolpath plans no pass for. */
const assignmentsUnplannable = (
  before: Constraints,
  after: Constraints,
  rules: Pick<PlanRules, 'unplannable'>,
): boolean => {
  const { unplannable } = rules
  if (!unplannable) {
    return false
  }
  const had = assignedSetupByTag(before.setups)
  return [...assignedSetupByTag(after.setups).keys()].some(
    (tag) => !had.has(tag) && unplannable(tag),
  )
}

/**
 * A feature `after` states from a direction its setup does not reach that `before` did not state
 * so, as `beyondTilt` (`newlyOutOfReach`); null where none. Each setup reaches as its machine
 * tilts (`PlanRules.maxTiltOf`).
 */
const newlyBeyondTilt = (
  before: Constraints,
  after: Constraints,
  rules: Pick<PlanRules, 'maxTiltOf'>,
): Refusal | null => {
  const [found] = newlyOutOfReach(before.setups, after.setups, rules.maxTiltOf)
  return found
    ? { kind: 'beyondTilt', setup: draftRef(found.setup), direction: found.direction }
    : null
}

/**
 * Carry out one action on a draft: the draft after it, every other part of it as it was, or why it
 * can't be made. `rules` reads the part — a feature's faces, and the kernel that numbers them — and
 * gives the app's defaults for a setup an edit adds first, and how far each machine tilts.
 *
 * An assignment is what assigning is in Toolpath's own app: the person's assignments it covers are
 * let go, and its faces are no longer done; assigning a feature where it is assigned already lets
 * it go, as a click there does. Marking done faces lets go of every assignment they cover. An
 * unassign of what is assigned nowhere, and a reorder past the end, change nothing. Any edit that
 * would pass the limits is refused (`limitPassed`); so is any that would state a feature
 * from a direction its setup does not reach (`beyondTilt`), and any that would hold a direction
 * twice in one group — groups joined by a setup's machine, crib, workholding or place changed or
 * by one taken out, as much as a setup turned or added: `directionTaken` naming the setup held so
 * already where the edit touched the other, else `directionsJoined`. `saved`, the plan as saved, is
 * what the two picks among a click's readings put back; `nextSession` passes it.
 */
export const applyDraftAction = <T extends Constraints>(
  draft: T,
  action: DraftAction,
  rules: PlanRules,
  saved?: Constraints,
): DraftResult<T> => {
  if (typeof action !== 'object' || action === null) {
    return { refused: NOT_AN_ACTION }
  }
  const carried = carryOut({ draft, rules, saved }, action)
  if ('refused' in carried) {
    return carried
  }
  // Every 3+2 setup keeps a frame for each direction it cuts from; one emptied goes.
  const result = { ...carried, draft: framed(draft, carried.draft) }
  if (ASSIGNING.has(action.kind) && assignmentsUnplannable(draft, result.draft, rules)) {
    return { refused: NO_TOOL }
  }
  const limit = limitPassed(result.draft.setups)
  if (limit) {
    return { refused: limit }
  }
  const beyond = newlyBeyondTilt(draft, result.draft, rules)
  if (beyond) {
    return { refused: beyond }
  }
  const twice = newDirectionTwice(draft.setups, result.draft.setups)
  if (twice) {
    const touched = touchedSetups(action)
    const [first, second] = twice.map((each) => ({
      ref: draftRef(each),
      touched: touched.has(each.id),
    }))
    return {
      refused:
        first!.touched !== second!.touched
          ? { kind: 'directionTaken', setup: first!.touched ? second!.ref : first!.ref }
          : { kind: 'directionsJoined', setup: first!.ref, other: second!.ref },
    }
  }
  const unmarked =
    action.kind === 'chooseDoneReading' ? [] : doneNoLonger(draft, result.draft, rules)
  // Every edit, the region ones and the rest alike, leaves the draft to the region rules.
  const kept = framed(
    draft,
    keptToRegionRules(
      draft,
      result.draft,
      rules.regionsOf,
      leftoverCut(rules),
      action.kind === 'addFeatures' && action.share === true,
    ) as T,
  )
  return { draft: kept, facts: { ...NO_FACTS, ...result.facts, unmarked } }
}

/**
 * The draft after an action with every setup's frames stored, a frame that lost its last feature
 * gone (`reframed`): itself where none changes.
 */
const framed = <T extends Constraints>(before: Constraints, draft: T): T => {
  const setups = draft.setups.map((setup) =>
    reframed(
      before.setups.find((each) => each.id === setup.id),
      setup,
    ),
  )
  return setups.every((setup, at) => setup === draft.setups[at]) ? draft : { ...draft, setups }
}

/** The setups an action names. */
const touchedSetups = (action: DraftAction): Set<string> => {
  const { id, setupId } = action as { id?: unknown; setupId?: unknown }
  return new Set([id, setupId].filter((each): each is string => typeof each === 'string'))
}

/** The regions `before` marks done and `after` does not, ascending. */
const doneNoLonger = (
  before: Constraints,
  after: Constraints,
  rules: Pick<PlanRules, 'kernel'>,
): Array<number> => {
  const still = new Set(doneIn(after, rules))
  return doneIn(before, rules)
    .filter((region) => !still.has(region))
    .sort((a, b) => a - b)
}

/** The regions a plan marks done, in the kernel `rules` names. */
const doneIn = (plan: Constraints, rules: Pick<PlanRules, 'kernel'>): Array<number> =>
  currentFor(plan.done, plan.doneKernel, rules.kernel)

/** One action's draft and facts — the faces it unmarked aside — or why it can't be made. */
type Outcome<T extends Constraints> = Done<T> | Refused
type Done<T extends Constraints> = { draft: T; facts?: Partial<DraftFacts> }

/** What an action is carried out on: the draft, how to read the part, and the plan as saved. */
interface Editing<T extends Constraints> {
  draft: T
  rules: PlanRules
  saved: Constraints | undefined
}

type ActionOf<K extends DraftActionKind> = Extract<DraftAction, { kind: K }>

/** How one kind of action is carried out. */
type CarryOut<K extends DraftActionKind> = <T extends Constraints>(
  editing: Editing<T>,
  action: ActionOf<K>,
) => Outcome<T>

/** Where `assignEdit` assigns: a frame named, or the setup reaching a direction. */
type AssignAt = Parameters<typeof assignEdit>[2]

/** The draft with new constraints, everything else of it as it was. */
const withConstraints = <T extends Constraints>(
  draft: T,
  intent: Constraints,
  more: Omit<Done<T>, 'draft'> = {},
): Done<T> => ({ ...more, draft: { ...draft, ...intent } })

/** The draft with new setups. */
const withSetups = <T extends Constraints>(draft: T, setups: Array<DraftSetup>): Done<T> =>
  withConstraints(draft, { ...draft, setups })

/** `withSetups` for an edit `constraints` may refuse. */
const withEdited = <T extends Constraints>(draft: T, edited: Edited): Outcome<T> =>
  Array.isArray(edited) ? withSetups(draft, edited) : { refused: edited.refused }

/** `withConstraints` for a region edit, which may refuse. */
const withRegionEdit = <T extends Constraints>(
  draft: T,
  edited: Constraints | Refused,
): Outcome<T> => ('refused' in edited ? edited : withConstraints(draft, edited))

/** Whether untyped code's feature is a `FeatureRef`: a tag, or a place among a setup's features. */
const isFeatureRef = (value: unknown): value is FeatureRef =>
  typeof value === 'object' &&
  value !== null &&
  ('tag' in value
    ? typeof value.tag === 'string'
    : 'custom' in value && Number.isInteger(value.custom))

/** Whether untyped code's features are a list of `DraftFeature`s. */
const areFeatures = (value: unknown): value is ReadonlyArray<DraftFeature> =>
  Array.isArray(value) &&
  value.every(
    (feature: unknown) =>
      typeof feature === 'object' &&
      feature !== null &&
      ('tag' in feature
        ? typeof feature.tag === 'string'
        : 'custom' in feature && typeof feature.custom === 'object' && feature.custom !== null),
  )

/** Whether an id is a string, not in the draft already. */
const idTaken = (draft: Constraints, id: string): boolean =>
  typeof id !== 'string' || idsOf(draft.setups).has(id)

/** An assignment as `assignEdit` makes it, with what it did. */
const assigned = <T extends Constraints>(
  { draft, rules }: Editing<T>,
  at: AssignAt,
  tag: string,
): Outcome<T> => {
  const assignment = assignEdit(draft, tag, at, rules)
  if ('refused' in assignment) {
    return assignment
  }
  return withConstraints(draft, assignment.intent, {
    facts: { replaced: assignment.replaced, added: assignment.added },
  })
}

/** `remove`: the assignments named let go, then what the ids name removed, any gone passed over. */
const applyRemove = <T extends Constraints>(
  { draft }: Editing<T>,
  action: ActionOf<'remove'>,
): Outcome<T> =>
  Array.isArray(action.ids)
    ? withSetups(
        draft,
        removeFromPlan(draft.setups, { features: action.features ?? [], ids: action.ids }),
      )
    : { refused: NOT_AN_ACTION }

/** The tags `before` states that `after` states nowhere, each once, in order. */
const tagsGone = (
  before: ReadonlyArray<DraftSetup>,
  after: ReadonlyArray<DraftSetup>,
): Array<string> => {
  const left = new Set(after.flatMap(tagsOf).map(tagKey))
  return [...new Set(before.flatMap(tagsOf))].filter((tag) => !left.has(tagKey(tag)))
}

/**
 * `addFeatures`: features stated in a setup, their faces no longer done. Taking over, those faces
 * leave every other feature of the plan first, as `adopt`'s do; with `share` the others keep them.
 */
const applyAddFeatures = <T extends Constraints>(
  { draft, rules }: Editing<T>,
  action: ActionOf<'addFeatures'>,
): Outcome<T> => {
  if (!areFeatures(action.features)) {
    return { refused: NOT_AN_ACTION }
  }
  const share = action.share === true
  const regions = action.features.flatMap((feature) => [
    ...(isTagFeature(feature) ? rules.regionsOf(feature.tag) : feature.custom.regions),
  ])
  const added = addFeatures(
    share ? draft.setups : withoutRegionsEdit(draft.setups, regions, regionRules(rules)),
    action.setupId,
    action.features,
    share,
  )
  if (!Array.isArray(added)) {
    return added
  }
  const { intent } = unmarkRegions({ ...draft, setups: added }, regions, rules)
  return withConstraints(draft, intent, {
    facts: { replaced: share ? [] : tagsGone(draft.setups, added) },
  })
}

/** `joinSetup`: a setup's features moved into a 3+2 setup, each keeping its direction, then it out. */
const applyJoinSetup = <T extends Constraints>(
  { draft }: Editing<T>,
  action: ActionOf<'joinSetup'>,
): Outcome<T> => {
  const from = draft.setups.find((setup) => setup.id === action.id)
  const into = draft.setups.find((setup) => setup.id === action.setupId)
  if (!from || !into) {
    return { refused: GONE }
  }
  if (from === into || into.process !== '3+2' || from.features.length === 0) {
    return { refused: NOT_AN_ACTION }
  }
  const places = from.features.map((feature, index) => ({
    setupId: from.id,
    feature: isTagFeature(feature) ? { tag: feature.tag } : { custom: index },
  }))
  const moved = moveFeatures(draft.setups, places, into.id)
  return Array.isArray(moved)
    ? withSetups(
        draft,
        moved.filter((setup) => setup.id !== from.id),
      )
    : moved
}

/** A 3+2 setup's frames edited: refused where it is gone or not 3+2. */
const withFramesOf = <T extends Constraints>(
  draft: T,
  setupId: string,
  edit: (frames: Array<PlanDirection>, setup: DraftSetup) => Array<PlanDirection> | Refusal,
): Outcome<T> => {
  const setup = draft.setups.find((each) => each.id === setupId)
  if (!setup) {
    return { refused: GONE }
  }
  if (setup.process !== '3+2') {
    return { refused: NOT_AN_ACTION }
  }
  const frames = edit(frameDirectionsOf(setup), setup)
  return Array.isArray(frames)
    ? withSetups(
        draft,
        draft.setups.map((each) => (each === setup ? { ...each, frames } : each)),
      )
    : { refused: frames }
}

/**
 * Where a frame direction picked lands among `frames`: the index of the one it is (within 0.1°,
 * `matchDirection`, as a picked direction is matched to the part's), or -1 with the direction it is
 * — the setup's own where it is that, else the pick as given where it is unit length already (a
 * direction token of the part's, kept bit for bit), else made unit length.
 */
const frameMatch = (
  frames: ReadonlyArray<PlanDirection>,
  setup: DraftSetup,
  picked: PlanDirection,
): { index: number; direction: PlanDirection } => {
  const { direction, index } = matchDirection([...frames, setup.direction], picked)
  const unit = Math.abs(Math.hypot(picked.x, picked.y, picked.z) - 1) < UNIT_TOLERANCE
  return {
    index: index < frames.length ? index : -1,
    direction: copyDirection(index < 0 && unit ? picked : direction),
  }
}

/** How near 1 a direction's length is to be read as unit length already. */
const UNIT_TOLERANCE = 1e-9

/** `addFrame`: an empty frame after a 3+2 setup's others, at a direction it has none at. */
const applyAddFrame = <T extends Constraints>(
  { draft }: Editing<T>,
  action: ActionOf<'addFrame'>,
): Outcome<T> =>
  isDirection(action.direction)
    ? withFramesOf(draft, action.setupId, (frames, setup) => {
        const { index, direction } = frameMatch(frames, setup, action.direction)
        return index >= 0 ? NOT_AN_ACTION : [...frames, direction]
      })
    : { refused: NOT_AN_ACTION }

/** `setFrameDirection`: an empty frame turned, in its place, to a direction the setup has none at. */
const applySetFrameDirection = <T extends Constraints>(
  { draft }: Editing<T>,
  action: ActionOf<'setFrameDirection'>,
): Outcome<T> =>
  isDirection(action.from) && isDirection(action.to)
    ? withFramesOf(draft, action.setupId, (frames, setup) => {
        const at = frameMatch(frames, setup, action.from).index
        if (at < 0) {
          return GONE
        }
        const to = frameMatch(frames, setup, action.to)
        const holds = framesOf(setup)[at]!.features.length > 0
        return holds || to.index >= 0
          ? NOT_AN_ACTION
          : frames.map((each, index) => (index === at ? to.direction : each))
      })
    : { refused: NOT_AN_ACTION }

/** `assignInto`: a feature stated in a setup from its direction, or taken out where stated there. */
const applyAssignInto = <T extends Constraints>(
  editing: Editing<T>,
  action: ActionOf<'assignInto'>,
): Outcome<T> => {
  const { tag, direction, setupId } = action
  return assigned(editing, { setupId, direction }, tag)
}

/** `assignFrom`: a feature assigned from its direction, in a setup added where none reaches it. */
const applyAssignFrom = <T extends Constraints>(
  editing: Editing<T>,
  action: ActionOf<'assignFrom'>,
): Outcome<T> => {
  if (idTaken(editing.draft, action.id)) {
    return { refused: TAKEN }
  }
  const { direction, id } = action
  return assigned(editing, { direction, id }, action.tag)
}

/** `unassign`: an assigned feature let go; one assigned nowhere changes nothing. */
const applyUnassign = <T extends Constraints>(
  { draft }: Editing<T>,
  action: ActionOf<'unassign'>,
): Outcome<T> => {
  const home = assignedIn(draft.setups, action.tag)
  return home ? withSetups(draft, unassignFeature(draft.setups, home, action.tag)) : { draft }
}

/** `markDone`: faces done, and every assignment they cover let go. */
const applyMarkDone = <T extends Constraints>(
  { draft, rules }: Editing<T>,
  action: ActionOf<'markDone'>,
): Outcome<T> => {
  if (!Array.isArray(action.regions)) {
    return { refused: NOT_AN_ACTION }
  }
  const done = markDoneEdit(draft, action.regions, rules)
  return withConstraints(draft, done.intent, { facts: { unassigned: done.unassigned } })
}

/** `chooseAssignReading`: a pick among a click's readings, the click made again if taken back. */
const applyChooseAssignReading = <T extends Constraints>(
  { draft, rules, saved }: Editing<T>,
  action: ActionOf<'chooseAssignReading'>,
): Outcome<T> => {
  if (!draft.setups.some((setup) => setup.id === action.setupId)) {
    return { draft }
  }
  if (!saved) {
    return { refused: NEEDS_SAVED }
  }
  const frame = { setupId: action.setupId, direction: action.direction }
  const clicked = withClickStanding(draft, action, frame, rules)
  const chosen = chooseReading(
    clicked,
    saved,
    { tag: action.tag, target: action.target },
    action.reading,
    frame,
    rules,
  )
  return withConstraints(draft, chosen.intent)
}

/** The draft with a frame click's edit standing: made again where Undo or Discard took it back. */
const withClickStanding = (
  draft: Constraints,
  action: ActionOf<'chooseAssignReading'>,
  frame: FrameRef,
  rules: PlanRules,
): Constraints => {
  const inFrame = assignedIn(draft.setups, action.tag) === frame.setupId
  // The click's edit stands where an assignment is in the setup, or a feature taken out is not; a
  // feature left in the setup made none.
  const standing = action.target === 'add' || inFrame !== (action.target === 'takeOut')
  if (standing) {
    return draft
  }
  const feature = { tag: action.tag, direction: frame.direction, inFrame }
  return toggleAssignment(draft, feature, frame, rules).intent
}

/** `chooseDoneReading`: a pick among a Mark done click's readings, its faces back as saved. */
const applyChooseDoneReading = <T extends Constraints>(
  { draft, rules, saved }: Editing<T>,
  action: ActionOf<'chooseDoneReading'>,
): Outcome<T> => {
  if (!saved) {
    return { refused: NEEDS_SAVED }
  }
  const clicked = action.click.regions
  const done = new Set(doneIn(draft, rules))
  // The click's edit stands where every region it marked is done still.
  const stands = clicked.every((region) => done.has(region))
  if (stands && action.tag === action.click.tag) {
    return { draft }
  }
  const back = stands ? takeBackDone(draft, saved, clicked, rules) : draft
  const chosen = markDoneEdit(back, rules.regionsOf(action.tag), rules)
  return withConstraints(draft, chosen.intent, { facts: { unassigned: chosen.unassigned } })
}

/**
 * `fromPlan`: Toolpath's plan as setups, and with `assignments` its features stated where
 * planned.
 */
const applyFromPlan = <T extends Constraints>(
  { draft, rules }: Editing<T>,
  action: ActionOf<'fromPlan'>,
): Outcome<T> => {
  if (draft.setups.length > 0) {
    return { refused: NOT_EMPTY }
  }
  if (!Array.isArray(action.madeFrom?.setups)) {
    return { refused: NOT_AN_ACTION }
  }
  let count = 0
  const newId = () => `${action.idSeed}-${count++}`
  const { setups: from, joined } = statedFrom(
    action.planned,
    newId,
    action.assignments,
    rules.defaults,
    action.madeFrom,
    rules.maxTiltOf,
    rules.processesOf,
  )
  if (joined) {
    return { refused: joined }
  }
  if (!action.assignments) {
    return withSetups(draft, action.checks ? sendable(from, action.checks) : from)
  }
  // Checked as it will be stated: the plan's trimmed pins made their setups' own first.
  const own = withTrimmedAsOwn(from, action.trimmed ?? [], rules.preparationId ?? null).setups
  const setups = action.checks ? sendable(own, action.checks) : own
  // Their faces are no longer done, where they are still stated.
  const stillOwn = new Set(customFeaturesOf(setups).flatMap((feature) => feature.regions))
  const stated = { ...draft, setups, done: draft.done.filter((region) => !stillOwn.has(region)) }
  const tags = assignmentsWhere(stated.setups, () => true).map((assignment) => assignment.tag)
  return withConstraints(draft, unmarkAssigned(stated, tags, rules).intent)
}

/**
 * Toolpath's plan without what the checklist would block (`blockedByChecks`), for Toolpath to plan.
 * Where taking a setup out joins two groups, the later of two setups then held one way in a group
 * goes too: its features are left open.
 */
const sendable = (setups: Array<DraftSetup>, checks: CheckContext): Array<DraftSetup> => {
  const blocked = blockedByChecks({ setups, kernelVersion: null }, checks)
  const tags = new Set(blocked.tags.map(tagKey))
  let left = removeFromPlan(setups, {
    features: assignmentsWhere(setups, (tag) => tags.has(tagKey(tag))),
    ids: [
      ...blocked.setups,
      ...blocked.tilts.map(({ setupId, direction }) => frameIdOf(setupId, direction)),
    ],
  })
  for (let twin = directionTwice(left); twin; twin = directionTwice(left)) {
    const later = twin[1].id
    left = left.filter((setup) => setup.id !== later)
  }
  return left
}

/** The draft with the plan's trimmed pins made their setups' own, their faces no longer done. */
const trimmedAsOwn = (
  draft: Constraints,
  trimmed: ReadonlyArray<TrimmedCut>,
  rules: PlanRules,
): Constraints => {
  const { setups, regions } = withTrimmedAsOwn(draft.setups, trimmed, rules.preparationId ?? null)
  return { ...draft, setups, done: draft.done.filter((region) => !regions.has(region)) }
}

/** What a region edit reads of the part, as `rules` give it. */
const regionRules = (rules: PlanRules) => ({
  regionsOf: rules.regionsOf,
  preparationId: rules.preparationId ?? null,
  cut: leftoverCut(rules),
})

/** How each kind of action is carried out. */
const CARRY_OUT: { readonly [K in DraftActionKind]: CarryOut<K> } = {
  addSetup: ({ draft, rules }, action) =>
    idTaken(draft, action.id)
      ? { refused: TAKEN }
      : withEdited(
          draft,
          addedSetup(draft.setups, {
            direction: action.direction,
            id: action.id,
            defaults: rules.defaults,
            ...(action.index !== undefined ? { index: action.index } : {}),
          }),
        ),
  rename: ({ draft }, action) => withEdited(draft, rename(draft.setups, action.id, action.name)),
  remove: applyRemove,
  move: ({ draft }, action) => withEdited(draft, move(draft.setups, action.id, action.index)),
  moveWithin: ({ draft }, action) =>
    withEdited(draft, moveWithin(draft.setups, action.id, action.by)),
  setMachine: ({ draft }, action) =>
    withEdited(
      draft,
      setMachine(draft.setups, action.setupId, action.machineProfileId, action.processes),
    ),
  setToolCrib: ({ draft }, action) =>
    withEdited(draft, setToolCrib(draft.setups, action.setupId, action.toolCrib)),
  setMayAddSetups: ({ draft }, action) =>
    typeof action.mayAddSetups === 'boolean'
      ? withConstraints(draft, { ...draft, mayAddSetups: action.mayAddSetups })
      : { refused: NOT_AN_ACTION },
  setWorkholding: ({ draft }, action) =>
    withEdited(
      draft,
      setWorkholding(draft.setups, action.setupId, action.workholding, action.processes),
    ),
  setViseGrip: ({ draft }, action) =>
    withEdited(draft, setViseGrip(draft.setups, action.setupId, action.viseGrip)),
  setProcess: ({ draft }, action) =>
    withEdited(draft, setProcess(draft.setups, action.setupId, action.process, action.processes)),
  setDirection: ({ draft }, action) =>
    withEdited(draft, setDirection(draft.setups, action.setupId, action.direction)),
  addFeatures: applyAddFeatures,
  moveFeatures: ({ draft }, action) =>
    Array.isArray(action.features) &&
    action.features.every((each) => typeof each?.setupId === 'string' && isFeatureRef(each.feature))
      ? withEdited(draft, moveFeatures(draft.setups, action.features, action.setupId))
      : { refused: NOT_AN_ACTION },
  joinSetup: applyJoinSetup,
  addFrame: applyAddFrame,
  setFrameDirection: applySetFrameDirection,
  assignInto: applyAssignInto,
  assignFrom: applyAssignFrom,
  unassign: applyUnassign,
  markDone: applyMarkDone,
  unmarkDone: ({ draft, rules }, action) =>
    Array.isArray(action.regions)
      ? withConstraints(draft, unmarkDoneEdit(draft, action.regions, rules))
      : { refused: NOT_AN_ACTION },
  chooseAssignReading: applyChooseAssignReading,
  chooseDoneReading: applyChooseDoneReading,
  fromPlan: applyFromPlan,
  assignRegions: ({ draft, rules }, action) =>
    Array.isArray(action.regions) && action.regions.length > 0
      ? withRegionEdit(
          draft,
          assignRegionsEdit(
            draft,
            { setupId: action.setupId, direction: action.direction },
            action.regions,
            action.share,
            regionRules(rules),
          ),
        )
      : { refused: NOT_AN_ACTION },
  editFeature: ({ draft, rules }, action) =>
    Array.isArray(action.regions) && isFeatureRef(action.feature)
      ? withRegionEdit(
          draft,
          editFeatureEdit(
            draft,
            action.setupId,
            action.feature,
            action.regions,
            regionRules(rules),
            action.into,
          ),
        )
      : { refused: NOT_AN_ACTION },
  unassignCustom: ({ draft }, action) =>
    withRegionEdit(draft, unassignCustomEdit(draft, action.setupId, action.index)),
  openRegions: ({ draft, rules }, action) =>
    Array.isArray(action.regions)
      ? withConstraints(
          draft,
          openRegionsEdit(draft, action.regions, regionRules(rules), action.frame),
        )
      : { refused: NOT_AN_ACTION },
  adopt: ({ draft, rules }, action) =>
    Array.isArray(action.pin) &&
    Array.isArray(action.takeOut) &&
    action.pin.length + action.takeOut.length > 0 &&
    action.pin.every((tag) => typeof tag === 'string') &&
    action.takeOut.every(isFeatureRef)
      ? withRegionEdit(
          draft,
          adoptEdit(
            draft,
            { setupId: action.setupId, direction: action.direction },
            action.pin,
            action.takeOut,
            action.share,
            { ...regionRules(rules), directionOf: rules.directionOf },
          ),
        )
      : { refused: NOT_AN_ACTION },
  ignoreRegions: ({ draft, rules }, action) =>
    Array.isArray(action.ignore) &&
    Array.isArray(action.unignore) &&
    action.ignore.length + action.unignore.length > 0
      ? withConstraints(
          draft,
          ignoreRegionsEdit(
            draft,
            action.ignore,
            action.unignore,
            rules.kernel,
            regionRules(rules),
          ),
        )
      : { refused: NOT_AN_ACTION },
  trimmedAsOwn: ({ draft, rules }, action) =>
    Array.isArray(action.trimmed)
      ? withConstraints(draft, trimmedAsOwn(draft, action.trimmed, rules))
      : { refused: NOT_AN_ACTION },
  setThreads: ({ draft, rules }, action) =>
    Array.isArray(action.holes) && action.holes.length > 0 && rules.preparationId
      ? withConstraints(draft, {
          ...draft,
          threads: setThreadsEdit(
            draft.threads ?? [],
            action.holes,
            action.threading,
            rules.preparationId,
          ),
        })
      : { refused: NOT_AN_ACTION },
}

/** One action carried out by its kind's function — or refused, its kind not on the list. */
const carryOut = <T extends Constraints>(editing: Editing<T>, action: DraftAction): Outcome<T> => {
  // Only untyped code names a kind not on the list.
  if (!Object.hasOwn(CARRY_OUT, action.kind)) {
    return { refused: NOT_AN_ACTION }
  }
  // Each kind's function takes that kind's action; TypeScript can't pair them through the lookup.
  const carry = CARRY_OUT[action.kind] as CarryOut<DraftActionKind>
  return carry(editing, action)
}

/** What a page asks `actionsFor` about: what the person clicked, or picked. */
export type ActionTarget =
  /** The part itself: the tree's top row. */
  | { part: true }
  /** A setup, or a frame (`frameIdOf`), by id. */
  | { id: string }
  /** One direction's reading of a feature: its tag, and the direction it is read from. */
  | { feature: string; direction: PlanDirection }
  /** Faces picked on the part: region indices, in the kernel `rules` names. */
  | { faces: ReadonlyArray<number> }

/** What `actionsFor` reads of the part and the app. */
type TargetRules = Pick<PlanRules, 'kernel' | 'unplannable' | 'preparationId' | 'maxTiltOf'>

/**
 * What can be done to this, as the draft stands: the kinds of action `applyDraftAction` would make
 * here, in `DRAFT_ACTION_KINDS` order. A page offers these and no others. An action named here can
 * still be refused for its details — a drop on one setup or another, a machine that lacks a
 * process — and says why when it is. Six kinds follow other controls and are never named here:
 * `chooseAssignReading` and `chooseDoneReading`, offered where a click read more than one feature,
 * `fromPlan`, offered while the plan holds no setups and Toolpath has planned the part,
 * `joinSetup`, offered where a setup is dropped on a 3+2 setup, and `addFrame` and
 * `setFrameDirection`, offered by the page's direction pick.
 */
export const actionsFor = (
  draft: Constraints,
  target: ActionTarget,
  rules: TargetRules,
): Array<DraftActionKind> => {
  const allowed = new Set(actionsOn(draft, target, rules))
  return DRAFT_ACTION_KINDS.filter((kind) => allowed.has(kind))
}

/** The kinds of action that can be made on a target, in any order: `actionsFor` orders them. */
const actionsOn = (
  draft: Constraints,
  target: ActionTarget,
  rules: TargetRules,
): Array<DraftActionKind> => {
  if ('id' in target) {
    const at = locate(draft.setups, target.id)
    return at ? placeActions(draft.setups, at) : []
  }
  if ('feature' in target) {
    const kinds = featureActions(draft.setups, target.feature, target.direction, rules)
    // Assigned nowhere, a feature Toolpath plans no pass for can only be left as it is.
    const unassignable =
      rules.unplannable?.(tagKey(target.feature)) === true &&
      assignedIn(draft.setups, target.feature) === null
    return unassignable ? kinds.filter((kind) => !ASSIGNING.has(kind)) : kinds
  }
  if ('faces' in target) {
    return faceActions(draft, target.faces, rules.kernel)
  }
  return partActions(draft.setups, rules.preparationId ?? null)
}

/** `kinds` where `yes`, none where not. */
const when = (yes: boolean, ...kinds: Array<DraftActionKind>): Array<DraftActionKind> =>
  yes ? kinds : []

/**
 * What can be done on the part: add a setup, while there is room; remove every setup; say whether
 * Toolpath may add setups; state threads on its holes, where its analysis numbered their regions.
 */
const partActions = (
  setups: ReadonlyArray<DraftSetup>,
  preparationId: string | null,
): Array<DraftActionKind> => [
  ...when(roomForSetup(setups), 'addSetup'),
  ...when(setups.length > 0, 'remove'),
  'setMayAddSetups',
  // A thread names its hole's regions, which only an analysis numbers.
  ...when(preparationId !== null, 'setThreads'),
]

/**
 * What can be done to a setup — its vise grip only held in a vise — or to a frame: its features
 * removed, or moved to another setup.
 */
const placeActions = (
  setups: ReadonlyArray<DraftSetup>,
  { setup, frame }: Located,
): Array<DraftActionKind> =>
  frame === null
    ? [
        'rename',
        'remove',
        ...when(setups.length > 1, 'moveWithin', 'move'),
        'setMachine',
        'setToolCrib',
        'setWorkholding',
        ...when(setup.workholding === 'syntheticVise', 'setViseGrip'),
        'setProcess',
        'setDirection',
        'addFeatures',
      ]
    : ['remove', ...when(setups.length > 1, 'moveFeatures')]

/** What can be done to one direction's reading of a feature. */
const featureActions = (
  setups: ReadonlyArray<DraftSetup>,
  tag: string,
  direction: PlanDirection,
  rules: TargetRules,
): Array<DraftActionKind> => {
  const home = assignedIn(setups, tag)
  const elsewhere = setups.some(
    (setup) => setup.id !== home && setupReaches(setup, tiltOf(setup, rules.maxTiltOf), direction),
  )
  const target = assignTargetOf(setups, direction, rules.maxTiltOf)
  // From its direction it lands somewhere new: in the setup reaching it, or a setup it would add.
  const fromItsWay = target ? target !== home : roomForSetup(setups)
  return [
    ...when(elsewhere, 'addFeatures', 'assignInto'),
    ...when(home !== null && elsewhere, 'moveFeatures'),
    ...when(fromItsWay, 'assignFrom'),
    ...when(home !== null, 'unassign'),
  ]
}

/** What can be done to faces picked: mark done any open, unmark any done. */
const faceActions = (
  draft: Constraints,
  regions: ReadonlyArray<number>,
  kernel: string | null,
): Array<DraftActionKind> => {
  const done = new Set(currentFor(draft.done, draft.doneKernel, kernel))
  const anyOpen = regions.some((region) => !done.has(region))
  const anyDone = regions.some((region) => done.has(region))
  return [...when(anyOpen, 'markDone'), ...when(anyDone, 'unmarkDone')]
}
