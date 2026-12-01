import type { PlanDirection } from '../results/plan'
import type { PlanFeatureRow } from '../results/plan-view'
import type { ThreadProcess } from './threads'

/*
  Holes as a person treats them: identical holes — one kind, bore, depth, bottom and thread, read
  from one direction — are one group, listed, named and edited as one. A group is a way of showing
  holes only: Toolpath is still sent each hole.
*/

/** A hole's kind: it stops in the part, or runs out through it. */
export type HoleKind = 'blind' | 'through'

/** The Engine's hole types, by kind; any other type is no hole. */
const HOLE_KINDS: ReadonlyMap<string, HoleKind> = new Map([
  ['blind_hole', 'blind'],
  ['filleted_blind_hole', 'blind'],
  ['threaded_blind_hole', 'blind'],
  ['through_hole', 'through'],
  ['threaded_through_hole', 'through'],
])

/** A feature type's hole kind; null for a type that is no hole. */
export const holeKindOf = (featureType: string | undefined): HoleKind | null =>
  (featureType !== undefined && HOLE_KINDS.get(featureType)) || null

/**
 * A thread as a hole's shape reads it: its size and which way it turns — and, for a thread a person
 * stated, how much of it is formed and how it is cut. Millimetres.
 */
export interface HoleThreadSize {
  basicDiameter: number
  threadPitch: number
  leftHand: boolean
  percentage?: number
  process?: ThreadProcess | null
}

/** What makes two holes identical. Millimetres and degrees. */
export interface HoleShape {
  kind: HoleKind
  diameter: number
  depth: number
  /** The full angle of the cone at its bottom; absent for a through hole, or none read. */
  tipAngle?: number
  /** Its thread; null for a plain hole. */
  thread: HoleThreadSize | null
  /** The way it is read from; null for none known. */
  direction: PlanDirection | null
}

/** Places of a millimetre or degree to which two holes read alike. */
const PLACES = 4
const SCALE = 10 ** PLACES

/** A figure to four places, so two holes read alike; -0 reads as 0. */
const fixed = (value: number): string => (Math.round(value * SCALE) / SCALE + 0).toFixed(PLACES)

const threadKey = (thread: HoleThreadSize | null): string =>
  thread
    ? `${fixed(thread.basicDiameter)}x${fixed(thread.threadPitch)}${thread.leftHand ? 'L' : ''}` +
      `@${thread.percentage === undefined ? '' : fixed(thread.percentage)}${thread.process ?? ''}`
    : ''

const directionKey = (direction: PlanDirection | null): string =>
  direction ? [direction.x, direction.y, direction.z].map(fixed).join(',') : ''

const tipKey = (hole: HoleShape): string =>
  hole.kind === 'blind' && hole.tipAngle !== undefined ? fixed(hole.tipAngle) : ''

/**
 * What identical holes share, as a key: kind, bore, depth, bottom, thread (its % and how it is cut)
 * and direction, each figure to four places. Check `isReadHole` first: a figure that is not a number
 * gives every such hole one key. Holes are matched by `sameHoleShape`, not by this key alone: kernel
 * noise can set two figures of one size either side of a rounding step (5/32" is 3.96875 mm).
 */
export const holeKey = (hole: HoleShape): string =>
  [
    hole.kind,
    fixed(hole.diameter),
    fixed(hole.depth),
    tipKey(hole),
    threadKey(hole.thread),
    directionKey(hole.direction),
  ].join('|')

/**
 * How far apart, in millimetres or degrees, two figures of identical holes may read: a rounding step
 * of `holeKey`, so holes one key holds always match, and far above the kernel's float noise.
 */
const TOLERANCE = 1 / SCALE

const near = (a: number, b: number): boolean => Math.abs(a - b) <= TOLERANCE

/** Two figures each may lack: alike where both lack it, or both have it and read near. */
const nearOrBothAbsent = (a: number | undefined, b: number | undefined): boolean =>
  a === undefined || b === undefined ? a === b : near(a, b)

const tipOf = (hole: HoleShape): number | undefined =>
  hole.kind === 'blind' ? hole.tipAngle : undefined

const sameThread = (a: HoleThreadSize | null, b: HoleThreadSize | null): boolean =>
  a === null || b === null
    ? a === b
    : near(a.basicDiameter, b.basicDiameter) &&
      near(a.threadPitch, b.threadPitch) &&
      a.leftHand === b.leftHand &&
      nearOrBothAbsent(a.percentage, b.percentage) &&
      (a.process ?? null) === (b.process ?? null)

const sameWay = (a: PlanDirection | null, b: PlanDirection | null): boolean =>
  a === null || b === null ? a === b : near(a.x, b.x) && near(a.y, b.y) && near(a.z, b.z)

/**
 * Whether two holes are identical: one kind, and every figure of their bore, depth, bottom, thread
 * and direction within `TOLERANCE`. Check `isReadHole` first.
 */
export const sameHoleShape = (a: HoleShape, b: HoleShape): boolean =>
  a.kind === b.kind &&
  near(a.diameter, b.diameter) &&
  near(a.depth, b.depth) &&
  nearOrBothAbsent(tipOf(a), tipOf(b)) &&
  sameThread(a.thread, b.thread) &&
  sameWay(a.direction, b.direction)

/**
 * Keys holes for one list: each hole the `holeKey` of the first hole given that it matches
 * (`sameHoleShape`), so identical holes share one key wherever their figures round. Make one per
 * list: the first hole of a shape sets its key.
 */
export const holeKeyer = (): ((hole: HoleShape) => string) => {
  const seen: Array<{ hole: HoleShape; key: string }> = []
  return (hole) => {
    const match = seen.find((each) => sameHoleShape(each.hole, hole))
    if (match) {
      return match.key
    }
    const key = holeKey(hole)
    seen.push({ hole, key })
    return key
  }
}

/** Every figure of a hole's key, so a hole read wrongly is never grouped with others. */
const figuresOf = (hole: HoleShape): Array<number> => [
  hole.diameter,
  hole.depth,
  ...(hole.kind === 'blind' && hole.tipAngle !== undefined ? [hole.tipAngle] : []),
  ...(hole.thread ? [hole.thread.basicDiameter, hole.thread.threadPitch] : []),
  ...(hole.thread?.percentage === undefined ? [] : [hole.thread.percentage]),
  ...(hole.direction ? [hole.direction.x, hole.direction.y, hole.direction.z] : []),
]

/** Whether every figure of a hole's shape is a finite number: only those holes are grouped. */
export const isReadHole = (hole: HoleShape): boolean => figuresOf(hole).every(Number.isFinite)

/** A listed row standing for one feature or for a group of identical holes, and its tags. */
export interface HoleRow<R> {
  /** The first of them, as listed. */
  row: R
  /** Every feature it stands for, in the order listed: its own tag alone where it is no group. */
  tags: Array<string>
}

/** A row's group key; null for a row that is no hole, or whose shape is not read whole. */
const groupKeyOf = <R extends PlanFeatureRow>(
  row: R,
  alike: (row: R) => string,
  keyOf: (hole: HoleShape) => string,
): string | null => {
  const hole = row.bore?.hole
  return hole && isReadHole(hole) ? `${keyOf(hole)}|${row.bore?.apart ?? ''}|${alike(row)}` : null
}

/**
 * Rows as a list shows them, identical holes (`sameHoleShape`) as one row where the first of them is
 * listed, but those listed apart (`FeatureBore.apart`); every other row as it is. `alike` says what else the holes of one row share: a Review
 * Plan row's tool and mark, say.
 */
export const holeRows = <R extends PlanFeatureRow>(
  rows: ReadonlyArray<R>,
  alike: (row: R) => string = () => '',
): Array<HoleRow<R>> => {
  const listed: Array<HoleRow<R>> = []
  const byKey = new Map<string, HoleRow<R>>()
  const keyOf = holeKeyer()
  for (const row of rows) {
    const key = groupKeyOf(row, alike, keyOf)
    const group = key === null ? undefined : byKey.get(key)
    if (group) {
      group.tags.push(row.tag)
      continue
    }
    const own = { row, tags: [row.tag] }
    listed.push(own)
    if (key !== null) {
      byKey.set(key, own)
    }
  }
  return listed
}

type RegionRow = PlanFeatureRow & { regions: ReadonlyArray<number> }

/**
 * A set of faces as a key, in any order and each face once: a hole read from two directions has one.
 * Two lists of faces are the same set where their keys are equal.
 */
export const regionsKey = (regions: Iterable<number>): string =>
  [...new Set(regions)].sort((a, b) => a - b).join(',')

/** The holes all of whose faces are among `among`, each set of faces once, as first listed. */
const wholeHolesAmong = <R extends RegionRow>(
  features: ReadonlyArray<R>,
  among: ReadonlySet<number>,
): Array<R> => {
  const seen = new Set<string>()
  return features.filter((feature) => {
    const whole =
      feature.bore?.hole !== undefined &&
      feature.regions.length > 0 &&
      feature.regions.every((region) => among.has(region))
    const key = whole ? regionsKey(feature.regions) : ''
    if (!whole || seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}

/**
 * Of `regions`, the holes all of whose faces are among them, as rows (`holeRows`, `alike` what
 * else a row's holes share) — a hole read from two directions once, as first listed — and the
 * regions no such hole has, in their order.
 */
export const holesAmong = <R extends RegionRow>(
  features: ReadonlyArray<R>,
  regions: ReadonlyArray<number>,
  alike?: (row: R) => string,
): { rows: Array<HoleRow<R>>; rest: Array<number> } => {
  const holes = wholeHolesAmong(features, new Set(regions))
  const taken = new Set(holes.flatMap((hole) => hole.regions))
  return { rows: holeRows(holes, alike), rest: regions.filter((region) => !taken.has(region)) }
}

/** A hole where it is: its feature's tag and faces, its shape, and its place, as a key. */
export interface PlacedHole {
  tag: string
  regions: ReadonlyArray<number>
  hole: HoleShape
  /**
   * Where it is, as a key: the folder it is pinned in, Toolpath's setup, ignored, left to Toolpath.
   * Identical holes in two places are two groups.
   */
  place: string
}

/** Identical holes in one place: what a person selects, names and edits as one. */
export interface HoleGroup {
  /** Unique among the groups: its place and its holes' key (`holeKeyer`). */
  key: string
  /** Its holes, in the order given; never empty. */
  holes: Array<PlacedHole>
}

/** A group's key: its place and its holes' key (`holeKeyer`); a hole not read whole is a group alone. */
const placedKeyOf = (
  { place, hole, tag }: PlacedHole,
  keyOf: (hole: HoleShape) => string,
): string => (isReadHole(hole) ? `${place}|${keyOf(hole)}` : `${place}|unread|${tag}`)

/** A group as it is sorted: its first hole's shape, and whether that is read whole. */
interface SortedGroup {
  group: HoleGroup
  hole: HoleShape
  read: boolean
}

/** Read groups smallest first, then shallowest; groups of holes not read whole last. */
const bySize = (a: SortedGroup, b: SortedGroup): number => {
  if (!a.read || !b.read) {
    return Number(!a.read) - Number(!b.read)
  }
  return a.hole.diameter - b.hole.diameter || a.hole.depth - b.hole.depth
}

/**
 * Holes as groups of identical holes (`sameHoleShape`) in one place: smallest first, then shallowest,
 * then in the order their first hole was given. A hole whose shape is not read whole is never
 * grouped: it is a group of its own, after the rest.
 */
export const holeGroupsOf = (holes: ReadonlyArray<PlacedHole>): Array<HoleGroup> => {
  const groups = new Map<string, HoleGroup>()
  const keyOf = holeKeyer()
  holes.forEach((placed) => {
    const key = placedKeyOf(placed, keyOf)
    const group = groups.get(key)
    if (group) {
      group.holes.push(placed)
    } else {
      groups.set(key, { key, holes: [placed] })
    }
  })
  return [...groups.values()]
    .map((group) => {
      const hole = group.holes[0]!.hole
      return { group, hole, read: isReadHole(hole) }
    })
    .sort(bySize)
    .map(({ group }) => group)
}
