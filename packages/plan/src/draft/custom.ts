import { regionThreadingOf, type RegionThreadingStatement } from '../holes/threads'
import { tagKey } from '../faces/coverage'
import type { PlanDirection, TrimmedFeature } from '../results/plan'
import {
  copyDirection,
  currentFor,
  featureDirection,
  featureIn,
  featureIndex,
  isTagFeature,
  MAX_SPEC_REGIONS,
  sameDirection,
  type AssignedFeature,
  type Constraints,
  type CustomFeature,
  type DraftFeature,
  type DraftSetup,
  type FeaturePlace,
  type FeatureRef,
  type FrameRef,
  type OwnFeature,
  type TagFeature,
  type ViseGrip,
  type Workholding,
} from './constraints'
import type { Cut } from './pieces'
import { GONE, type Refused } from './refusals'

/*
  Region plans: a setup's own features, each a list of the part's regions, beside the feature tags
  it states. A person makes one by assigning regions rather than a feature Toolpath read, or by
  editing an assigned feature's regions. They go to Toolpath only in a plan spec, which states a
  plan region by region.

  A region edit leaves the regions it assigns in no other feature of the setup — and, taking them
  over, of no other setup — but nothing else keeps features apart: two features of the part's,
  read from different directions, can share a region in one setup, and are sent so. Taking regions out of an assigned feature leaves
  what's left of it as features of the setup's own, in its place and from its direction; taking
  them out of one of the setup's own features shrinks it, and one with no regions left goes. What's
  left is cut into the features Toolpath can read it as, where the edit is given the way to (`Cut`,
  see `pieces.ts`). A feature a person makes of regions is kept as made, until another edit takes
  some of its regions: then what's left of it is cut like any other's.
*/

export type { FeatureRef }

/** A part's features, as far as a region plan reads them: from the part report. */
export interface SpecFeature {
  featureTag: string
  regionIdxs: ReadonlyArray<number>
  featureType: string
  machiningDirection: PlanDirection
}

const ascending = (regions: Iterable<number>): Array<number> =>
  [...new Set(regions)].sort((a, b) => a - b)

/** A feature of a setup's own on these regions, stamped with the analysis numbering them (D-44). */
const ownFeature = (regions: Iterable<number>, preparationId: string): CustomFeature => ({
  regions: ascending(regions),
  preparationId,
})

const NOT_AN_ACTION: Refused = { refused: { kind: 'notAnAction' } }
/** A part whose analysis numbers no regions (no `preparationId`) states no feature by them (D-39). */
const NOT_BY_REGION: Refused = { refused: { kind: 'notByRegion' } }

/** A feature of the setup's own made of `custom`, stated from the direction `from` is. */
const ownLike = (from: DraftFeature, custom: CustomFeature): OwnFeature =>
  from.direction ? { custom, direction: from.direction } : { custom }

/** What's left of a feature, cut by `cut` along its direction, or kept as one where there's none. */
const piecesLeft = (
  cut: Cut | undefined,
  direction: PlanDirection,
  regions: Array<number>,
): Array<Array<number>> => (cut ? cut(direction, regions) : [regions])

/** What a region edit reads of the part. */
interface RegionRules {
  regionsOf: (tag: string) => ReadonlyArray<number>
  preparationId: string | null
  cut: Cut | undefined
}

/**
 * A setup with these regions taken out of its features — only those cut from `only`, where given.
 * An assigned feature they touch goes, and what's left of it stays in its place as the setup's own,
 * numbered by `preparationId`, cut by `cut`; its own features shrink (`shrunk`), and empty ones go.
 * With no `preparationId` nothing can be stated by region, so an assigned feature is never trimmed:
 * it goes only where every region of it is taken.
 */
const withoutRegions = (
  setup: DraftSetup,
  regions: ReadonlySet<number>,
  { regionsOf, preparationId, cut }: RegionRules,
  only?: PlanDirection,
): DraftSetup => {
  const features = setup.features.flatMap((feature): Array<DraftFeature> => {
    const direction = featureDirection(setup, feature)
    if (only && !sameDirection(direction, only)) {
      return [feature]
    }
    if (!isTagFeature(feature)) {
      return shrunk(feature, regions, cut, direction)
    }
    const own = regionsOf(feature.tag)
    const rest = own.filter((region) => !regions.has(region))
    if (rest.length === own.length || (rest.length > 0 && preparationId === null)) {
      return [feature]
    }
    return rest.length === 0
      ? []
      : piecesLeft(cut, direction, rest).map((piece) =>
          ownLike(feature, ownFeature(piece, preparationId!)),
        )
  })
  const same =
    features.length === setup.features.length &&
    features.every((feature, at) => feature === setup.features[at])
  return same ? setup : { ...setup, features }
}

/**
 * The setups with these regions taken out of every feature, tag or own, as Take Over takes them:
 * what's left of one stays where it was, as one of its setup's own.
 */
export const withoutRegionsEdit = (
  setups: ReadonlyArray<DraftSetup>,
  regions: ReadonlyArray<number>,
  rules: RegionRules,
): Array<DraftSetup> => {
  const taken = new Set(regions)
  return setups.map((setup) => withoutRegions(setup, taken, rules))
}

/**
 * One of a setup's own features with these regions out of it, what's left cut by `cut` in its
 * place, each piece keeping its stamp and direction; empty, it goes, and one that lost any loses its
 * type, which was read off the regions it had.
 */
const shrunk = (
  feature: OwnFeature,
  regions: ReadonlySet<number>,
  cut: Cut | undefined,
  direction: PlanDirection,
): Array<OwnFeature> => {
  const left = feature.custom.regions.filter((region) => !regions.has(region))
  if (left.length === feature.custom.regions.length) {
    return [feature]
  }
  const { featureType: _read, ...rest } = feature.custom
  return piecesLeft(cut, direction, left)
    .filter((piece) => piece.length > 0)
    .map((piece) => ownLike(feature, { ...rest, regions: piece }))
}

/** The faces done, with no kernel named once there are none (as `doneAs` leaves them). */
const withDone = (
  draft: Constraints,
  done: Array<number>,
): Pick<Constraints, 'done' | 'doneKernel'> => ({
  done,
  doneKernel: done.length > 0 ? draft.doneKernel : null,
})

const setupIn = (draft: Constraints, setupId: string): DraftSetup | undefined =>
  draft.setups.find((setup) => setup.id === setupId)

/**
 * Regions stated in a setup as one feature of its own, cut from the frame's direction. They come
 * out of every other feature of the setup; with `share` false (Take Over) out of every other
 * setup's too, and with `share` true (Keep Both) other setups keep them, so they are cut from both.
 * They are no longer done. Refused on a part with no `preparationId`, or for a setup gone.
 */
export const assignRegionsEdit = (
  draft: Constraints,
  frame: FrameRef,
  regions: ReadonlyArray<number>,
  share: boolean,
  rules: RegionRules,
): Constraints | Refused => {
  if (rules.preparationId === null) {
    return NOT_BY_REGION
  }
  if (!setupIn(draft, frame.setupId)) {
    return { refused: GONE }
  }
  const taken = new Set(regions)
  const made: OwnFeature = { custom: ownFeature(regions, rules.preparationId) }
  const setups = draft.setups.map((setup) => {
    const home = setup.id === frame.setupId
    const cleared = share && !home ? setup : withoutRegions(setup, taken, rules)
    return home
      ? { ...cleared, features: [...cleared.features, featureIn(cleared, made, frame.direction)] }
      : cleared
  })
  return {
    ...draft,
    setups,
    ...withDone(
      draft,
      draft.done.filter((region) => !taken.has(region)),
    ),
  }
}

/**
 * A feature's regions edited: the feature, assigned or the setup's own, replaced by these regions as
 * one of the setup's own, from its direction (an assigned feature left as it was stays assigned).
 * One of the setup's own keeps its place. Its regions leave every other feature of its setup; of
 * other setups' features, only the regions it gains leave (Take Over), so a region it shared stays
 * shared. Regions it loses are let go. With no regions, the feature goes. With `into`, another
 * setup, the edited feature goes there instead, from the same direction, and its regions leave both
 * setups' features; a direction that setup does not reach is refused by `applyDraftAction`.
 *
 * Refused on a part with no `preparationId`; for a setup gone or a feature not in it; and for one
 * of the setup's own made on another analysis (D-44), whose regions name other faces under this
 * one: it can only be let go, and made again.
 */
export const editFeatureEdit = (
  draft: Constraints,
  setupId: string,
  feature: FeatureRef,
  regions: ReadonlyArray<number>,
  rules: RegionRules,
  into?: string,
): Constraints | Refused => {
  const { preparationId } = rules
  if (preparationId === null) {
    return NOT_BY_REGION
  }
  const home = setupIn(draft, setupId)
  if (!home) {
    return { refused: GONE }
  }
  const index = featureIndex(home, feature)
  if (index < 0) {
    return NOT_AN_ACTION
  }
  const found = home.features[index]!
  const own = isTagFeature(found) ? null : found.custom
  if (own && own.preparationId !== preparationId) {
    return { refused: { kind: 'staleFeature' } }
  }
  const landing = into === undefined ? home : setupIn(draft, into)
  if (!landing) {
    return { refused: GONE }
  }
  const direction = featureDirection(home, found)
  const before = ascending(isTagFeature(found) ? rules.regionsOf(found.tag) : own!.regions)
  const next = ascending(regions)
  const same = next.length === before.length && next.every((region, i) => region === before[i])
  if (!own && same && landing === home) {
    return draft
  }
  // A type read off the regions holds while they do, as one moved `into` another setup.
  const custom =
    same && own?.featureType
      ? { ...ownFeature(next, preparationId), featureType: own.featureType }
      : ownFeature(next, preparationId)
  const all = new Set(next)
  const gained = new Set(next.filter((region) => !before.includes(region)))
  const setups = draft.setups.map((each) => {
    const edited = featureIn(each, { custom }, direction)
    if (each.id === landing.id && landing !== home) {
      const cleared = withoutRegions(each, all, rules)
      return next.length === 0 ? cleared : { ...cleared, features: [...cleared.features, edited] }
    }
    if (each !== home) {
      return withoutRegions(each, gained, rules)
    }
    const others = { ...each, features: each.features.filter((_, i) => i !== index) }
    const cleared = withoutRegions(others, all, rules)
    if (next.length === 0 || landing !== home) {
      return cleared
    }
    const features = [...cleared.features]
    features.splice(own ? Math.min(index, features.length) : features.length, 0, edited)
    return { ...cleared, features }
  })
  return {
    ...draft,
    setups,
    ...withDone(
      draft,
      draft.done.filter((region) => !all.has(region)),
    ),
  }
}

/**
 * One of a setup's own features let go: Toolpath decides its regions again. Refused for a setup
 * gone, or a place it has no feature of its own at.
 */
export const unassignCustomEdit = (
  draft: Constraints,
  setupId: string,
  index: number,
): Constraints | Refused => {
  const home = setupIn(draft, setupId)
  if (!home) {
    return { refused: GONE }
  }
  if (featureIndex(home, { custom: index }) < 0) {
    return NOT_AN_ACTION
  }
  return {
    ...draft,
    setups: draft.setups.map((each) =>
      each === home ? { ...each, features: each.features.filter((_, i) => i !== index) } : each,
    ),
  }
}

/**
 * Regions open: in no feature of any setup, and not done. Toolpath decides them. With `frame`, they
 * leave only the features of that setup cut from that frame's direction — what's left of an assigned
 * feature stays as one of its own — and the rest and the faces done keep them.
 */
export const openRegionsEdit = (
  draft: Constraints,
  regions: ReadonlyArray<number>,
  rules: RegionRules,
  frame?: FrameRef,
): Constraints => {
  const released = new Set(regions)
  if (frame !== undefined) {
    return {
      ...draft,
      setups: draft.setups.map((setup) =>
        setup.id === frame.setupId
          ? withoutRegions(setup, released, rules, frame.direction)
          : setup,
      ),
    }
  }
  return {
    ...draft,
    setups: draft.setups.map((setup) => withoutRegions(setup, released, rules)),
    ...withDone(
      draft,
      draft.done.filter((region) => !released.has(region)),
    ),
  }
}

/** A custom feature's key where the app lists it beside assigned features: never stored. */
export const customKey = (setupId: string, index: number): string => `custom:${setupId}:${index}`

/** Every setup's own features, keyed, with the setup they're in and their direction. */
export const customFeaturesOf = (
  setups: ReadonlyArray<DraftSetup>,
): Array<{
  key: string
  setupId: string
  index: number
  direction: PlanDirection
  regions: Array<number>
}> =>
  setups.flatMap((setup) =>
    setup.features.flatMap((feature, index) =>
      isTagFeature(feature)
        ? []
        : [
            {
              key: customKey(setup.id, index),
              setupId: setup.id,
              index,
              direction: featureDirection(setup, feature),
              regions: feature.custom.regions,
            },
          ],
    ),
  )

const SAME_DIRECTION = Math.cos((0.1 * Math.PI) / 180)
const sameWay = (a: PlanDirection, b: PlanDirection): boolean =>
  a.x * b.x + a.y * b.y + a.z * b.z >= SAME_DIRECTION

/** A feature as a plan spec states it: its regions, its type where known, its direction where its own. */
export interface SpecFeatureStatement {
  regions: Array<number>
  featureType?: string
  /** The direction it is cut from, where that is not its setup's (Engine API, a 3+2 setup's tilt). */
  direction?: PlanDirection
}

/** The Engine's plan spec, as far as quoting states one. */
export interface PlanSpecStatement {
  preparationId: string
  skippedRegions?: Array<number>
  setups?: Array<{
    direction: PlanDirection
    /** How the setup holds the part. Its machine and crib, in the Engine's terms, are the app's to add. */
    workholding: Workholding
    /** How far apart its vise grips the part, where the setup states that (Engine API, experimental). */
    viseGrip?: ViseGrip
    exclusiveRegions?: Array<number>
    features?: Array<SpecFeatureStatement>
  }>
  /** The directions Toolpath may add setups in; absent for any, `[]` for none. */
  additionalDirections?: Array<PlanDirection>
  /** Threads stated on holes, one entry per hole (`regionThreadingOf`); absent for none. */
  regionThreading?: Array<RegionThreadingStatement>
}

/** Where a feature of a plan spec came from: the setup it is stated in, and the feature there. */
export type SpecSource = FeaturePlace

/**
 * The Engine's weight on each `regionThreading` entry toward `MAX_SPEC_REGIONS`, and so the most
 * entries one spec holds: an entry, its thread written out, is as long as 50 region indices.
 */
const THREADING_ENTRY_WEIGHT = 50

/** A draft's plan spec, where each feature in it came from, and what it could not state. */
export interface DraftPlanSpec {
  spec: PlanSpecStatement
  /**
   * `sources[i][j]` is where `spec.setups[i].features[j]` came from: a refusal names a feature by
   * that place in the spec as sent (D-26).
   */
  sources: Array<Array<SpecSource>>
  /**
   * Assigned features the part's report does not have, so not stated by their regions: a plan sent
   * without them would quietly leave them out.
   */
  unstated: Array<AssignedFeature>
  /**
   * Whether the spec holds more region indices, over all its lists, than the Engine takes in one
   * (20,000, each thread entry counting 50): sent, it would be refused.
   */
  tooManyRegions: boolean
}

/** A feature as a plan spec states it, where it came from, and whether it is its setup's own. */
interface SpecEntry {
  stated: SpecFeatureStatement
  source: SpecSource
  own: boolean
}

/** What of a draft a plan spec states. */
export type SpecDraft = Pick<Constraints, 'setups' | 'mayAddSetups' | 'done' | 'threads'>

/**
 * The plan spec of a draft: one stated setup per setup, in order (Toolpath's `statedSetup` `k` is
 * setup `k`), held in its direction with its workholding (and vise grip, where it states one) and
 * listing its features in order, each with its direction where that is not the setup's: an
 * assigned feature as its regions and type, read from the part; one of the setup's own as its
 * regions, with the type it carries (a feature a plan cut), else a type only where they are exactly
 * one feature read from its direction, and exclusive to the setup unless another setup states them
 * too. A 3+2 setup with no features states
 * none, for Toolpath to choose its tilts. Done regions are skipped, and a feature left with none is
 * not stated. Threads stated on holes under this analysis go hole by hole (`regionThreadingOf`).
 * Toolpath may add setups in any direction after the last where the plan says so
 * (`mayAddSetups`), else in none (`[]`). A draft of no setups states no `setups`, for Toolpath to
 * plan them, and lets it add any.
 */
export const planSpecOf = (
  draft: SpecDraft,
  preparationId: string,
  features: ReadonlyArray<SpecFeature>,
): DraftPlanSpec => {
  const byTag = new Map(features.map((feature) => [tagKey(feature.featureTag), feature]))
  const done = new Set(draft.done)
  const unstated: DraftPlanSpec['unstated'] = []
  // Ignore outranks any statement: a skipped region is in no feature, nor exclusive.
  const kept = (regions: Iterable<number>) =>
    ascending(regions).filter((region) => !done.has(region))
  const stated = draft.setups.map((setup) => {
    const all = setup.features.flatMap((feature, index): Array<SpecEntry> => {
      const direction = featureDirection(setup, feature)
      /** Regions as one feature read from its direction, typed only where they are exactly one. */
      const typed = (regions: Array<number>) => {
        const reading = features.find(
          (each) =>
            sameWay(each.machiningDirection, direction) &&
            each.regionIdxs.length === regions.length &&
            regions.every((region) => each.regionIdxs.includes(region)),
        )
        return reading ? { regions, featureType: reading.featureType } : { regions }
      }
      const way = sameDirection(direction, setup.direction)
        ? {}
        : { direction: copyDirection(direction) }
      if (isTagFeature(feature)) {
        const read = byTag.get(tagKey(feature.tag))
        if (!read) {
          unstated.push({ setupId: setup.id, tag: feature.tag })
          return []
        }
        const regions = kept(read.regionIdxs)
        const whole = regions.length === read.regionIdxs.length
        return regions.length === 0
          ? []
          : [
              {
                stated: {
                  ...(whole ? { regions, featureType: read.featureType } : typed(regions)),
                  ...way,
                },
                source: { setupId: setup.id, feature: { tag: feature.tag } },
                own: false,
              },
            ]
      }
      const regions = kept(feature.custom.regions)
      const { featureType } = feature.custom
      return regions.length === 0
        ? []
        : [
            {
              stated: {
                ...(featureType && regions.length === feature.custom.regions.length
                  ? { regions, featureType }
                  : typed(regions)),
                ...way,
              },
              source: { setupId: setup.id, feature: { custom: index } },
              own: true,
            },
          ]
    })
    const { direction, workholding, viseGrip } = setup
    return { direction, workholding, viseGrip, all }
  })
  // The setups that state each region in a feature.
  const holders = new Map<number, Set<number>>()
  stated.forEach(({ all }, at) =>
    all
      .flatMap(({ stated: each }) => each.regions)
      .forEach((region) => holders.set(region, (holders.get(region) ?? new Set()).add(at))),
  )
  const spec: PlanSpecStatement = { preparationId }
  if (draft.done.length > 0) {
    spec.skippedRegions = ascending(draft.done)
  }
  // A draft of no setups states none: `setups: []` would say it has none.
  if (stated.length > 0) {
    spec.setups = stated.map(({ direction, workholding, viseGrip, all }, at) => {
      // Exclusive only where no other setup states the region too (multi-touch is exclusive to none).
      const exclusive = ascending(
        all.filter(({ own }) => own).flatMap(({ stated: each }) => each.regions),
      ).filter((region) => [...(holders.get(region) ?? [])].every((setupAt) => setupAt === at))
      return {
        direction,
        workholding,
        ...(viseGrip ? { viseGrip: { min: viseGrip.min, max: viseGrip.max } } : {}),
        ...(exclusive.length > 0 ? { exclusiveRegions: exclusive } : {}),
        ...(all.length > 0 ? { features: all.map(({ stated: each }) => each) } : {}),
      }
    })
  }
  if (stated.length > 0 && !draft.mayAddSetups) {
    spec.additionalDirections = []
  }
  const threading = regionThreadingOf(draft.threads, preparationId)
  if (threading.length > 0) {
    spec.regionThreading = threading
  }
  // A region of a feature exclusive to its setup is in two lists, and the Engine counts both.
  const count =
    threading.length * THREADING_ENTRY_WEIGHT +
    (spec.skippedRegions?.length ?? 0) +
    (spec.setups ?? []).reduce(
      (sum, setup) =>
        sum +
        (setup.exclusiveRegions?.length ?? 0) +
        (setup.features ?? []).reduce((each, feature) => each + feature.regions.length, 0),
      0,
    )
  return {
    spec,
    sources: stated.map(({ all }) => all.map(({ source }) => source)),
    unstated,
    // At 50 each, the count passes the cap before the threads pass 400 (the Engine's `MAX_REGION_THREADING`).
    tooManyRegions: count > MAX_SPEC_REGIONS,
  }
}

/**
 * Each setup's own features, in draft order, with the analysis each was made on and the direction
 * it is cut from where not the setup's: what a draft states beyond its assigned tags.
 */
export const customBySetup = (
  setups: ReadonlyArray<DraftSetup>,
): Array<{ direction: PlanDirection; features: Array<OwnFeature> }> =>
  setups
    .map((setup) => ({
      direction: setup.direction,
      features: setup.features.flatMap((feature) =>
        isTagFeature(feature)
          ? []
          : [ownLike(feature, { ...feature.custom, regions: ascending(feature.custom.regions) })],
      ),
    }))
    .filter((setup) => setup.features.length > 0)

/**
 * The places of a setup's own features numbered by another analysis than `preparationId` (D-44):
 * sent under this one they'd name other faces, so Apply refuses until they're made again.
 */
export const staleCustomOf = (
  setups: ReadonlyArray<DraftSetup>,
  preparationId: string | null,
): Array<{ setupId: string; index: number }> =>
  preparationId === null
    ? []
    : setups.flatMap((setup) =>
        setup.features.flatMap((feature, index) =>
          !isTagFeature(feature) && feature.custom.preparationId !== preparationId
            ? [{ setupId: setup.id, index }]
            : [],
        ),
      )

/**
 * Adopt's Confirm, one edit: features Toolpath read stated in a setup by tag, each from the
 * direction it is read from (`directionOf`, else the frame's), and features taken out of it (by
 * tag, or one of its own by place). A pinned feature leaves any other setup, and its regions leave
 * every other feature of this one; with `share` false (Take Over) every other setup's too, what's
 * left of a feature there staying as one of its own, and with `share` true (Keep Both) other setups
 * keep them, so they are cut from both. They are no longer ignored. Taken out, a feature leaves only
 * this setup. Refused for a setup gone; a direction it does not reach is refused by
 * `applyDraftAction`, as any assignment's is.
 */
export const adoptEdit = (
  draft: Constraints,
  frame: FrameRef,
  pin: ReadonlyArray<string>,
  takeOut: ReadonlyArray<FeatureRef>,
  share: boolean,
  rules: RegionRules & { directionOf?: (tag: string) => PlanDirection | undefined },
): Constraints | Refused => {
  if (!setupIn(draft, frame.setupId)) {
    return { refused: GONE }
  }
  const outTags = new Set(takeOut.flatMap((each) => ('tag' in each ? [tagKey(each.tag)] : [])))
  const outOwn = new Set(takeOut.flatMap((each) => ('custom' in each ? [each.custom] : [])))
  const pinned = [...new Map(pin.map((tag) => [tagKey(tag), tag])).values()].filter(
    (tag) => !outTags.has(tagKey(tag)),
  )
  const pinnedKeys = new Set(pinned.map(tagKey))
  const taken = new Set(pinned.flatMap((tag) => [...rules.regionsOf(tag)]))
  const setups = draft.setups.map((setup) => {
    const home = setup.id === frame.setupId
    const kept = setup.features.filter((feature, i) =>
      isTagFeature(feature)
        ? !pinnedKeys.has(tagKey(feature.tag)) && !(home && outTags.has(tagKey(feature.tag)))
        : !(home && outOwn.has(i)),
    )
    const left = kept.length === setup.features.length ? setup : { ...setup, features: kept }
    if (!home) {
      return share ? left : withoutRegions(left, taken, rules)
    }
    const cleared = withoutRegions(left, taken, rules)
    return {
      ...cleared,
      features: [
        ...cleared.features,
        ...pinned.map((tag) =>
          featureIn(cleared, { tag }, rules.directionOf?.(tag) ?? frame.direction),
        ),
      ],
    }
  })
  return {
    ...draft,
    setups,
    ...withDone(
      draft,
      draft.done.filter((region) => !taken.has(region)),
    ),
  }
}

/**
 * The tray's Ignore Confirm, one edit: regions ignored, each leaving every feature it is in (what's
 * left of a pinned feature staying as one of its setup's own), and others no longer ignored.
 */
export const ignoreRegionsEdit = (
  draft: Constraints,
  ignore: ReadonlyArray<number>,
  unignore: ReadonlyArray<number>,
  kernel: string | null,
  rules: RegionRules,
): Constraints => {
  const added = new Set(ignore)
  const dropped = new Set(unignore)
  const done = ascending([
    ...currentFor(draft.done, draft.doneKernel, kernel).filter((region) => !dropped.has(region)),
    ...added,
  ])
  return {
    ...draft,
    setups:
      added.size > 0
        ? draft.setups.map((setup) => withoutRegions(setup, added, rules))
        : draft.setups,
    done,
    doneKernel: done.length > 0 ? kernel : null,
  }
}

/**
 * A setup with these regions out of its own features only — those cut from `only`, where given —
 * what's left cut by `cut`.
 */
const ownWithout = (
  setup: DraftSetup,
  regions: ReadonlySet<number>,
  cut: Cut | undefined,
  only?: PlanDirection,
): DraftSetup => {
  const features = setup.features.flatMap((feature): Array<DraftFeature> =>
    isTagFeature(feature) || (only && !sameDirection(featureDirection(setup, feature), only))
      ? [feature]
      : shrunk(feature, regions, cut, featureDirection(setup, feature)),
  )
  return features.length === setup.features.length &&
    features.every((feature, at) => feature === setup.features[at])
    ? setup
    : { ...setup, features }
}

/**
 * A draft kept to the region rules after any edit, however it was made: the regions of a feature
 * newly stated in a setup leave the setup's own features (one feature per region per setup) — only
 * those cut from its direction, with `share` (Keep Both), so another frame keeps them too, as the
 * Engine allows of features stated; regions ignored leave every setup's own features; and with nothing ignored, no kernel is named.
 * What's left of a setup's own feature is cut by `cut`.
 */
export const keptToRegionRules = (
  before: Constraints,
  after: Constraints,
  regionsOf: (tag: string) => ReadonlyArray<number>,
  cut: Cut | undefined,
  share = false,
): Constraints => {
  const had = new Map(
    before.setups.map((setup) => [
      setup.id,
      new Set(setup.features.flatMap((each) => (isTagFeature(each) ? [tagKey(each.tag)] : []))),
    ]),
  )
  const done = new Set(after.done)
  const setups = after.setups.map((setup) => {
    const gained = setup.features.filter(
      (feature): feature is TagFeature =>
        isTagFeature(feature) && !had.get(setup.id)?.has(tagKey(feature.tag)),
    )
    const taken = (features: ReadonlyArray<TagFeature>) =>
      new Set(features.flatMap((feature) => [...regionsOf(feature.tag)]))
    const trimmed = share
      ? gained.reduce(
          (all, feature) =>
            ownWithout(all, taken([feature]), cut, featureDirection(setup, feature)),
          setup,
        )
      : ownWithout(setup, taken(gained), cut)
    return ownWithout(trimmed, done, cut)
  })
  const unchanged = setups.every((setup, at) => setup === after.setups[at])
  const draft = unchanged ? after : { ...after, setups }
  return draft.done.length === 0 && draft.doneKernel !== null
    ? { ...draft, doneKernel: null }
    : draft
}

/**
 * Setups with the features a plan cut as stated by region, which are no features of the part's,
 * each made one of its setup's own in its place and from its direction, its regions and type as the
 * plan cut them; and every region so stated. With no `preparationId` nothing can be stated by
 * region, so they stay assigned by tag, which a `setupPlan` carries.
 */
export const withTrimmedAsOwn = (
  setups: ReadonlyArray<DraftSetup>,
  trimmed: ReadonlyArray<Pick<TrimmedFeature, 'featureTag' | 'featureType' | 'regionIdxs'>>,
  preparationId: string | null,
): { setups: Array<DraftSetup>; regions: Set<number> } => {
  const byTag = new Map(trimmed.map((each) => [tagKey(each.featureTag), each]))
  const regions = new Set<number>()
  if (byTag.size === 0 || preparationId === null) {
    return { setups: [...setups], regions }
  }
  const next = setups.map((setup) => {
    const features = setup.features.flatMap((feature): Array<DraftFeature> => {
      const cut = isTagFeature(feature) ? byTag.get(tagKey(feature.tag)) : undefined
      if (!cut) {
        return [feature]
      }
      if (cut.regionIdxs.length === 0) {
        return []
      }
      const custom = { ...ownFeature(cut.regionIdxs, preparationId), featureType: cut.featureType }
      custom.regions.forEach((region) => regions.add(region))
      return [ownLike(feature, custom)]
    })
    return features.every((feature, at) => feature === setup.features[at]) &&
      features.length === setup.features.length
      ? setup
      : { ...setup, features }
  })
  return { setups: next, regions }
}
