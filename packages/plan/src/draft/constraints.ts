import { tagKey } from '../faces/coverage'
import type { HoleThread } from '../holes/threads'
import type { PlanDirection } from '../results/plan'
import { GONE, draftRef, NOT_AN_ACTION, type Refusal, type Refused } from './refusals'

/*
  A part's plan as the person editing it has expressed it — their constraints, and nothing more.

  The draft is a plan of setups in machining order, and whether Toolpath may add setups after them.
  A setup is one way the part is held: its machine and tool crib, its workholding, the direction it
  is held in (Setup Z) and its process, 3 axis or 3+2. It holds the features stated to be cut in it,
  each with the direction its tool points from: the setup's own where none is given. A 3 axis setup
  cuts only from its own direction; a 3+2 setup from any its machine tilts to (`setupReaches`).

  A 3+2 setup's frames are stored in order (`DraftSetup.frames`): every direction it cuts from, with
  features or not; `framesOf` groups its features by them. An empty frame is never sent. Toolpath is sent one stated setup per setup (`planSpecOf`), each with its machine, crib
  and workholding. The Engine plans setups one after another with the same machine, crib and
  workholding, its tilt sent with both or neither (`sendsTilt`), as one group (`setupGroupsOf`),
  each group over what the ones before it leave, so a setup's direction is held once a group.

  The draft starts empty: with nothing stated, Toolpath plans the part as it would. What Toolpath
  planned is shown from its plan, never copied in here as something the person chose.
*/

/**
 * A feature of a setup's own: regions of the part, ascending, with the `preparationId` of the
 * analysis that numbered them. A part whose report has none has no features of a setup's own.
 */
export interface CustomFeature {
  regions: Array<number>
  preparationId: string
  /**
   * The type a plan read these regions as, for a feature it cut (`TrimmedFeature.featureType`): a
   * type can say more than its regions do. Gone once its regions change.
   */
  featureType?: string
}

/** A feature of the part's report stated in a setup, by its tag (hex), as someone assigned it. */
export interface TagFeature {
  tag: string
  /** The direction it is cut from: absent for the setup's own. */
  direction?: PlanDirection
}

/** A feature of the setup's own, by its regions. */
export interface OwnFeature {
  custom: CustomFeature
  /** The direction it is cut from: absent for the setup's own. */
  direction?: PlanDirection
}

/** A feature stated in a setup: one of the part's by tag, or one of the setup's own by region. */
export type DraftFeature = TagFeature | OwnFeature

/** A tool library a setup draws its tools from, as `@toolpath/quoting`'s tool crib names one. */
export interface CribLibrary {
  kind: 'implicit' | 'explicit'
  id: string
}

/** How a setup holds the part, in the Engine's words. */
export type Workholding = 'thinAir' | 'syntheticVise' | 'vacuumTable'

/** Every way a setup holds the part, as the Engine names them. */
export const WORKHOLDINGS: ReadonlyArray<Workholding> = ['thinAir', 'syntheticVise', 'vacuumTable']

/** Whether a value is one of the Engine's workholdings (`WORKHOLDINGS`). */
export const isWorkholding = (value: unknown): value is Workholding =>
  (WORKHOLDINGS as ReadonlyArray<unknown>).includes(value)

/** How far apart a vise's jaws grip the part, in millimetres: `0 < min <= max`. */
export interface ViseGrip {
  min: number
  max: number
}

/**
 * The grip Toolpath holds a vise setup with where it states none: shown, and what a setup stating
 * none is grouped as (`gripHeld`); never sent for one.
 */
export const DEFAULT_VISE_GRIP_MM: Readonly<ViseGrip> = Object.freeze({ min: 3, max: 10 })

/** Whether a value is a vise grip: finite numbers, `0 < min <= max`. */
export const isViseGrip = (value: unknown): value is ViseGrip => {
  const { min, max } = (value ?? {}) as Record<string, unknown>
  return (
    typeof min === 'number' &&
    typeof max === 'number' &&
    Number.isFinite(max) &&
    min > 0 &&
    min <= max
  )
}

/** How a setup machines the part: from its own direction, or tilted to others (3+2). */
export type SetupProcess = '3axis' | '3+2'

/** What a machine can run: a setup's processes. */
export type MachineProcess = SetupProcess

export const SETUP_PROCESSES: ReadonlyArray<SetupProcess> = ['3axis', '3+2']
export const MACHINE_PROCESSES: ReadonlyArray<MachineProcess> = SETUP_PROCESSES

/** One way the part is held, the machine and tools it is cut with, and the features cut in it. */
export interface DraftSetup {
  id: string
  name: string
  /** The machine profile; empty where none is chosen yet, which the app fills or refuses. */
  machineProfileId: string
  /** The libraries in order, as a part's crib lists them. */
  toolCrib: Array<CribLibrary>
  workholding: Workholding
  /**
   * How far apart its vise grips the part, where it states that: only a setup held in a vise
   * (`syntheticVise`). Absent, Toolpath's own (`DEFAULT_VISE_GRIP_MM`).
   */
  viseGrip?: ViseGrip
  process: SetupProcess
  /** The direction the part is held in (Setup Z). */
  direction: PlanDirection
  /**
   * The features stated here, in the order stated: machined in this setup, from each one's
   * direction, whatever else Toolpath decides. Each feature of the report is in one setup at most.
   */
  features: Array<DraftFeature>
  /**
   * A 3+2 setup's frames in order: every direction it cuts from, with features or not, each once;
   * every feature's direction is one of them. Absent on a 3 axis setup.
   */
  frames?: Array<PlanDirection>
}

/** The plan a person states: setups in machining order, and whether Toolpath may add more. */
export interface DraftPlan {
  /** Whether Toolpath may add setups, in any direction, after the last one. */
  mayAddSetups: boolean
  setups: Array<DraftSetup>
}

/**
 * A setup's machine, tool crib, workholding and vise grip: what it states to Toolpath, and what
 * makes setups one after another one group (`setupGroupsOf`).
 */
export type SetupSettings = Pick<
  DraftSetup,
  'machineProfileId' | 'toolCrib' | 'workholding' | 'viseGrip'
>

/** The person's constraints: the plan and the faces done — what the plan's own edits change. */
export interface Constraints extends DraftPlan {
  /**
   * Faces already at their final surface, which no setup needs to reach: indices into the part
   * report's regions, sorted. Sent to Toolpath with the plan as `skippedRegions`.
   */
  done: Array<number>
  /**
   * The kernel version of the part report the done faces were marked on: their indices are its
   * numbering. Null with none marked.
   */
  doneKernel: string | null
  /**
   * Threads stated on holes, by region (`HoleThread`): each over the regions of one hole, no region
   * in two of one analysis. Absent or `[]` for none, every hole as the model draws it. Sent as the
   * plan spec's `regionThreading`.
   */
  threads?: Array<HoleThread>
}

/**
 * What a setup added first is made with: the app's defaults (in a quoting app, the assembly's). A
 * setup added after another copies that one's machine, crib, workholding and process instead.
 */
export interface DraftDefaults {
  machineProfileId: string
  toolCrib: ReadonlyArray<CribLibrary>
  workholding: Workholding
  process: SetupProcess
}

/** As many setups as a plan states: the Engine takes at most 64. */
export const MAX_SETUPS = 64
/**
 * The most groups (`setupGroupsOf`) a plan holds: this package's own limit. The Engine limits its
 * planning jobs instead (16), and only a change of tool crib or of the machine's top spindle speed,
 * or a direction stated again, starts one: it may plan more groups than this.
 */
export const MAX_SETUP_GROUPS = 16
/** The most libraries a crib lists: the Engine plans with at most sixteen. */
export const MAX_CRIB_LIBRARIES = 16
/** The most Fusion libraries (explicit ones) the cribs of a plan's setups name between them. */
export const MAX_FUSION_LIBRARIES = 16
/** The longest name worth keeping. */
export const MAX_NAME = 100
/** The most features a setup states. */
export const MAX_FEATURES = 5000
/** The Engine's plan spec bounds: region indices in one spec, and the largest one (a `u32`). */
export const MAX_SPEC_REGIONS = 20_000
const MAX_REGION_INDEX = 2 ** 32 - 1

/* ---------- Directions ---------- */

/** Two directions are the same only bit for bit: Toolpath compares its direction tokens exactly. */
export const sameDirection = (a: PlanDirection, b: PlanDirection): boolean =>
  a.x === b.x && a.y === b.y && a.z === b.z

/**
 * Within this, degrees, a direction read off the part's geometry is one the part already has:
 * Toolpath's own 0.1° (engine-api `isNear`, the kernel's `withDirections`), so a pick the page keeps
 * as new is one Toolpath adds as new too, and one it snaps is one Toolpath would pass over.
 */
const MATCH_DEGREES = 0.1

/** A direction made unit length. */
const unit = ({ x, y, z }: PlanDirection): PlanDirection => {
  const length = Math.hypot(x, y, z)
  return { x: x / length, y: y / length, z: z / length }
}

const dot = (a: PlanDirection, b: PlanDirection): number => a.x * b.x + a.y * b.y + a.z * b.z

/**
 * The part's direction a picked one means — a direction read off a face or a hole's axis. The first
 * of `directions` within 0.1° of it, exactly as served, since Toolpath compares directions
 * bit for bit; `directions` is in the order to prefer (analyzed, then detected). With none, the
 * pick itself made unit length, at index -1: a direction the part does not have yet.
 */
export const matchDirection = (
  directions: ReadonlyArray<PlanDirection>,
  picked: PlanDirection,
): { direction: PlanDirection; index: number } => {
  const pick = unit(picked)
  const within = Math.cos((MATCH_DEGREES * Math.PI) / 180)
  const index = directions.findIndex((each) => dot(unit(each), pick) >= within)
  return index >= 0 ? { direction: directions[index]!, index } : { direction: pick, index: -1 }
}

/** Whether a value is a direction: three finite numbers, not all zero, which point nowhere. */
export const isDirection = (value: unknown): value is PlanDirection => {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const { x, y, z } = value as Record<string, unknown>
  const each = [x, y, z]
  return each.every((n) => typeof n === 'number' && Number.isFinite(n)) && each.some((n) => n !== 0)
}

export const copyDirection = ({ x, y, z }: PlanDirection): PlanDirection => ({ x, y, z })

/** A list of directions as sent, each copied to its `x`, `y` and `z`; null for anything else. */
export const parseDirections = (value: unknown): Array<PlanDirection> | null =>
  Array.isArray(value) && value.every(isDirection) ? value.map(copyDirection) : null

/* ---------- Features and reach ---------- */

/** Whether a feature is one of the part's, by tag. */
export const isTagFeature = (feature: DraftFeature): feature is TagFeature => 'tag' in feature

/** The direction a feature of a setup is cut from: its own, else the setup's. */
export const featureDirection = (
  setup: Pick<DraftSetup, 'direction'>,
  feature: DraftFeature,
): PlanDirection => feature.direction ?? setup.direction

/**
 * A feature as a setup stores it: cut from `direction`, absent where that is the setup's own. A
 * direction a setup does not reach stays, for `applyDraftAction` to refuse (`beyondTilt`).
 */
export const featureIn = <F extends DraftFeature>(
  setup: Pick<DraftSetup, 'direction'>,
  feature: F,
  direction: PlanDirection | undefined,
): F => {
  const { direction: _was, ...rest } = feature
  return direction && !sameDirection(direction, setup.direction)
    ? ({ ...rest, direction: copyDirection(direction) } as F)
    : (rest as F)
}

/** The tags a setup states, in its order. */
export const tagsOf = (setup: Pick<DraftSetup, 'features'>): Array<string> =>
  setup.features.flatMap((feature) => (isTagFeature(feature) ? [feature.tag] : []))

/** How near a direction may be to the edge of a machine's tilt and count as within it (cosines). */
const TILT_COS_TOL = 1e-9

/**
 * Whether a setup machines from `direction` with a machine tilting `maxTiltDeg` (0 to 180): its own
 * direction always; a 3+2 setup not on a vacuum table also every direction within the tilt of its
 * own, but never the opposite one, where the part stands. As the Engine reads a setup's reach.
 */
export const setupReaches = (
  setup: Pick<DraftSetup, 'process' | 'workholding' | 'direction'>,
  maxTiltDeg: number,
  direction: PlanDirection,
): boolean => {
  if (sameDirection(setup.direction, direction)) {
    return true
  }
  if (setup.process !== '3+2' || setup.workholding === 'vacuumTable' || !(maxTiltDeg > 0)) {
    return false
  }
  const cos = dot(unit(setup.direction), unit(direction))
  return cos >= Math.cos((maxTiltDeg * Math.PI) / 180) - TILT_COS_TOL && cos > -1 + TILT_COS_TOL
}

/** A machine's tilt by its profile, degrees; 0 (none) where unknown. */
export type MaxTiltOf = (machineProfileId: string) => number

/** The processes a machine runs, by its profile; none where unknown. */
export type ProcessesOf = (machineProfileId: string) => ReadonlyArray<MachineProcess>

/** Whether a setup's machine is known to run no 3 axis, only 3+2. */
const runsNoThreeAxis = (
  { machineProfileId }: Pick<DraftSetup, 'machineProfileId'>,
  processesOf: ProcessesOf | undefined,
): boolean => {
  const processes = machineProfileId && processesOf ? processesOf(machineProfileId) : []
  return processes.includes('3+2') && !processes.includes('3axis')
}

/** The tilt a setup's machine reaches: 0 with no machine chosen, or no way to read it. */
export const tiltOf = (
  setup: Pick<DraftSetup, 'machineProfileId'>,
  maxTiltOf?: MaxTiltOf,
): number => (setup.machineProfileId && maxTiltOf ? maxTiltOf(setup.machineProfileId) : 0)

/** A direction a setup states a feature from and does not reach. */
export interface Unreached {
  setup: DraftSetup
  direction: PlanDirection
}

/** Each direction each setup states a feature from and does not reach, with its tilt (`tilt`). */
export const unreachedWith = (
  setups: ReadonlyArray<DraftSetup>,
  tilt: (setup: DraftSetup) => number,
): Array<Unreached> =>
  setups.flatMap((setup) =>
    uniqueDirections(setup.features.map((feature) => featureDirection(setup, feature)))
      .filter((direction) => !setupReaches(setup, tilt(setup), direction))
      .map((direction) => ({ setup, direction })),
  )

/**
 * The validator of a whole draft's reach: each setup and each direction it states a feature from
 * that it does not reach (`setupReaches`) with its machine's tilt (`maxTiltOf`). None where every
 * feature is within reach. Nothing else checks a draft's reach as it is read (`parseDraftPlan`).
 */
export const outOfReach = (
  setups: ReadonlyArray<DraftSetup>,
  maxTiltOf?: MaxTiltOf,
): Array<Unreached> => unreachedWith(setups, (setup) => tiltOf(setup, maxTiltOf))

/**
 * Each feature each setup states from a direction it does not reach, keyed by where it is: its
 * setup, its direction, and a tag in any case, or — a feature of the setup's own — its place among
 * those of its own from that direction and out of reach, so editing one's regions keeps its key.
 */
const featuresUnreached = (
  setups: ReadonlyArray<DraftSetup>,
  maxTiltOf: MaxTiltOf | undefined,
): Array<Unreached & { key: string }> =>
  setups.flatMap((setup) => {
    const owned = new Map<string, number>()
    // An empty frame out of reach is keyed by its direction alone: a frame added or aimed there.
    const empty = framesOf(setup)
      .filter(
        (frame) =>
          frame.features.length === 0 &&
          !setupReaches(setup, tiltOf(setup, maxTiltOf), frame.direction),
      )
      .map(({ direction }) => ({
        setup,
        direction,
        key: `${JSON.stringify([setup.id, direction])}\nframe`,
      }))
    return [
      ...empty,
      ...setup.features.flatMap((feature) => {
        const direction = featureDirection(setup, feature)
        if (setupReaches(setup, tiltOf(setup, maxTiltOf), direction)) {
          return []
        }
        const way = JSON.stringify([setup.id, direction])
        const place = owned.get(way) ?? 0
        if (!isTagFeature(feature)) {
          owned.set(way, place + 1)
        }
        const which = isTagFeature(feature) ? `tag:${tagKey(feature.tag)}` : `own:${place}`
        return [{ setup, direction, key: `${way}\n${which}` }]
      }),
    ]
  })

/**
 * The features `after` states from a direction its setup does not reach (`setupReaches`, with each
 * machine's tilt) that `before` did not state so — in that setup, from that direction — each once
 * as `Unreached`, in draft order; and each empty frame so, which `outOfReach` never reads: it is
 * not sent. Feature by feature: one an edit puts out of reach counts though
 * another is out of reach there already, one left as it was does not, and a feature of a setup's
 * own made anew where none was is new while one whose regions are edited is not. What an edit to a
 * draft, or a save of one, may refuse; `outOfReach` is what may be sent.
 */
export const newlyOutOfReach = (
  before: ReadonlyArray<DraftSetup>,
  after: ReadonlyArray<DraftSetup>,
  maxTiltOf?: MaxTiltOf,
): Array<Unreached> => {
  const had = new Set(featuresUnreached(before, maxTiltOf).map((each) => each.key))
  return featuresUnreached(after, maxTiltOf)
    .filter((each) => !had.has(each.key))
    .map(({ setup, direction }) => ({ setup, direction }))
}

/** Each direction once, in the order first met. */
const uniqueDirections = (directions: ReadonlyArray<PlanDirection>): Array<PlanDirection> =>
  directions.filter(
    (each, at) => directions.findIndex((other) => sameDirection(other, each)) === at,
  )

/* ---------- Frames ---------- */

/** A frame of a 3+2 setup: one of its directions (`frames`), and the features cut from it. */
export interface DraftFrame {
  /** `frameIdOf` its setup and direction: the same while it keeps its direction. */
  id: string
  /** "Frame N", by its place in its setup. */
  name: string
  setupId: string
  direction: PlanDirection
  features: Array<DraftFeature>
}

/** A frame as an edit names it: its setup, and its direction. */
export interface FrameRef {
  setupId: string
  direction: PlanDirection
}

/**
 * A frame's id: its setup's id and its direction, as JSON. No setup id begins with `[`
 * (`parseDraftPlan`), so no frame id is a setup's, and none is another frame's.
 */
export const frameIdOf = (setupId: string, { x, y, z }: PlanDirection): string =>
  JSON.stringify([setupId, x, y, z])

/**
 * A 3+2 setup's frame directions in order: those it stores (`frames`) — or, stored before frames
 * were, its own direction where it has features there — then each other direction a feature names
 * that is not among them, in the order a feature first names it. A 3 axis setup has none.
 */
export const frameDirectionsOf = (
  setup: Pick<DraftSetup, 'process' | 'direction' | 'features' | 'frames'>,
): Array<PlanDirection> => {
  if (setup.process === '3axis') {
    return []
  }
  const named = setup.features.map((feature) => featureDirection(setup, feature))
  const stored =
    setup.frames ??
    named.filter((direction) => sameDirection(direction, setup.direction)).slice(0, 1)
  return uniqueDirections([...stored, ...named])
}

/** A setup with its frames stored as `frameDirectionsOf` reads them: none on a 3 axis setup. */
export const withFrames = (setup: DraftSetup): DraftSetup => {
  const { frames: was, ...rest } = setup
  if (setup.process === '3axis') {
    return was === undefined ? setup : rest
  }
  const frames = frameDirectionsOf(setup)
  return was &&
    was.length === frames.length &&
    was.every((each, at) => sameDirection(each, frames[at]!))
    ? setup
    : { ...rest, frames: frames.map(copyDirection) }
}

/**
 * A setup after an edit, its frames stored (`withFrames`): a frame that held features `before` and
 * holds none now goes with its last one. Only a frame added empty stays empty.
 */
export const reframed = (before: DraftSetup | undefined, after: DraftSetup): DraftSetup => {
  if (!before || after.process === '3axis') {
    return withFrames(after)
  }
  const held = framesOf(before).filter((frame) => frame.features.length > 0)
  const emptied = framesOf(after).filter(
    (frame) =>
      frame.features.length === 0 &&
      held.some((each) => sameDirection(each.direction, frame.direction)),
  )
  if (emptied.length === 0) {
    return withFrames(after)
  }
  const frames = frameDirectionsOf(after).filter(
    (direction) => !emptied.some((frame) => sameDirection(frame.direction, direction)),
  )
  return withFrames({ ...after, frames })
}

/**
 * A setup's frames, in order (`frameDirectionsOf`), each with the features cut from its direction —
 * none for an empty one — named "Frame N" by place. A 3 axis setup has none: its features are the
 * setup's.
 */
export const framesOf = (setup: DraftSetup): Array<DraftFrame> =>
  frameDirectionsOf(setup).map((direction, at) => ({
    id: frameIdOf(setup.id, direction),
    name: `Frame ${at + 1}`,
    setupId: setup.id,
    direction,
    features: setup.features.filter((feature) =>
      sameDirection(featureDirection(setup, feature), direction),
    ),
  }))

/**
 * The directions a setup states features from, as it is stated one direction at a time: its own
 * first, with or without features, then its frames' other directions that hold features, in frame
 * order (`framesOf`); an empty frame is never stated. A 3 axis setup's is its own alone.
 */
export const directionsOf = (setup: DraftSetup): Array<PlanDirection> => [
  setup.direction,
  ...framesOf(setup)
    .filter((frame) => frame.features.length > 0)
    .map((frame) => frame.direction)
    .filter((direction) => !sameDirection(direction, setup.direction)),
]

/* ---------- Reading the draft ---------- */

const copyLibrary = ({ kind, id }: CribLibrary): CribLibrary => ({ kind, id })

const copyGrip = ({ min, max }: ViseGrip): ViseGrip => ({ min, max })

/** A setup's vise grip, as a setup made from it carries it: none where it states none. */
const gripOf = (setup: Pick<DraftSetup, 'viseGrip'>): Pick<DraftSetup, 'viseGrip'> =>
  setup.viseGrip ? { viseGrip: copyGrip(setup.viseGrip) } : {}

/**
 * Whether Toolpath is sent a setup's machine with its tilt (`maxTiltDeg`): a 3+2 setup on a
 * machine. A 3 axis setup's machine goes without it, or Toolpath would tilt it on its own.
 */
export const sendsTilt = (setup: Pick<DraftSetup, 'machineProfileId' | 'process'>): boolean =>
  setup.process === '3+2' && setup.machineProfileId !== ''

/** What makes setups one after another one group: their settings, and whether a tilt is sent. */
export type GroupKey = SetupSettings & Pick<DraftSetup, 'process'>

/**
 * The grip a setup is held with, as the Engine groups setups by it: a vise setup's stated grip, else
 * Toolpath's own (`DEFAULT_VISE_GRIP_MM`); none held otherwise. A grip stated as the default's is
 * the same grip as none stated.
 */
export const gripHeld = (
  setup: Pick<DraftSetup, 'workholding' | 'viseGrip'>,
): Readonly<ViseGrip> | null =>
  setup.workholding === 'syntheticVise' ? (setup.viseGrip ?? DEFAULT_VISE_GRIP_MM) : null

/**
 * Whether two setups are sent the same settings: one machine, one crib (the same libraries in the
 * same order), one workholding, one grip held (`gripHeld`), and the machine's tilt with both or
 * neither (`sendsTilt`).
 */
const sameSettings = (a: GroupKey, b: GroupKey): boolean =>
  a.machineProfileId === b.machineProfileId &&
  a.workholding === b.workholding &&
  gripHeld(a)?.min === gripHeld(b)?.min &&
  gripHeld(a)?.max === gripHeld(b)?.max &&
  sendsTilt(a) === sendsTilt(b) &&
  a.toolCrib.length === b.toolCrib.length &&
  a.toolCrib.every((library, at) => {
    const other = b.toolCrib[at]!
    return library.kind === other.kind && library.id === other.id
  })

/**
 * The groups the Engine plans these setups in, in order: setups one after another sent the same
 * settings (`SetupSettings`, the grip held included: `gripHeld`, and the machine's tilt with both or neither:
 * `sendsTilt`) are one group, planned together. The Engine groups by the machine as sent, so a 3 axis setup and a 3+2
 * setup on one machine are two groups. No setups, no groups.
 */
export const setupGroupsOf = <T extends GroupKey>(setups: ReadonlyArray<T>): Array<Array<T>> => {
  const groups: Array<Array<T>> = []
  for (const setup of setups) {
    const last = groups.at(-1)
    if (last && sameSettings(last[0]!, setup)) {
      last.push(setup)
    } else {
      groups.push([setup])
    }
  }
  return groups
}

/** A setup or frame where it sits: the setup, and the frame where it is one. */
export interface Located {
  setup: DraftSetup
  frame: DraftFrame | null
}

/** The setup or frame (`frameIdOf`) with this id, where it sits. */
export const locate = (setups: ReadonlyArray<DraftSetup>, id: string): Located | undefined => {
  for (const setup of setups) {
    if (setup.id === id) {
      return { setup, frame: null }
    }
    const frame = framesOf(setup).find((each) => each.id === id)
    if (frame) {
      return { setup, frame }
    }
  }
  return undefined
}

/** Whether the plan holds fewer than `MAX_SETUPS` setups: another may be added. */
export const roomForSetup = (setups: ReadonlyArray<DraftSetup>): boolean =>
  setups.length < MAX_SETUPS

/**
 * The first limit a plan passes, as a refusal, or null where it keeps them all. The Engine's:
 * `MAX_SETUPS` setups, `MAX_CRIB_LIBRARIES` libraries in a crib, `MAX_FUSION_LIBRARIES` Fusion
 * libraries in all its cribs, and `MAX_FEATURES` features in a setup. This package's own:
 * `MAX_SETUP_GROUPS` groups (`setupGroupsOf`).
 */
export const limitPassed = (setups: ReadonlyArray<DraftSetup>): Refusal | null => {
  if (setups.length > MAX_SETUPS) {
    return { kind: 'tooManySetups', max: MAX_SETUPS }
  }
  if (setupGroupsOf(setups).length > MAX_SETUP_GROUPS) {
    return { kind: 'tooManyGroups', max: MAX_SETUP_GROUPS }
  }
  if (setups.some((setup) => setup.toolCrib.length > MAX_CRIB_LIBRARIES)) {
    return { kind: 'tooManyLibraries', max: MAX_CRIB_LIBRARIES }
  }
  const fusion = new Set(
    setups.flatMap((setup) =>
      setup.toolCrib.flatMap((library) => (library.kind === 'explicit' ? [library.id] : [])),
    ),
  )
  if (fusion.size > MAX_FUSION_LIBRARIES) {
    return { kind: 'tooManyFusionLibraries', max: MAX_FUSION_LIBRARIES }
  }
  return setups.some((setup) => setup.features.length > MAX_FEATURES)
    ? { kind: 'tooManyFeatures', max: MAX_FEATURES }
    : null
}

/** Every setup's id. */
export const idsOf = (setups: ReadonlyArray<DraftSetup>): Set<string> =>
  new Set(setups.map((setup) => setup.id))

/** Every pair of setups in one group held in one direction, each pair in draft order. */
const twinsIn = (setups: ReadonlyArray<DraftSetup>): Array<[DraftSetup, DraftSetup]> =>
  setupGroupsOf(setups).flatMap((members) =>
    members.flatMap((setup, at) =>
      members
        .slice(at + 1)
        .filter((other) => sameDirection(other.direction, setup.direction))
        .map((other): [DraftSetup, DraftSetup] => [setup, other]),
    ),
  )

/** Two setups of one group held in one direction, or none. */
export const directionTwice = (
  setups: ReadonlyArray<DraftSetup>,
): [DraftSetup, DraftSetup] | undefined => twinsIn(setups)[0]

/** Two setups held one way in one group after an edit where they were not before, or none. */
export const newDirectionTwice = (
  before: ReadonlyArray<DraftSetup>,
  after: ReadonlyArray<DraftSetup>,
): [DraftSetup, DraftSetup] | undefined => {
  const key = ([a, b]: [DraftSetup, DraftSetup]) => `${a.id}\n${b.id}`
  const had = new Set(twinsIn(before).map(key))
  return twinsIn(after).find((pair) => !had.has(key(pair)))
}

/* ---------- Names ---------- */

/** A word as a RegExp matches it: each character taken as itself. */
const escaped = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A new name: "<word> N", one past the highest N any of `names` is called so. */
export const nextName = (names: ReadonlyArray<string>, word: string): string => {
  const numbered = new RegExp(`^${escaped(word)} (\\d+)$`)
  const highest = Math.max(0, ...names.map((name) => Number(numbered.exec(name)?.[1] ?? 0)))
  return `${word} ${highest + 1}`
}

const setupNames = (setups: ReadonlyArray<DraftSetup>): Array<string> =>
  setups.map((setup) => setup.name)

/* ---------- Reading a stored draft ---------- */

/**
 * Why a draft's plan as sent to be saved can't be read (`parseDraftPlan`), as a kind for the app
 * to word:
 *
 * - `notAPlan`: not a `mayAddSetups` of true or false and a list of setups.
 * - `tooManyGroups`, `tooManySetups`: more than `max` groups (`setupGroupsOf`), or setups.
 * - `badId`: a setup that is not an object, has no id of its own, one beginning `[`, or no name.
 * - `setupFields`: a setup's machine that is not a profile id (empty for none chosen), or a crib
 *   that is not at most sixteen libraries each its kind and id, none listed twice.
 * - `setupDirection`, `setupProcess`, `setupWorkholding`: a setup's direction that is not three
 *   numbers, a process not 3 axis or 3+2, or a workholding the Engine does not name.
 * - `tiltOnVacuumTable`: a 3+2 setup on a vacuum table, which tilts no setup.
 * - `setupViseGrip`: a vise grip on a setup not held in a vise, or one that is not finite numbers
 *   `0 < min <= max` (`isViseGrip`).
 * - `notFeatures`: a setup's features that are not a list of at most `MAX_FEATURES`, each a feature
 *   tag or one of its own.
 * - `notCustomFeatures`: a feature of its own that is not a list of the part's regions with the
 *   `preparationId` of the analysis that numbered them.
 * - `featureDirection`: a feature's direction that is not three numbers, or another than its 3
 *   axis setup's.
 * - `assignedTwice`: a feature stated in more than one setup.
 * - `directionTwice`: two setups of one group held in one direction.
 * - `setupFrames`: frames on a 3 axis setup, or a 3+2 setup's frames not each a direction once, or
 *   missing one of its features' directions.
 * - `oldDraft`: a draft stored in an earlier shape that its own rules could not read
 *   (`upgradeDraft`).
 */
export type DraftInvalid =
  | { kind: 'notAPlan' }
  | { kind: 'tooManyGroups'; max: number }
  | { kind: 'tooManySetups'; max: number }
  | { kind: 'badId' }
  | { kind: 'setupFields' }
  | { kind: 'setupDirection' }
  | { kind: 'setupProcess' }
  | { kind: 'setupWorkholding' }
  | { kind: 'tiltOnVacuumTable' }
  | { kind: 'setupViseGrip' }
  | { kind: 'notFeatures' }
  | { kind: 'notCustomFeatures' }
  | { kind: 'featureDirection' }
  | { kind: 'assignedTwice' }
  | { kind: 'directionTwice' }
  | { kind: 'setupFrames' }
  | { kind: 'oldDraft' }

/** A draft that can't be read, and why. */
interface Invalid {
  invalid: DraftInvalid
}

const invalid = (why: DraftInvalid): Invalid => ({ invalid: why })

export const isInvalid = (value: unknown): value is Invalid =>
  typeof value === 'object' && value !== null && 'invalid' in value

/** What reading a draft has met so far: the ids and tags taken, and names given. */
interface Seen {
  ids: Set<string>
  tags: Set<string>
  names: Array<string>
}

/**
 * A draft's plan as sent to be saved, checked — or why not: every field there, ids unique, every
 * tag stated once, the limits kept (`limitPassed`), and each direction held once a group.
 * A feature's direction equal to its setup's is stored as none. Names are trimmed and cut to
 * `MAX_NAME`; a blank one is named as a new one is (`nextName`). A 3+2 setup's frames are checked,
 * and read from its features where it was stored before frames were (`parseFrames`). Anything else
 * stored is dropped without a word. Reach is not checked here: it needs each machine's tilt (`outOfReach`).
 */
export const parseDraftPlan = (value: unknown): DraftPlan | Invalid => {
  const { mayAddSetups, setups } = (value ?? {}) as Record<string, unknown>
  if (typeof mayAddSetups !== 'boolean' || !Array.isArray(setups)) {
    return invalid({ kind: 'notAPlan' })
  }
  if (setups.length > MAX_SETUPS) {
    return invalid({ kind: 'tooManySetups', max: MAX_SETUPS })
  }
  const seen: Seen = { ids: new Set(), tags: new Set(), names: [] }
  const parsed = parseEach(setups, (entry) => parseSetup(entry, seen))
  if (isInvalid(parsed)) {
    return parsed
  }
  // Libraries and features were held to their limits as each was read.
  const passed = limitPassed(parsed)
  if (passed?.kind === 'tooManyGroups') {
    return invalid(passed)
  }
  return directionTwice(parsed)
    ? invalid({ kind: 'directionTwice' })
    : { mayAddSetups, setups: parsed }
}

/** Each entry read in turn — or the first reason one can't be. */
const parseEach = <T>(
  entries: ReadonlyArray<unknown>,
  parse: (entry: unknown) => T | Invalid,
): Array<T> | Invalid => {
  const parsed: Array<T> = []
  for (const entry of entries) {
    const each = parse(entry)
    if (isInvalid(each)) {
      return each
    }
    parsed.push(each)
  }
  return parsed
}

const parseSetup = (entry: unknown, seen: Seen): DraftSetup | Invalid => {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    return invalid({ kind: 'badId' })
  }
  const stored = entry as Record<string, unknown>
  const { id, name, machineProfileId, toolCrib, direction, process, workholding, viseGrip } = stored
  if (
    typeof id !== 'string' ||
    !id ||
    id.startsWith('[') ||
    seen.ids.has(id) ||
    typeof name !== 'string'
  ) {
    return invalid({ kind: 'badId' })
  }
  seen.ids.add(id)
  const kept = name.trim().slice(0, MAX_NAME) || nextName(seen.names, 'Setup')
  seen.names.push(kept)
  if (typeof machineProfileId !== 'string' || !isCrib(toolCrib)) {
    return invalid({ kind: 'setupFields' })
  }
  if (!isDirection(direction)) {
    return invalid({ kind: 'setupDirection' })
  }
  if (!(SETUP_PROCESSES as ReadonlyArray<unknown>).includes(process)) {
    return invalid({ kind: 'setupProcess' })
  }
  if (!isWorkholding(workholding)) {
    return invalid({ kind: 'setupWorkholding' })
  }
  if (process === '3+2' && workholding === 'vacuumTable') {
    return invalid({ kind: 'tiltOnVacuumTable' })
  }
  if (viseGrip !== undefined && (workholding !== 'syntheticVise' || !isViseGrip(viseGrip))) {
    return invalid({ kind: 'setupViseGrip' })
  }
  const setup: DraftSetup = {
    id,
    name: kept,
    machineProfileId,
    toolCrib: toolCrib.map(copyLibrary),
    workholding,
    ...(isViseGrip(viseGrip) ? { viseGrip: copyGrip(viseGrip) } : {}),
    process: process as SetupProcess,
    direction: copyDirection(direction),
    features: [],
  }
  const features = parseFeatures(stored.features, setup, seen)
  return isInvalid(features) ? features : parseFrames(stored.frames, { ...setup, features })
}

/**
 * A setup with its frames as stored — or, a 3+2 setup stored before frames were, read from its
 * features (`withFrames`) — or why not: frames on a 3 axis setup, a frame not a direction or named
 * twice, or a feature's direction none of them.
 */
const parseFrames = (value: unknown, setup: DraftSetup): DraftSetup | Invalid => {
  if (value === undefined) {
    return withFrames(setup)
  }
  const frames = parseDirections(value)
  if (
    setup.process === '3axis' ||
    !frames ||
    uniqueDirections(frames).length !== frames.length ||
    !setup.features.every((feature) =>
      frames.some((frame) => sameDirection(frame, featureDirection(setup, feature))),
    )
  ) {
    return invalid({ kind: 'setupFrames' })
  }
  return { ...setup, frames }
}

/**
 * A setup's features, each tag once in the draft and each direction its setup can state — or why
 * not. Marks the tags taken in `seen`.
 */
const parseFeatures = (
  value: unknown,
  setup: DraftSetup,
  seen: Seen,
): Array<DraftFeature> | Invalid => {
  if (!Array.isArray(value) || value.length > MAX_FEATURES) {
    return invalid({ kind: 'notFeatures' })
  }
  const own = new Set<string>()
  const parsed = parseEach(value, (entry): DraftFeature | null | Invalid => {
    const { tag, custom, direction } = (entry ?? {}) as Record<string, unknown>
    if (direction !== undefined && !isDirection(direction)) {
      return invalid({ kind: 'featureDirection' })
    }
    if (direction && setup.process === '3axis' && !sameDirection(direction, setup.direction)) {
      return invalid({ kind: 'featureDirection' })
    }
    if (typeof tag === 'string' && FEATURE_TAG.test(tag) && custom === undefined) {
      if (own.has(tag)) {
        return null
      }
      if (seen.tags.has(tag)) {
        return invalid({ kind: 'assignedTwice' })
      }
      own.add(tag)
      return featureIn(setup, { tag }, direction)
    }
    if (tag !== undefined || custom === undefined) {
      return invalid({ kind: 'notFeatures' })
    }
    const read = parseCustom(custom)
    return isInvalid(read) ? read : featureIn(setup, { custom: read }, direction)
  })
  if (isInvalid(parsed)) {
    return parsed
  }
  own.forEach((tag) => seen.tags.add(tag))
  return parsed.filter((feature): feature is DraftFeature => feature !== null)
}

/** Whether a value is a list of libraries, each its kind and an id, none listed twice. */
const isLibraries = (value: unknown): value is Array<CribLibrary> =>
  Array.isArray(value) &&
  value.every((entry) => {
    const { kind, id } = (entry ?? {}) as Record<string, unknown>
    return (kind === 'implicit' || kind === 'explicit') && typeof id === 'string' && id.length > 0
  }) &&
  new Set(value.map(({ kind, id }: CribLibrary) => `${kind}\n${id}`)).size === value.length

/** Whether a value is a setup's crib: at most sixteen libraries, each its kind and an id, once. */
const isCrib = (value: unknown): value is Array<CribLibrary> =>
  isLibraries(value) && value.length <= MAX_CRIB_LIBRARIES

/** A preparationId as the Engine serves it, and a feature type as it spells one. */
const PREPARATION_ID = /^(0|[1-9a-f][0-9a-f]{0,15})$/
const FEATURE_TYPE = /^[a-z][a-z0-9_]{0,63}$/

/**
 * A feature of a setup's own as stored: its region indices, no more than a whole plan spec may
 * hold (the spec stated is bounded as a whole: `planSpecOf`), the analysis that numbered them and
 * the type a plan read them as — or why not.
 */
const parseCustom = (value: unknown): CustomFeature | Invalid => {
  const { regions, preparationId, featureType } = (value ?? {}) as Record<string, unknown>
  if (
    !Array.isArray(regions) ||
    regions.length === 0 ||
    regions.length > MAX_SPEC_REGIONS ||
    !regions.every(
      (region) => Number.isInteger(region) && region >= 0 && region <= MAX_REGION_INDEX,
    ) ||
    typeof preparationId !== 'string' ||
    !PREPARATION_ID.test(preparationId) ||
    !matchesIfThere(featureType, FEATURE_TYPE)
  ) {
    return invalid({ kind: 'notCustomFeatures' })
  }
  return {
    regions: [...new Set(regions as Array<number>)].sort((a, b) => a - b),
    preparationId,
    ...(featureType ? { featureType: featureType as string } : {}),
  }
}

/** Whether a field is absent, or a string of this pattern. */
const matchesIfThere = (value: unknown, pattern: RegExp): boolean =>
  value === undefined || (typeof value === 'string' && pattern.test(value))

/** A feature's tag as stored: lower-case hex. */
const FEATURE_TAG = /^[0-9a-f]{1,16}$/

/* ---------- Edits ---------- */

/** What changing the plan did, or why it could not be done. */
export type Edited = Array<DraftSetup> | Refused

const refuse = (refused: Refusal): Refused => ({ refused })

const withSetup = (
  setups: ReadonlyArray<DraftSetup>,
  id: string,
  change: (setup: DraftSetup) => DraftSetup,
): Array<DraftSetup> => setups.map((setup) => (setup.id === id ? change(setup) : setup))

/** A list with `item` put at `index`, clamped to its ends. */
const insertAt = <T>(list: ReadonlyArray<T>, item: T, index: number): Array<T> => {
  const next = [...list]
  next.splice(Math.max(0, Math.min(list.length, index)), 0, item)
  return next
}

/** What `addedSetup` adds, and where. */
export interface AddSetupOptions {
  direction: PlanDirection
  /** The new setup's id. */
  id: string
  /** Its place among the setups, clamped to their ends; absent, last. */
  index?: number
  defaults: DraftDefaults
}

/**
 * A setup held in `direction`, stating nothing, at its place — or why not: the place is not a
 * whole one. It copies the machine, crib, workholding and process of the setup before it, never its
 * vise grip; first, it takes them from the defaults (3 axis on a vacuum table). The
 * limits (`limitPassed`) and a direction its group holds already are refused by
 * `applyDraftAction`, as any edit's are.
 */
export const addedSetup = (
  setups: ReadonlyArray<DraftSetup>,
  { direction, id, index = setups.length, defaults }: AddSetupOptions,
): Edited => {
  if (!Number.isInteger(index)) {
    return refuse({ kind: 'notWholeMove' })
  }
  const place = Math.max(0, Math.min(setups.length, index))
  const above = setups[place - 1] ?? defaults
  const setup: DraftSetup = {
    id,
    name: nextName(setupNames(setups), 'Setup'),
    machineProfileId: above.machineProfileId,
    toolCrib: above.toolCrib.map(copyLibrary),
    workholding: above.workholding,
    process: above.workholding === 'vacuumTable' ? '3axis' : above.process,
    direction: copyDirection(direction),
    features: [],
  }
  return insertAt(setups, setup, place)
}

/** A setup renamed: trimmed and cut to `MAX_NAME`; blank, the name stays. */
export const rename = (setups: ReadonlyArray<DraftSetup>, id: string, name: string): Edited => {
  const setup = setupById(setups, id)
  if ('refused' in setup) {
    return setup
  }
  return typeof name === 'string'
    ? withSetup(setups, id, (each) => ({
        ...each,
        name: name.trim().slice(0, MAX_NAME) || each.name,
      }))
    : refuse(NOT_AN_ACTION)
}

/** An assignment of the person's: the feature, and the setup it is stated in. */
export interface AssignedFeature {
  tag: string
  setupId: string
}

/**
 * The draft with `features` let go (`unassignFeature`), then what `ids` names taken out: a setup
 * with everything in it, or a frame (`frameIdOf`) with its features. A frame that loses its last
 * feature goes with it (`reframed`). Those gone already are passed
 * over. The tree's Remove, and what Auto plan takes back of Toolpath's plan.
 */
export const removeFromPlan = (
  setups: ReadonlyArray<DraftSetup>,
  { features, ids }: { features: ReadonlyArray<AssignedFeature>; ids: ReadonlyArray<string> },
): Array<DraftSetup> => {
  const gone = new Set(ids)
  return features
    .reduce((all, each) => unassignFeature(all, each.setupId, each.tag), [...setups])
    .filter((setup) => !gone.has(setup.id))
    .map((setup) => {
      const way = (direction: PlanDirection) => !gone.has(frameIdOf(setup.id, direction))
      const kept = setup.features.filter((feature) => way(featureDirection(setup, feature)))
      const frames = frameDirectionsOf(setup)
      const before = setups.find((each) => each.id === setup.id)
      return kept.length === setup.features.length && frames.every(way) && setup === before
        ? setup
        : reframed(before, { ...setup, features: kept, frames: frames.filter(way) })
    })
}

/**
 * A setup moved to a whole place among the others, with everything in it, or why not. A setup
 * moved can join or leave a group, which `applyDraftAction` refuses where it puts a direction twice
 * in one.
 */
export const move = (setups: ReadonlyArray<DraftSetup>, id: string, index: number): Edited => {
  const setup = setupById(setups, id)
  if ('refused' in setup) {
    return setup
  }
  if (!Number.isInteger(index)) {
    return refuse({ kind: 'notWholeMove' })
  }
  return insertAt(
    setups.filter((each) => each.id !== id),
    setup,
    index,
  )
}

/** A setup moved `by` whole places among the others, clamped to the ends. */
export const moveWithin = (setups: ReadonlyArray<DraftSetup>, id: string, by: number): Edited => {
  const from = setups.findIndex((setup) => setup.id === id)
  if (from < 0) {
    return refuse(GONE)
  }
  if (!Number.isInteger(by)) {
    return refuse({ kind: 'notWholeMove' })
  }
  return move(setups, id, Math.max(0, Math.min(setups.length - 1, from + by)))
}

/** A setup by its id, or why not. */
const setupById = (setups: ReadonlyArray<DraftSetup>, id: string): DraftSetup | Refused =>
  setups.find((setup) => setup.id === id) ?? refuse(GONE)

/**
 * A setup's machine set, given the processes it runs (`supported`) — or why not: it can't run the
 * setup's process (`machineLacksProcess`). An empty `machineProfileId` clears it: no machine yet,
 * which refuses no process. A tilt that no longer reaches its features, and a group joined that
 * holds a direction twice, are refused by `applyDraftAction`.
 */
export const setMachine = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  machineProfileId: string,
  supported: ReadonlyArray<MachineProcess>,
): Edited => {
  const setup = setupById(setups, setupId)
  if ('refused' in setup) {
    return setup
  }
  if (typeof machineProfileId !== 'string' || !Array.isArray(supported)) {
    return refuse(NOT_AN_ACTION)
  }
  if (machineProfileId && !supported.includes(setup.process)) {
    return refuse({ kind: 'machineLacksProcess', process: setup.process })
  }
  return withSetup(setups, setupId, (each) => ({ ...each, machineProfileId }))
}

/**
 * A setup's tool crib set — or why not: not a list of libraries, or one listing a library twice
 * (`notAnAction`). More than `MAX_CRIB_LIBRARIES` libraries, or a group joined that holds a
 * direction twice, are refused by `applyDraftAction`.
 */
export const setToolCrib = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  toolCrib: ReadonlyArray<CribLibrary>,
): Edited => {
  const setup = setupById(setups, setupId)
  if ('refused' in setup) {
    return setup
  }
  return isLibraries(toolCrib)
    ? withSetup(setups, setupId, (each) => ({ ...each, toolCrib: toolCrib.map(copyLibrary) }))
    : refuse(NOT_AN_ACTION)
}

/** Whether any of a setup's features is cut from another direction than its own. */
const tilted = (setup: DraftSetup): boolean =>
  setup.features.some(
    (feature) => !sameDirection(featureDirection(setup, feature), setup.direction),
  )

/** A setup held another way: its vise grip let go, unless it is still held in a vise. */
const heldBy = (setup: DraftSetup, workholding: Workholding): DraftSetup => {
  const { viseGrip: _grip, ...rest } = setup
  return workholding === 'syntheticVise' ? { ...setup, workholding } : { ...rest, workholding }
}

/**
 * A setup's workholding set, given the processes its machine runs (`supported`) — or why not: a
 * vacuum table under a setup with features cut from other directions (`tiltedFeatures`), which it
 * can't tilt to, or under a setup whose machine runs no 3 axis (`machineLacksProcess`). A 3+2 setup
 * with none put on a vacuum table is made 3 axis. Held other than in a vise, its vise grip goes.
 */
export const setWorkholding = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  workholding: Workholding,
  supported: ReadonlyArray<MachineProcess>,
): Edited => {
  const setup = setupById(setups, setupId)
  if ('refused' in setup) {
    return setup
  }
  if (!isWorkholding(workholding) || !Array.isArray(supported)) {
    return refuse(NOT_AN_ACTION)
  }
  if (workholding !== 'vacuumTable') {
    return withSetup(setups, setupId, (each) => heldBy(each, workholding))
  }
  if (tilted(setup)) {
    return refuse({ kind: 'tiltedFeatures', setup: draftRef(setup) })
  }
  if (setup.machineProfileId && !supported.includes('3axis')) {
    return refuse({ kind: 'machineLacksProcess', process: '3axis' })
  }
  return withSetup(setups, setupId, (each) => ({ ...heldBy(each, workholding), process: '3axis' }))
}

/**
 * A setup's vise grip stated — or why not: not finite numbers `0 < min <= max` (`isViseGrip`), or
 * a setup not held in a vise (`notAnAction`). A group joined or split is checked by
 * `applyDraftAction`, as for any setting.
 */
export const setViseGrip = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  viseGrip: ViseGrip,
): Edited => {
  const setup = setupById(setups, setupId)
  if ('refused' in setup) {
    return setup
  }
  return isViseGrip(viseGrip) && setup.workholding === 'syntheticVise'
    ? withSetup(setups, setupId, (each) => ({ ...each, viseGrip: copyGrip(viseGrip) }))
    : refuse(NOT_AN_ACTION)
}

/**
 * A setup's process set, given the processes its machine runs (`supported`) — or why not: the
 * machine can't run it (`processNotOnMachine`); 3+2 on a vacuum table (`tiltOnVacuumTable`); 3 axis
 * while a feature is cut from another direction than the setup's (`tiltedFeatures`).
 */
export const setProcess = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  process: SetupProcess,
  supported: ReadonlyArray<MachineProcess>,
): Edited => {
  const setup = setupById(setups, setupId)
  if ('refused' in setup) {
    return setup
  }
  if (!SETUP_PROCESSES.includes(process) || !Array.isArray(supported)) {
    return refuse(NOT_AN_ACTION)
  }
  if (!supported.includes(process)) {
    return refuse({ kind: 'processNotOnMachine', process })
  }
  if (process === '3+2' && setup.workholding === 'vacuumTable') {
    return refuse({ kind: 'tiltOnVacuumTable', setup: draftRef(setup) })
  }
  if (process === '3axis' && tilted(setup)) {
    return refuse({ kind: 'tiltedFeatures', setup: draftRef(setup) })
  }
  return withSetup(setups, setupId, (each) => ({ ...each, process }))
}

/**
 * A setup's direction (its workholding orientation) set. A 3 axis setup's features turn with it. A
 * 3+2 setup's keep the directions they were cut from: those that had the setup's own now name it,
 * and one the new direction does not reach is refused by `applyDraftAction` (`beyondTilt`).
 */
export const setDirection = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  direction: PlanDirection,
): Edited => {
  const setup = setupById(setups, setupId)
  if ('refused' in setup) {
    return setup
  }
  if (!isDirection(direction)) {
    return refuse(NOT_AN_ACTION)
  }
  const turned = { ...setup, direction: copyDirection(direction) }
  return withSetup(setups, setupId, () =>
    setup.process === '3axis'
      ? turned
      : withFrames({
          ...turned,
          features: setup.features.map((feature) =>
            featureIn(turned, feature, featureDirection(setup, feature)),
          ),
        }),
  )
}

/* ---------- Toolpath's plan as constraints ---------- */

/** A setup of Toolpath's plan, as `setupsFromPlan` and `planFromResults` read it. */
export interface PlannedSetup {
  /**
   * Its directions, each with the features planned from it: the plan's own statement of the setup
   * (`setupPlan`), or a 3+2 setup's frames. The first is the one it is held in, unless it was
   * planned from a 3+2 setup, which is held as that setup is.
   */
  orientations: ReadonlyArray<{
    direction: PlanDirection
    /** The features planned from it, where the plan was served with its orientations. */
    features?: ReadonlyArray<{ tag: string }>
  }>
  /**
   * Every feature the setup takes, each once, marked where no pass cuts it, with the direction its
   * feature is read from in the plan (`ResultsFeatureRow.direction`): a 3+2 setup's tilts are read
   * from these, as its orientations list only the direction it is held in.
   */
  rows?: ReadonlyArray<{ tag: string; mark?: string | false; direction?: PlanDirection }>
  /** Its passes, each with the features it cuts. Not read here: a feature's direction is its own. */
  actions?: ReadonlyArray<{ featureTags: ReadonlyArray<string>; direction?: PlanDirection | null }>
  /** The draft's setup it was planned from, by its place (`statedSetup`); absent for one Toolpath added. */
  statedSetup?: number | null
  /** How the setup holds the part; absent, as the defaults say. */
  workholding?: Workholding | null
}

/**
 * What a plan was made from: the setups sent, and the machine and crib a plan of none was made with
 * (the part's own, say).
 */
export interface PlanMadeFrom {
  setups: ReadonlyArray<DraftSetup>
  own: Pick<DraftDefaults, 'machineProfileId' | 'toolCrib'>
}

/** Each setup's group's place (`setupGroupsOf`), by the setup's place. */
const groupIndexes = (setups: ReadonlyArray<DraftSetup>): Array<number> =>
  setupGroupsOf(setups).flatMap((members, group) => members.map(() => group))

/**
 * The settings a setup of Toolpath's plan was planned with, as `from` states them, and the group it
 * was planned in: its stated setup's (`statedSetup`), else — one Toolpath added — the last setup's,
 * as Toolpath gives it; with none sent, `from`'s own, held as the plan says.
 */
const plannedWith = (
  from: PlanMadeFrom,
  groups: ReadonlyArray<number>,
  workholding: Workholding,
  setup: PlannedSetup,
): SetupSettings & { group: number } => {
  const at = typeof setup.statedSetup === 'number' ? setup.statedSetup : from.setups.length - 1
  const placed = from.setups[at] ?? from.setups.at(-1)
  return placed
    ? {
        machineProfileId: placed.machineProfileId,
        toolCrib: placed.toolCrib,
        workholding: placed.workholding,
        ...gripOf(placed),
        group: groups[from.setups.indexOf(placed)]!,
      }
    : {
        machineProfileId: from.own.machineProfileId,
        toolCrib: [...from.own.toolCrib],
        workholding: setup.workholding ?? workholding,
        group: 0,
      }
}

/**
 * The way a setup of Toolpath's plan is held where it was planned from a 3+2 setup
 * (`statedSetup`): that setup's, whichever of its frames its orientations list first. Undefined for
 * any other: it is held in its first direction.
 */
const statedHold = (from: PlanMadeFrom, setup: PlannedSetup): PlanDirection | undefined => {
  const placed = typeof setup.statedSetup === 'number' ? from.setups[setup.statedSetup] : undefined
  return placed?.process === '3+2' ? placed.direction : undefined
}

/** What stating Toolpath's plan carries from setup to setup. */
interface Stating {
  setups: Array<DraftSetup>
  newId: () => string
  /** Whether features are assigned where they were planned. */
  assignments: boolean
  /** The features assigned so far, by lower-case tag. */
  assigned: Set<string>
  /** The group of the plan the setup being stated was planned in, and each stated setup's. */
  group: number
  groupOf: Map<string, number>
  /** The first direction passed over because groups of the plan were stated as one, if any. */
  joined: Refusal | null
  maxTiltOf: MaxTiltOf | undefined
  processesOf: ProcessesOf | undefined
}

/** Toolpath's plan stated as setups (`statedFrom`), and the first of its groups that join. */
export interface StatedPlan {
  setups: Array<DraftSetup>
  /**
   * `directionsJoined` where a setup is passed over because the group it would join, two of the
   * plan's groups stated one after another with one machine, crib and workholding, holds its
   * direction already: the setup held that way, and the one passed over. Null where none is.
   */
  joined: Refusal | null
}

/**
 * Toolpath's plan stated as setups: one per planned setup, in its order, with the machine, crib,
 * workholding and vise grip it was planned with (`from`, read by `plannedWith`), held in its first
 * direction, or as the 3+2 setup it was planned from is held (`statedHold`) — 3+2 where a feature it machines is read from another direction, or its orientations
 * list more, and its machine tilts (`maxTiltOf`), or its machine runs no 3 axis (`processesOf`),
 * else 3 axis. With `assignments`, every feature is
 * stated where it was planned — once, in the first setup listing it, in the order listed — from its
 * own direction in the plan (its row's `direction`, never a pass's), else the direction of the
 * orientation listing it, where the setup reaches it; a feature nothing machines, or read from a
 * direction the setup does not reach, stays open. A setup whose group holds its direction already
 * is passed over — groups as the stated setups make them, so two of the plan's groups that come to
 * stand one after another with one machine, crib and workholding are one, and `joined` says where
 * that passes one over — and so is a setup that would pass the limits (`limitPassed`).
 * Names are "Setup N".
 */
export const statedFrom = (
  planned: ReadonlyArray<PlannedSetup>,
  newId: () => string,
  assignments: boolean,
  defaults: DraftDefaults,
  from: PlanMadeFrom,
  maxTiltOf?: MaxTiltOf,
  processesOf?: ProcessesOf,
): StatedPlan => {
  const stating: Stating = {
    setups: [],
    newId,
    assignments,
    assigned: new Set(),
    group: 0,
    groupOf: new Map(),
    joined: null,
    maxTiltOf,
    processesOf,
  }
  const groups = groupIndexes(from.setups)
  for (const setup of planned) {
    const { group, ...settings } = plannedWith(from, groups, defaults.workholding, setup)
    stating.group = group
    const stated = stateSetup(stating, settings, setup, statedHold(from, setup))
    if (stated) {
      stating.setups.push(stated)
      stating.groupOf.set(stated.id, group)
    }
  }
  return { setups: stating.setups, joined: stating.joined }
}

/** The setups of the last group of `setups`, where a setup `like` would be in it; else none. */
const lastGroupOf = (setups: ReadonlyArray<DraftSetup>, like: GroupKey): Array<DraftSetup> => {
  const group: Array<DraftSetup> = []
  for (const setup of [...setups].reverse()) {
    if (!sameSettings(setup, like)) {
      break
    }
    group.push(setup)
  }
  return group
}

/**
 * One planned setup stated last, with `settings`, held in its first direction — or null, where its
 * group holds that direction already or it would pass the limits. States the features it
 * takes. Where its group holds its direction from another of the plan's groups, says so in
 * `stating.joined`, unless something did before.
 */
const stateSetup = (
  stating: Stating,
  settings: SetupSettings,
  setup: PlannedSetup,
  /** The way it is held, where its stated setup says (`statedHold`); else its first direction. */
  hold: PlanDirection | undefined,
): DraftSetup | null => {
  const directions = setup.orientations.map((orientation) => orientation.direction)
  const [planned] = directions
  if (!planned) {
    return null
  }
  const first = hold ?? planned
  const notMachined = notMachinedIn(setup)
  // Its tilts: what the features it machines are read from, and what else its orientations list.
  const rest = [
    ...directions,
    ...(setup.rows ?? []).flatMap((row) =>
      row.direction && !notMachined.has(row.tag.toLowerCase()) ? [row.direction] : [],
    ),
  ]
  const tilt = tiltOf(settings, stating.maxTiltOf)
  const turns = rest.some((direction) => !sameDirection(direction, first))
  const held = {
    machineProfileId: settings.machineProfileId,
    toolCrib: settings.toolCrib.map(copyLibrary),
    workholding: settings.workholding,
    ...gripOf(settings),
    process:
      settings.workholding !== 'vacuumTable' &&
      ((turns && tilt > 0) || runsNoThreeAxis(settings, stating.processesOf))
        ? ('3+2' as const)
        : ('3axis' as const),
  }
  const taken = lastGroupOf(stating.setups, held).find((each) =>
    sameDirection(each.direction, first),
  )
  const name = nextName(setupNames(stating.setups), 'Setup')
  if (taken) {
    if (!stating.joined && stating.groupOf.get(taken.id) !== stating.group) {
      stating.joined = {
        kind: 'directionsJoined',
        setup: draftRef(taken),
        other: { id: stating.newId(), name },
      }
    }
    return null
  }
  const stated: DraftSetup = {
    id: stating.newId(),
    name,
    ...held,
    direction: first,
    features: [],
  }
  if (limitPassed([...stating.setups, stated])) {
    return null
  }
  const claimed = claimsOf(setup, first)
  const take = (tags: ReadonlyArray<string>) => takeAssignments(stating, notMachined, tags)
  // Each further direction's features, then the setup's own and the rows no orientation lists. A
  // direction the setup does not reach leaves its features open.
  const further = uniqueDirections(rest)
    .filter((direction) => !sameDirection(direction, first))
    .filter((direction) => setupReaches(stated, tilt, direction))
    .map((direction) => ({ direction, tags: take(claimedFrom(claimed, direction)) }))
  const own = take(claimedFrom(claimed, first))
  return {
    ...stated,
    features: [
      ...own.map((tag) => ({ tag })),
      ...further.flatMap(({ direction, tags }) =>
        tags.map((tag) => featureIn(stated, { tag }, direction)),
      ),
    ],
  }
}

/** The features a planned setup marks as cut by no pass, by lower-case tag. */
const notMachinedIn = (setup: PlannedSetup): Set<string> =>
  new Set(
    (setup.rows ?? [])
      .filter((row) => row.mark === 'notMachined')
      .map((row) => row.tag.toLowerCase()),
  )

/**
 * The features to assign among `tags`, in order: machined, and not assigned yet. Each is added to
 * `stating.assigned`. None without assignments.
 */
const takeAssignments = (
  stating: Stating,
  notMachined: ReadonlySet<string>,
  tags: ReadonlyArray<string>,
): Array<string> => {
  if (!stating.assignments) {
    return []
  }
  const taken: Array<string> = []
  for (const tag of tags) {
    const key = tag.toLowerCase()
    if (!notMachined.has(key) && !stating.assigned.has(key)) {
      stating.assigned.add(key)
      taken.push(tag)
    }
  }
  return taken
}

/** A feature a planned setup lists, as it spells it, and the direction it is read from. */
interface Claim {
  tag: string
  direction: PlanDirection
}

/**
 * Each feature a planned setup lists, by lower-case tag, in the order its orientations list them,
 * then its rows: from its own direction (its row's), else that of the orientation listing it, else
 * the setup's (`first`).
 */
const claimsOf = (setup: PlannedSetup, first: PlanDirection): Map<string, Claim> => {
  const rows = new Map((setup.rows ?? []).map((row) => [row.tag.toLowerCase(), row]))
  const listed = [
    ...setup.orientations.flatMap((orientation) =>
      (orientation.features ?? []).map(({ tag }) => ({ tag, listedFrom: orientation.direction })),
    ),
    ...(setup.rows ?? []).map(({ tag }) => ({ tag, listedFrom: first })),
  ]
  const claimed = new Map<string, Claim>()
  for (const { tag, listedFrom } of listed) {
    const key = tag.toLowerCase()
    if (!claimed.has(key)) {
      claimed.set(key, { tag, direction: rows.get(key)?.direction ?? listedFrom })
    }
  }
  return claimed
}

/** The features claimed by the orientation facing this direction, in the order listed. */
const claimedFrom = (
  claimed: ReadonlyMap<string, Claim>,
  direction: PlanDirection,
): Array<string> =>
  [...claimed.values()]
    .filter((claim) => sameDirection(claim.direction, direction))
    .map((claim) => claim.tag)

/**
 * Setups held in each setup of Toolpath's plan, each with the settings it was planned with
 * (`from`), and nothing stated (`statedFrom`).
 */
export const setupsFromPlan = (
  planned: ReadonlyArray<PlannedSetup>,
  newId: () => string,
  defaults: DraftDefaults,
  from: PlanMadeFrom,
  maxTiltOf?: MaxTiltOf,
  processesOf?: ProcessesOf,
): Array<DraftSetup> =>
  statedFrom(planned, newId, false, defaults, from, maxTiltOf, processesOf).setups

/** Toolpath's plan as constraints: every feature stated where it was planned (`statedFrom`). */
export const planFromResults = (
  planned: ReadonlyArray<PlannedSetup>,
  newId: () => string,
  defaults: DraftDefaults,
  from: PlanMadeFrom,
  maxTiltOf?: MaxTiltOf,
  processesOf?: ProcessesOf,
): Array<DraftSetup> =>
  statedFrom(planned, newId, true, defaults, from, maxTiltOf, processesOf).setups

/* ---------- Assigns ---------- */

/** What assigning a feature did, or why it could not be done. */
export type Assigned =
  | {
      setups: Array<DraftSetup>
      /** The setup it is stated in, or was let go from. */
      setupId: string
      /** A setup was added for the feature's direction, which no setup reached. */
      added: boolean
      /** It was stated there already, and is now let go. */
      unassigned: boolean
    }
  | Refused

/** A feature's assignment, its tag in any case: the setup, the tag as spelled there, its direction. */
export const assignmentOf = (
  setups: ReadonlyArray<DraftSetup>,
  tag: string,
): { setupId: string; tag: string; direction: PlanDirection } | null => {
  const key = tagKey(tag)
  for (const setup of setups) {
    const found = setup.features.find(
      (feature): feature is TagFeature => isTagFeature(feature) && tagKey(feature.tag) === key,
    )
    if (found) {
      return { setupId: setup.id, tag: found.tag, direction: featureDirection(setup, found) }
    }
  }
  return null
}

/** The setup a feature is stated in, if any. */
export const assignedIn = (setups: ReadonlyArray<DraftSetup>, tag: string): string | null =>
  assignmentOf(setups, tag)?.setupId ?? null

/** The setup each feature is stated in, by tag (`tagKey`): the first in draft order. */
export const assignedSetupByTag = (setups: ReadonlyArray<DraftSetup>): Map<string, string> => {
  const homes = new Map<string, string>()
  for (const setup of setups) {
    for (const tag of tagsOf(setup)) {
      if (!homes.has(tagKey(tag))) {
        homes.set(tagKey(tag), setup.id)
      }
    }
  }
  return homes
}

/** The person's assignments that `test` keeps, each with its setup. */
export const assignmentsWhere = (
  setups: ReadonlyArray<DraftSetup>,
  test: (tag: string) => boolean,
): Array<AssignedFeature> =>
  setups.flatMap((setup) =>
    tagsOf(setup)
      .filter(test)
      .map((tag) => ({ tag, setupId: setup.id })),
  )

/**
 * Assign a feature in a setup, cut from `direction` — taking it from wherever else it was stated —
 * or let it go if it is stated there already. Its reach is checked by `applyDraftAction`.
 */
export const assignInto = (
  setups: ReadonlyArray<DraftSetup>,
  { setupId, tag, direction }: FrameRef & { tag: string },
): Assigned => {
  const was = assignedIn(setups, tag)
  const unassigned = was ? unassignFeature(setups, was, tag) : [...setups]
  if (was === setupId) {
    return { setups: unassigned, setupId, added: false, unassigned: true }
  }
  if (!setups.some((setup) => setup.id === setupId)) {
    return refuse(GONE)
  }
  return {
    setups: withSetup(unassigned, setupId, (setup) => ({
      ...setup,
      features: [...setup.features, featureIn(setup, { tag }, direction)],
    })),
    setupId,
    added: false,
    unassigned: false,
  }
}

/**
 * The setup a feature from this direction goes to: the first held along it, else the first that
 * reaches it by tilt (`setupReaches`, each with its machine's tilt); null where none does and
 * assigning from it adds a setup.
 */
export const assignTargetOf = (
  setups: ReadonlyArray<DraftSetup>,
  direction: PlanDirection,
  maxTiltOf?: MaxTiltOf,
): string | null =>
  (
    setups.find((setup) => sameDirection(setup.direction, direction)) ??
    setups.find((setup) => setupReaches(setup, tiltOf(setup, maxTiltOf), direction))
  )?.id ?? null

/** What `assignFrom` assigns, and from which direction. */
export interface AssignFromOptions {
  /** The direction the feature is machined from. */
  direction: PlanDirection
  tag: string
  /** The id for the setup added, where no setup reaches the direction (`addedSetup`). */
  id: string
  defaults: DraftDefaults
  maxTiltOf?: MaxTiltOf
}

/**
 * Machine a feature from this direction: assign it in the first setup held that way, else the first
 * reaching it by tilt (`assignTargetOf`), or let it go if it is stated there already. With none, a setup is added last
 * for it (`addedSetup`), held that way, the feature in it.
 */
export const assignFrom = (
  setups: ReadonlyArray<DraftSetup>,
  { direction, tag, id, defaults, maxTiltOf }: AssignFromOptions,
): Assigned => {
  const target = assignTargetOf(setups, direction, maxTiltOf)
  if (target) {
    return assignInto(setups, { setupId: target, tag, direction })
  }
  const was = assignedIn(setups, tag)
  const next = addedSetup(was ? unassignFeature(setups, was, tag) : setups, {
    direction,
    id,
    defaults,
  })
  if (!Array.isArray(next)) {
    return next
  }
  return {
    setups: withSetup(next, id, (each) => ({ ...each, features: [{ tag }] })),
    setupId: id,
    added: true,
    unassigned: false,
  }
}

/** Let an assigned feature go: Toolpath decides again where it is machined. */
export const unassignFeature = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  tag: string,
): Array<DraftSetup> =>
  withSetup(setups, setupId, (setup) => ({
    ...setup,
    features: setup.features.filter(
      (feature) => !isTagFeature(feature) || tagKey(feature.tag) !== tagKey(tag),
    ),
  }))

/**
 * A feature put back as `saved` had it: stated, at its place and from its direction, in the setup
 * it was stated in there, and in no other. Every other edit stands; a setup `saved` had that is
 * gone since is passed over.
 */
export const restoreFeature = (
  setups: ReadonlyArray<DraftSetup>,
  saved: ReadonlyArray<DraftSetup>,
  tag: string,
): Array<DraftSetup> => {
  const without = (setup: DraftSetup) =>
    setup.features.filter((feature) => !isTagFeature(feature) || feature.tag !== tag)
  const home = saved.find((setup) => without(setup).length < setup.features.length)
  return setups.map((setup) => {
    const features = without(setup)
    const at =
      home?.id === setup.id
        ? home.features.findIndex((each) => 'tag' in each && each.tag === tag)
        : -1
    if (at >= 0) {
      const direction = featureDirection(home!, home!.features[at]!)
      features.splice(Math.min(at, features.length), 0, featureIn(setup, { tag }, direction))
    }
    return features.length === setup.features.length && at < 0 ? setup : { ...setup, features }
  })
}

/** A feature where it is stated: its setup, and the feature there (`FeatureRef`). */
export interface FeaturePlace {
  setupId: string
  feature: FeatureRef
}

/** Where a feature is found in a setup: stated by its tag, or one of its own by its place. */
export type FeatureRef = { tag: string } | { custom: number }

/** The feature a place names in a setup, by its index among the setup's features; -1 for none. */
export const featureIndex = (setup: DraftSetup, feature: FeatureRef): number =>
  'tag' in feature
    ? setup.features.findIndex(
        (each) => isTagFeature(each) && tagKey(each.tag) === tagKey(feature.tag),
      )
    : feature.custom >= 0 &&
        setup.features[feature.custom] &&
        !isTagFeature(setup.features[feature.custom]!)
      ? feature.custom
      : -1

/**
 * Features moved into a setup, each keeping the direction it is cut from, each once however often
 * it is named — or why not: one is not where it is said to be (`gone`). A direction the setup does not reach is refused by
 * `applyDraftAction` (`beyondTilt`).
 */
export const moveFeatures = (
  setups: ReadonlyArray<DraftSetup>,
  features: ReadonlyArray<FeaturePlace>,
  setupId: string,
): Edited => {
  const target = setupById(setups, setupId)
  if ('refused' in target) {
    return target
  }
  const moving: Array<{
    setupId: string
    index: number
    feature: DraftFeature
    direction: PlanDirection
  }> = []
  for (const place of features) {
    const from = setups.find((setup) => setup.id === place.setupId)
    const index = from ? featureIndex(from, place.feature) : -1
    if (!from || index < 0) {
      return refuse(GONE)
    }
    // One feature named twice — a tag in another case, say — moves once.
    if (moving.some((each) => each.setupId === from.id && each.index === index)) {
      continue
    }
    const feature = from.features[index]!
    moving.push({ setupId: from.id, index, feature, direction: featureDirection(from, feature) })
  }
  const leaving = (setup: DraftSetup) =>
    new Set(moving.filter((each) => each.setupId === setup.id).map((each) => each.index))
  return setups.map((setup) => {
    const gone = leaving(setup)
    const kept = setup.features.filter((_, index) => !gone.has(index))
    return setup.id === setupId
      ? withFrames({
          ...setup,
          features: [
            ...kept,
            ...moving.map(({ feature, direction }) => featureIn(setup, feature, direction)),
          ],
        })
      : gone.size > 0
        ? reframed(setup, { ...setup, features: kept })
        : setup
  })
}

/**
 * Features stated in a setup, each from its direction (absent: the setup's own): a feature of the
 * part's leaves wherever else it was stated, and is stated once; so does one of a setup's own over
 * the same regions (a tilt feature moved from another frame or setup), unless `share` (Keep both)
 * keeps it there too. Their reach is checked by `applyDraftAction` (`beyondTilt`).
 */
export const addFeatures = (
  setups: ReadonlyArray<DraftSetup>,
  setupId: string,
  features: ReadonlyArray<DraftFeature>,
  share = false,
): Edited => {
  const target = setupById(setups, setupId)
  if ('refused' in target) {
    return target
  }
  const tags = new Set(
    features.flatMap((feature) => (isTagFeature(feature) ? [tagKey(feature.tag)] : [])),
  )
  const regionsKey = (feature: OwnFeature) =>
    [...feature.custom.regions].sort((a, b) => a - b).join(',')
  const owns = new Set(
    share
      ? []
      : features.flatMap((feature) => (isTagFeature(feature) ? [] : [regionsKey(feature)])),
  )
  const fresh = features.filter(
    (feature, at) =>
      !isTagFeature(feature) ||
      features.findIndex(
        (each) => isTagFeature(each) && tagKey(each.tag) === tagKey(feature.tag),
      ) === at,
  )
  return setups.map((setup) => {
    const kept = setup.features.filter((feature) =>
      isTagFeature(feature) ? !tags.has(tagKey(feature.tag)) : !owns.has(regionsKey(feature)),
    )
    return setup.id === setupId
      ? withFrames({
          ...setup,
          features: [
            ...kept,
            ...fresh.map((feature) => featureIn(setup, feature, featureDirection(setup, feature))),
          ],
        })
      : kept.length < setup.features.length
        ? reframed(setup, { ...setup, features: kept })
        : setup
  })
}

/* ---------- Done faces ---------- */

/**
 * A list stamped with what it was made against — faces marked done with a kernel's numbering — as
 * it stands `now`: stamped with anything else, it no longer holds, and is let go.
 */
export const currentFor = <T>(
  list: ReadonlyArray<T> | undefined,
  stamp: string | null | undefined,
  now: string | null | undefined,
): Array<T> => (stamp && stamp !== now ? [] : [...(list ?? [])])

/*
  The faces done, as one numbering: `kernel`'s. Every change to them reads what is done
  through `currentFor` first, so faces numbered by another kernel are let go by any change rather
  than carried along as another numbering.
*/

/** Faces done, in order, numbered by `kernel` — none kept with no kernel to number them by. */
export const doneAs = (
  done: ReadonlyArray<number>,
  kernel: string | null,
): Pick<Constraints, 'done' | 'doneKernel'> => ({
  done: [...done].sort((a, b) => a - b),
  doneKernel: done.length > 0 ? kernel : null,
})

/** The faces done with `faces` among them, once each. */
export const withDone = (
  plan: Pick<Constraints, 'done' | 'doneKernel'>,
  faces: ReadonlyArray<number>,
  kernel: string | null,
): Pick<Constraints, 'done' | 'doneKernel'> =>
  doneAs([...new Set([...currentFor(plan.done, plan.doneKernel, kernel), ...faces])], kernel)

/** The faces done with `faces` no longer among them, its kernel let go once none are left. */
export const withoutDone = (
  plan: Pick<Constraints, 'done' | 'doneKernel'>,
  faces: ReadonlyArray<number>,
  kernel: string | null,
): Pick<Constraints, 'done' | 'doneKernel'> => {
  const these = new Set(faces)
  return doneAs(
    currentFor(plan.done, plan.doneKernel, kernel).filter((r) => !these.has(r)),
    kernel,
  )
}

/** The faces done with `faces` back as `saved` had them, and every other as `plan` has it. */
export const doneAsSaved = (
  plan: Pick<Constraints, 'done' | 'doneKernel'>,
  saved: Pick<Constraints, 'done' | 'doneKernel'>,
  faces: ReadonlyArray<number>,
  kernel: string | null,
): Pick<Constraints, 'done' | 'doneKernel'> => {
  const these = new Set(faces)
  return withDone(
    withoutDone(plan, faces, kernel),
    currentFor(saved.done, saved.doneKernel, kernel).filter((r) => these.has(r)),
    kernel,
  )
}

/* ---------- What the plan's rules read ---------- */

/** What assigning, and marking done faces, need to know of the part and the app. */
export interface PlanRules {
  regionsOf: (tag: string) => ReadonlyArray<number>
  /** The kernel the part's faces are numbered by. */
  kernel: string | null
  /**
   * The analysis the part's regions are numbered by, the report's `preparationId`: stamped on each
   * feature a setup makes of its own. Absent or null where the report has none.
   */
  preparationId?: string | null
  /**
   * Whether Toolpath plans no pass for a feature whatever its tools, by tag in lower case: from its
   * datasheet, `@toolpath/dfm`'s `unplannableFeatureTags`. Toolpath takes an assignment of one and
   * plans nothing for it, so an assignment that adds one is refused and not offered. One assigned
   * already can still be let go or moved. Left out, every feature can be assigned.
   */
  unplannable?: (tag: string) => boolean
  /**
   * The direction a feature is read from, by tag, as one of the part's candidate directions exactly
   * as served: what a feature adopted or picked among a click's readings is cut from. Left out, or
   * undefined for a tag, the frame's direction is taken.
   */
  directionOf?: (tag: string) => PlanDirection | undefined
  /**
   * The regions of each feature the part's analysis read from a direction: what's left of a feature
   * that loses some regions is cut along any of these that lie wholly in it (`piecesOf`). Left out,
   * nothing is cut along them.
   */
  readingsFrom?: (direction: PlanDirection) => ReadonlyArray<ReadonlyArray<number>>
  /**
   * The regions sharing an edge with a region: what's left of a feature is cut into runs of regions
   * that touch (`piecesOf`). Left out, it is not cut by touching.
   */
  touching?: (region: number) => Iterable<number>
  /**
   * How far each machine tilts, degrees (0 to 180), by profile: what a 3+2 setup on it reaches
   * (`setupReaches`). Left out, or for a setup with no machine, none: it reaches its own direction.
   */
  maxTiltOf?: MaxTiltOf
  /**
   * The processes each machine runs, by profile: Toolpath's plan is stated 3+2 on one that runs no
   * 3 axis. Left out, or none for a machine, it is read as running both.
   */
  processesOf?: ProcessesOf
  /** What a setup added first is made with: the app's defaults. */
  defaults: DraftDefaults
}

/* ---------- Toolpath's setups against the draft ---------- */

/** One of Toolpath's setups as matched to the draft: its stated setup, workholding and directions. */
export interface PlannedRef {
  /** Its directions, the one it is held in first. */
  directions: ReadonlyArray<PlanDirection>
  /** The draft's setup it was planned from, by its place (`statedSetup`); absent for one Toolpath added. */
  statedSetup?: number | null
  /** How it was held; read only on a plan made before `statedSetup` (`byDirection`). */
  workholding?: Workholding | null
}

/**
 * The draft's setup each of Toolpath's setups was planned from, in the order given (machining
 * order): its stated setup (`statedSetup`, the draft's setup of that place). Null for a setup
 * Toolpath added, or a place the draft has no setup at. A plan none of whose setups names its
 * stated setup — one made before Engine API 1.53, from a spec of one 3-axis setup per frame — is
 * matched by direction instead (`byDirection`).
 */
export const plannedSetups = (
  setups: ReadonlyArray<DraftSetup>,
  planned: ReadonlyArray<PlannedRef>,
): Array<DraftSetup | null> =>
  planned.some(({ statedSetup }) => typeof statedSetup === 'number')
    ? planned.map(({ statedSetup }) =>
        typeof statedSetup === 'number' ? (setups[statedSetup] ?? null) : null,
      )
    : byDirection(setups, planned)

/** A way a setup was sent before Engine API 1.53: its own direction, or one of its frames'. */
interface SentWay {
  setup: DraftSetup
  direction: PlanDirection
  group: number
}

/**
 * A plan made before Engine API 1.53 matched to the draft by direction, each of its setups a 3-axis
 * setup of one way a setup was sent in (`SentWay`): each setup's first direction to the first way
 * from the last group matched on that is held as it is and faces it, and was matched by no setup
 * before — a direction is cut once a group, so a repeat belongs to a later group, and a group that
 * planned nothing is passed over. Where none is left, a setup facing a way of the last group matched
 * is the planner splitting that way's work, and takes it again.
 */
const byDirection = (
  setups: ReadonlyArray<DraftSetup>,
  planned: ReadonlyArray<PlannedRef>,
): Array<DraftSetup | null> => {
  const groups = groupIndexes(setups)
  const ways: Array<SentWay> = setups.flatMap((setup, at) =>
    directionsOf(setup).map((direction) => ({ setup, direction, group: groups[at]! })),
  )
  const matched = new Set<SentWay>()
  // Where the last group matched starts: groups are planned in order.
  let start = 0
  return planned.map(({ directions, workholding }) => {
    const [first] = directions
    if (!first) {
      return null
    }
    const fits = (each: SentWay, at: number) =>
      at >= start &&
      (!workholding || each.setup.workholding === workholding) &&
      sameDirection(each.direction, first)
    const last = ways[start]
    const found =
      ways.find((each, at) => fits(each, at) && !matched.has(each)) ??
      ways.find((each, at) => fits(each, at) && last !== undefined && each.group === last.group)
    if (!found) {
      return null
    }
    start = ways.findIndex((each) => each.group === found.group)
    matched.add(found)
    return found.setup
  })
}

/** A hold: one of the draft's setups, and the Engine setups cut in it. */
export interface Hold {
  key: string
  name: string
  setupIdxs: Array<number>
}

/**
 * Toolpath's setups grouped into the draft's setups: each planned from one (`plannedSetups`)
 * belongs to it. Any other — one Toolpath added, or on a plan made before `statedSetup` one no way
 * of a setup faces — is a hold of its own, "Setup N". In the order Toolpath machines them.
 */
export const holdsFor = (
  setups: ReadonlyArray<DraftSetup>,
  planned: ReadonlyArray<{
    idx: number
    statedSetup?: number | null
    direction?: PlanDirection | null
    workholding?: Workholding | null
  }>,
): Array<Hold> => {
  const matched = plannedSetups(
    setups,
    planned.map(({ statedSetup, direction, workholding }) => ({
      directions: direction ? [direction] : [],
      statedSetup,
      workholding,
    })),
  )
  const holds = new Map<string, Hold>()
  planned.forEach((setup, at) => {
    const hold = matched[at]
    const key = hold?.id ?? `setup:${setup.idx}`
    const found = holds.get(key)
    if (found) {
      found.setupIdxs.push(setup.idx)
    } else {
      holds.set(key, { key, name: hold?.name ?? `Setup ${setup.idx + 1}`, setupIdxs: [setup.idx] })
    }
  })
  return [...holds.values()]
}
