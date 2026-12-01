import type { HoleThreadSize } from '../holes/holes'
import type { PlanDirection, TrimmedFeature } from './plan'

/*
  What is not machined, and why, read the one way every page reads it: a feature is not machined when
  nothing in the plan cuts its faces (`classifyFaces`). Toolpath's own per-setup `unmachined` lists
  are one reason among several, not the definition: they miss a feature no setup took on at all.
*/

/**
 * Why a feature is left: Toolpath gave it to a setup whose passes leave it (`planned`); left it out of
 * every setup (`leftOut`, with a setup facing its way, if one does); no feature includes the face; or
 * a pass roughs it but none finishes it (`notFinished`). Setups by index. The app words each kind.
 */
export type NotMachinedWhy =
  | { kind: 'planned'; setup: number }
  | { kind: 'leftOut'; setup: number | null }
  | { kind: 'noFeature' }
  | { kind: 'notFinished'; setup: number }

/** A feature (or a face no feature includes) the plan leaves, as the DFM check stores it. */
export interface NotMachinedFeature {
  /** Null for a face no feature includes. */
  tag: string | null
  /** The analysis's feature type, `blind_hole`; absent for a face no feature includes. */
  type?: string
  /** The faces left, and their area (mm²). */
  regions: Array<number>
  area: number
  why: NotMachinedWhy
  /** Its machining direction. */
  direction?: PlanDirection
  /**
   * For a hole: its bore and depth, mm — and the thread the model draws in it, where it does
   * (absent on features kept before threads were).
   */
  hole?: { diameter: number; depth: number; thread?: HoleThreadSize }
}

/** A setup as Toolpath plans it: enough to say why a feature is left. */
interface PlannedSetup {
  idx?: number
  direction?: PlanDirection | null
  unmachined?: ReadonlyArray<string> | null
  actions: ReadonlyArray<{ featureTags?: ReadonlyArray<string> | null }>
}

const indexOf = (setups: ReadonlyArray<PlannedSetup>, at: number): number => setups[at]!.idx ?? at

/** Two directions alike to within rounding: a feature's and a setup's are read separately. */
const alike = (a: PlanDirection, b: PlanDirection): boolean =>
  a.x * b.x + a.y * b.y + a.z * b.z > 0.9999

/** A direction looking up at the part: work cut from below. */
export const isFromBelow = (direction: PlanDirection | null | undefined): boolean =>
  (direction?.z ?? 0) < -0.5

/**
 * Why a feature nothing machines is left. A setup that took on a feature the plan trimmed from it
 * and left that names the trimmed feature, not this one: with `left`, the faces left and the plan's
 * trimmed features, a setup planned them where the trimmed features it left hold every one of them.
 */
export const whyOf = (
  tag: string | null,
  setups: ReadonlyArray<PlannedSetup>,
  direction: PlanDirection | null,
  left?: {
    regions: ReadonlyArray<number>
    trimmed: ReadonlyArray<Pick<TrimmedFeature, 'featureTag' | 'regionIdxs'>>
  },
): NotMachinedWhy => {
  if (tag === null) {
    return { kind: 'noFeature' }
  }
  const faces = left?.regions ?? []
  const planned = setups.findIndex((setup) => {
    const leftHere = new Set((setup.unmachined ?? []).map((each) => each.toLowerCase()))
    if (leftHere.has(tag.toLowerCase())) {
      return true
    }
    const held = new Set(
      (left?.trimmed ?? [])
        .filter((feature) => leftHere.has(feature.featureTag.toLowerCase()))
        .flatMap((feature) => feature.regionIdxs),
    )
    return faces.length > 0 && faces.every((region) => held.has(region))
  })
  if (planned >= 0) {
    return { kind: 'planned', setup: indexOf(setups, planned) }
  }
  const facing = direction
    ? setups.findIndex((setup) => setup.direction && alike(setup.direction, direction))
    : -1
  return { kind: 'leftOut', setup: facing >= 0 ? indexOf(setups, facing) : null }
}

/** What a setup roughs but no pass finishes: on its `unmachined` list, yet one of its passes cuts it. */
export const notFinishedIn = (setup: PlannedSetup): Array<string> => {
  const cut = new Set(
    setup.actions.flatMap((action) => action.featureTags ?? []).map((tag) => tag.toLowerCase()),
  )
  return [...new Set(setup.unmachined ?? [])].filter((tag) => cut.has(tag.toLowerCase()))
}

/** Every feature a plan roughs but never finishes, each once, with the first setup that roughs it. */
export const notFinishedOf = (
  setups: ReadonlyArray<PlannedSetup>,
): Array<{ tag: string; setup: number }> => {
  const seen = new Set<string>()
  return setups.flatMap((setup, at) =>
    notFinishedIn(setup).flatMap((tag) => {
      if (seen.has(tag.toLowerCase())) {
        return []
      }
      seen.add(tag.toLowerCase())
      return [{ tag, setup: indexOf(setups, at) }]
    }),
  )
}
