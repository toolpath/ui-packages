import type { PlanDirection } from '../results/plan'
import {
  copyDirection,
  isDirection,
  parseDraftPlan,
  sameDirection,
  setupReaches,
  MAX_CRIB_LIBRARIES,
  type CribLibrary,
  type CustomFeature,
  type DraftFeature,
  type DraftInvalid,
  type DraftPlan,
  type DraftSetup,
  type MaxTiltOf,
} from './constraints'

/*
  Upgrade on read (`upgradeDraft`): a draft stored as a tree of folders, the one shape a release
  stored before this one, read as a plan of setups and their features. A folder at the top was a
  setup; one with a direction inside an indexed setup an orientation; any other followed what held
  it.

  Only what that needs of the old reading is kept here, and none of it is exported.
*/

/** An old folder: its features, the folders inside it, and what it stated. */
interface OldGroup {
  id: string
  name: string
  features: Array<string>
  custom?: Array<CustomFeature>
  groups: Array<OldGroup>
  direction?: PlanDirection
  process?: '3+1' | '3+2'
}

/** An old folder at the top: a setup, held in its direction. */
type OldSetup = OldGroup & { direction: PlanDirection }

/** How deep an old folder could sit below the top. */
const OLD_MAX_DEPTH = 6

/**
 * An old draft's setups as stored, as a tree — or null where it is not one: each with a direction,
 * its folders under `groups`, or `folders` as drafts once named them, with what each states kept where it reads as
 * the old rules read it. Ids, names, tags and custom features are checked once upgraded, by
 * `parseDraftPlan`.
 */
const oldTree = (value: unknown): Array<OldSetup> | null => {
  const read = (entry: unknown, depth: number): OldGroup | null => {
    if (typeof entry !== 'object' || entry === null || depth > OLD_MAX_DEPTH) {
      return null
    }
    const stored = entry as Record<string, unknown>
    const children = stored.groups ?? stored.folders ?? []
    const { direction, process } = stored
    if (!Array.isArray(children) || (direction !== undefined && !isDirection(direction))) {
      return null
    }
    const groups = children.map((child) => read(child, depth + 1))
    if (groups.some((group) => group === null)) {
      return null
    }
    return {
      id: stored.id as string,
      name: stored.name as string,
      features: (stored.features ?? []) as Array<string>,
      ...(stored.custom === undefined ? {} : { custom: stored.custom as Array<CustomFeature> }),
      groups: groups as Array<OldGroup>,
      ...(direction ? { direction: copyDirection(direction) } : {}),
      ...(process === '3+1' || process === '3+2' ? { process } : {}),
    }
  }
  if (!Array.isArray(value)) {
    return null
  }
  const tree = value.map((entry) => read(entry, 0))
  return tree.every((group): group is OldSetup => group?.direction !== undefined) ? tree : null
}

/**
 * A stored crib as the old code sent it: its libraries, each its kind and an id, each once, the
 * first sixteen (`MAX_CRIB_LIBRARIES`), so an old draft is never unreadable for its crib; null for
 * one that is not a list.
 */
const sentCrib = (value: unknown): Array<CribLibrary> | null => {
  if (!Array.isArray(value)) {
    return null
  }
  const seen = new Set<string>()
  const libraries = value.flatMap((entry): Array<CribLibrary> => {
    const { kind, id } = (entry ?? {}) as Record<string, unknown>
    const key = `${String(kind)}\n${String(id)}`
    if (
      (kind !== 'implicit' && kind !== 'explicit') ||
      typeof id !== 'string' ||
      !id ||
      seen.has(key)
    ) {
      return []
    }
    seen.add(key)
    return [{ kind, id }]
  })
  return libraries.slice(0, MAX_CRIB_LIBRARIES)
}

/** An old frame: its direction, and everything assigned in it or its followers. */
interface OldFrame {
  /** The folder whose direction it is: a setup, or an orientation in one. */
  id: string
  direction: PlanDirection
  features: Array<string>
  custom: Array<CustomFeature>
}

/**
 * An old setup's frames in tree order, its own first: each orientation is one, and the features of
 * every other folder are in the frame of what holds it.
 */
const framesOf = (setup: OldSetup): Array<OldFrame> => {
  const placed: Array<{ group: OldGroup; frame: OldSetup }> = [{ group: setup, frame: setup }]
  const walk = (group: OldGroup, around: OldSetup) => {
    const { direction } = group
    const frame = direction && setup.process !== undefined ? { ...group, direction } : around
    placed.push({ group, frame })
    group.groups.forEach((child) => walk(child, frame))
  }
  setup.groups.forEach((child) => walk(child, setup))
  return [...new Set(placed.map(({ frame }) => frame))].map((frame) => {
    const inFrame = placed.filter((each) => each.frame === frame)
    return {
      id: frame.id,
      direction: frame.direction,
      features: [...new Set(inFrame.flatMap(({ group }) => group.features))],
      custom: inFrame.flatMap(({ group }) => group.custom ?? []),
    }
  })
}

/** A part's own machine and crib, which every setup of an old draft was planned with. */
export interface OldPartOptions {
  machineProfileId: string | null
  toolCrib: Array<CribLibrary>
}

/**
 * A draft stored as a tree of folders, as a plan — or why not. Each old setup is a setup, its id
 * and name kept, on the part's machine and crib (`part`; a part with no machine leaves it empty, for
 * the app to fill or refuse; a crib as it was sent, each library once and the first sixteen), held
 * in a synthetic vise, as every old setup was; 3+2 where it was indexed (3+1 or 3+2), else 3 axis.
 * Its own direction and each orientation are its frames, the features of the folders following each
 * merged in, each from its frame's direction; folders' names go with them. Toolpath may add setups
 * (`mayAddSetups`) unless `additionalDirections` was `[]`.
 *
 * A frame its setup does not tilt to is a 3 axis setup of its own after it, as it was sent before
 * setups tilted (`splitFrames`): the one opposite it, and, with `maxTiltOf`, each machine's tilt,
 * one past that tilt, or any but its own with no machine or one that tilts none — so an upgraded
 * plan always passes `outOfReach` with those tilts, and plans as it did. Without `maxTiltOf`, a
 * frame beyond a machine's tilt stays, for `outOfReach` to find.
 */
export const upgradeDraft = (
  old: { setups: unknown; additionalDirections?: unknown },
  part: OldPartOptions,
  maxTiltOf?: MaxTiltOf,
): DraftPlan | { invalid: DraftInvalid } => {
  const tree = oldTree(old.setups)
  if (!tree) {
    return { invalid: { kind: 'oldDraft' } }
  }
  const ids = new Set(tree.map((setup) => setup.id))
  const toolCrib = sentCrib(part.toolCrib) ?? []
  return parseDraftPlan({
    mayAddSetups: !Array.isArray(old.additionalDirections) || old.additionalDirections.length > 0,
    setups: tree.flatMap((setup) =>
      splitFrames(
        {
          id: setup.id,
          name: setup.name,
          machineProfileId: part.machineProfileId ?? '',
          toolCrib,
          workholding: 'syntheticVise',
          process: setup.process ? '3+2' : '3axis',
          direction: setup.direction,
        },
        framesOf(setup),
        ids,
        maxTiltOf,
      ),
    ),
  })
}

/**
 * An upgraded setup with its frames' features, and a 3 axis setup after it for each direction of its
 * frames it does not tilt to (`upgradeDraft`). One left tilting none is 3 axis, its first split
 * keeping its id and name where it has nothing of its own direction. New setups take their frame's
 * id, else one made from the setup's, not among `ids` (which it adds to), and no name, for
 * `parseDraftPlan` to name as a new one.
 */
const splitFrames = (
  setup: Omit<DraftSetup, 'features'>,
  frames: ReadonlyArray<OldFrame>,
  ids: Set<string>,
  maxTiltOf: MaxTiltOf | undefined,
): Array<DraftSetup> => {
  // How far it tilts: its machine's, where the app says, none with no machine; else any way but
  // the opposite, as far as the old draft says.
  const { machineProfileId } = setup
  const reach = !maxTiltOf ? 180 : machineProfileId ? maxTiltOf(machineProfileId) : 0
  const tilts = setup.process === '3+2' && reach > 0
  const facesOwn = ({ direction }: OldFrame) => sameDirection(direction, setup.direction)
  const apart = (frame: OldFrame) =>
    !facesOwn(frame) &&
    !setupReaches(
      { process: '3+2', workholding: 'thinAir', direction: setup.direction },
      reach,
      frame.direction,
    )
  const featuresOf = (
    frame: OldFrame,
    tilt: { direction?: PlanDirection },
  ): Array<DraftFeature> => [
    ...frame.features.map((tag) => ({ tag, ...tilt })),
    ...frame.custom.map((custom) => ({ custom, ...tilt })),
  ]
  const own: DraftSetup = {
    ...setup,
    process: tilts ? '3+2' : '3axis',
    features: frames
      .filter((frame) => !apart(frame))
      .flatMap((frame) =>
        featuresOf(frame, facesOwn(frame) ? {} : { direction: copyDirection(frame.direction) }),
      ),
  }
  const ways = uniqueWays(
    frames.filter((frame) => apart(frame) && featuresOf(frame, {}).length > 0),
  )
  const split = ways.map(({ direction, frames: these }): DraftSetup => ({
    ...setup,
    id: freshId(these[0]!.id, setup.id, ids),
    name: '',
    process: '3axis',
    direction: copyDirection(direction),
    features: these.flatMap((frame) => featuresOf(frame, {})),
  }))
  // Tilting none, with nothing of its own direction, its first split is it.
  if (!tilts && own.features.length === 0 && split.length > 0) {
    const [first, ...rest] = split
    return [{ ...first!, id: setup.id, name: setup.name }, ...rest]
  }
  return [own, ...split]
}

/** Frames by direction, each direction once, in the order first met. */
const uniqueWays = (
  frames: ReadonlyArray<OldFrame>,
): Array<{ direction: PlanDirection; frames: Array<OldFrame> }> => {
  const ways: Array<{ direction: PlanDirection; frames: Array<OldFrame> }> = []
  for (const frame of frames) {
    const { direction } = frame
    const way = ways.find((each) => sameDirection(each.direction, direction))
    if (way) {
      way.frames.push(frame)
    } else {
      ways.push({ direction, frames: [frame] })
    }
  }
  return ways
}

/** `wanted` where it is an id no setup has, else the setup's id with the first number free. */
const freshId = (wanted: unknown, setupId: string, ids: Set<string>): string => {
  let id =
    typeof wanted === 'string' && wanted && !wanted.startsWith('[') && !ids.has(wanted)
      ? wanted
      : null
  for (let n = 2; id === null; n++) {
    const made = `${setupId}-${n}`
    id = ids.has(made) ? null : made
  }
  ids.add(id)
  return id
}
