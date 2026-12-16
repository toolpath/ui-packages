import type { PartModel, PartModelFeature, Vec3 } from './types.js'

/** Component tolerance for matching a direction. The data is exact; floats. */
const EPSILON = 1e-6

export interface DirectionGroup {
  /**
   * The direction's `activeDirection` (`activeDirectionOf`): its position in
   * `candidateDirections`, or for a tilt group past them, in `tiltDirections`.
   * `-1` for the group holding features whose direction is among neither — which
   * no observed report produces, but which must not silently drop features if one
   * ever does.
   */
  readonly index: number
  readonly direction: Vec3
  readonly features: readonly PartModelFeature[]
  /** One of `tiltDirections`: a part is never set up along it. Absent for any other group. */
  readonly tilt?: true
}

export function sameDirection(a: Vec3, b: Vec3): boolean {
  return (
    Math.abs(a.x - b.x) < EPSILON && Math.abs(a.y - b.y) < EPSILON && Math.abs(a.z - b.z) < EPSILON
  )
}

/** The index of a direction in `candidateDirections`, or `-1`. */
export function directionIndexOf(
  model: Pick<PartModel, 'candidateDirections'>,
  direction: Vec3,
): number {
  return model.candidateDirections.findIndex((candidate) => sameDirection(candidate, direction))
}

/**
 * The `activeDirection` that scopes picks to a direction: its index in
 * `candidateDirections`, else its index in `tiltDirections` past them, else null.
 */
export function activeDirectionOf(
  model: Pick<PartModel, 'candidateDirections' | 'tiltDirections'>,
  direction: Vec3,
): number | null {
  const candidate = directionIndexOf(model, direction)
  if (candidate !== -1) return candidate
  const tilt = (model.tiltDirections ?? []).findIndex((each) => sameDirection(each, direction))
  return tilt === -1 ? null : model.candidateDirections.length + tilt
}

/** The direction an `activeDirection` names (`activeDirectionOf`), or null for none. */
export function directionAt(
  model: Pick<PartModel, 'candidateDirections' | 'tiltDirections'>,
  index: number,
): Vec3 | null {
  const candidates = model.candidateDirections.length
  return (
    (index < candidates
      ? model.candidateDirections[index]
      : model.tiltDirections?.[index - candidates]) ?? null
  )
}

/**
 * Features by machining direction, in `candidateDirections` order, then one
 * group for each of `tiltDirections` with features (marked `tilt`).
 *
 * A report read for no tilt has every feature's `machiningDirection` among
 * `candidateDirections` — zero exceptions across 1122 features on three parts —
 * so the unmatched group is defensive rather than expected. Candidate groups are
 * returned even when empty, since a direction with no features is still a
 * direction the part can be set up in; a tilt direction is not one.
 */
export function groupByDirection(model: PartModel): readonly DirectionGroup[] {
  const groups = model.candidateDirections.map((direction, index) => ({
    index,
    direction,
    features: [] as PartModelFeature[],
  }))
  const tilts = (model.tiltDirections ?? []).map((direction, at) => ({
    index: groups.length + at,
    direction,
    features: [] as PartModelFeature[],
    tilt: true as const,
  }))
  const unmatched: PartModelFeature[] = []

  for (const feature of model.features) {
    const index = activeDirectionOf(model, feature.machiningDirection)
    const group = index === null ? undefined : (groups[index] ?? tilts[index - groups.length])

    if (group) group.features.push(feature)
    else unmatched.push(feature)
  }

  const all = [...groups, ...tilts.filter((group) => group.features.length > 0)]
  if (unmatched.length === 0) return all
  return [...all, { index: -1, direction: { x: 0, y: 0, z: 0 }, features: unmatched }]
}

/**
 * A direction as a label: `+Z` when it is an axis, three decimals otherwise.
 *
 * Not every direction is axis-aligned — real parts report tilted ones, a 36°
 * five-axis setup among them — so the general form is the fallback rather than
 * an error case.
 */
export function directionLabel(direction: Vec3): string {
  const axes = [
    ['X', direction.x],
    ['Y', direction.y],
    ['Z', direction.z],
  ] as const

  const nonZero = axes.filter(([, value]) => Math.abs(value) > EPSILON)
  const [axis] = nonZero

  if (nonZero.length === 1 && axis && Math.abs(Math.abs(axis[1]) - 1) < EPSILON) {
    return `${axis[1] > 0 ? '+' : '−'}${axis[0]}`
  }

  return axes.map(([, value]) => trim(value)).join(', ')
}

/** Three decimals, without the trailing zeros that make a vector unreadable. */
function trim(value: number): string {
  return Number.parseFloat(value.toFixed(3)).toString()
}
