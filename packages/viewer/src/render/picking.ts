import type { FaceAxis } from './face-axis.js'
import { Matrix3, Vector3, type Camera, type Matrix4 } from 'three'
import { directionAt } from '../model/directions.js'
import type { FeatureTag, PartModel, Vec3 } from '../model/types.js'
import { bestOwner, rankOwners } from './selection.js'
import type { SharpCorner } from './sharp-corners.js'

/**
 * Which modifier keys were down when the pick happened.
 *
 * Reported rather than interpreted: "hold this to add to the selection" is a
 * platform convention — command on a Mac, control everywhere else — and which
 * key means what belongs to the app, not to a viewport.
 */
export interface PickModifiers {
  readonly alt: boolean
  readonly ctrl: boolean
  readonly meta: boolean
  readonly shift: boolean
  /** The right button, on a click that did not become a pan. */
  readonly secondary: boolean
}

export const NO_MODIFIERS: PickModifiers = {
  alt: false,
  ctrl: false,
  meta: false,
  shift: false,
  secondary: false,
}

/** A browser-viewport point, for placing an application-owned hover card. */
export interface PointerLocation {
  readonly clientX: number
  readonly clientY: number
}

/**
 * A pointer event on the part, resolved to the face it landed on and the
 * features that own it.
 *
 * `owners` travels alongside `best` on purpose. A click resolves to five to
 * eight readings and the ranking puts one of them up; that is a *default*, not
 * a claim of correctness, and a consumer that was handed only the winner could
 * not offer the alternatives it silently discarded.
 */
export interface PartPick {
  readonly region: number
  /** Every feature owning the face, in report order. */
  readonly owners: readonly FeatureTag[]
  /** The same set, ranked for this click. Filtered by an active direction. */
  readonly ranked: readonly FeatureTag[]
  /** The ranked pick, or `null` when nothing here is reachable that way. */
  readonly best: FeatureTag | null
  readonly triangleIndex: number
  readonly point: readonly [number, number, number]
  /** The surface's outward normal in world space — the plane under the cursor. */
  readonly normal: readonly [number, number, number]
  /**
   * The clicked face's own axis, in the part's coordinates (`faceAxisOf`): a flat face's outward
   * normal, a round face's axis from the end facing the camera, null for any other face. Read on a
   * click from `<PartMesh>`, never on a hover.
   */
  readonly faceAxis?: FaceAxis | null
  /** Browser coordinates when the pick came from `<PartMesh>`. */
  readonly pointer?: PointerLocation
  readonly modifiers: PickModifiers
  /**
   * Whether this click completed a double click on the part.
   *
   * Reported rather than interpreted, for the same reason the modifiers are:
   * what a second click means belongs to the app. A viewer that decided —
   * withholding the pick so a double click could not disturb the selection —
   * would be right for a list that walks through a face's readings and wrong
   * for an editor where clicking a face twice puts it in and takes it out
   * again. Both are ordinary, and only the app knows which one it is showing.
   *
   * The viewport still acts on the gesture itself: `retargetOnDoubleClick`
   * re-aims the orbit, which is a question about the view rather than about the
   * part, and is nobody else's to answer.
   */
  readonly doubled: boolean
  /**
   * The sharp corner under the pointer, when `<PartMesh sharpCorners>` is
   * drawing them and the pointer is on one: within a few pixels of it, on one
   * of the two faces that meet there. The face is still `region`; this says the
   * pointer is on the corner drawn over it.
   */
  readonly sharpCorner?: SharpCorner
}

/** A raycast that never hits, for drawings the pointer passes through. */
export const ignoreRay = (): void => undefined

/** A unit vector from the part toward the camera, for the owner ranking. */
export function viewDirection(camera: Camera, target: Vector3): Vec3 {
  const { x, y, z } = camera.position
  const dx = x - target.x
  const dy = y - target.y
  const dz = z - target.z
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz)

  if (length === 0) return { x: 0, y: 0, z: 1 }
  return { x: dx / length, y: dy / length, z: dz / length }
}

const IDENTITY = new Matrix3()

/**
 * Turns a mesh's surface normal into the world, or a world direction, such as the view, into the
 * mesh's frame (`toMesh`), by `matrixWorld`. Returned as it is when the mesh is not turned,
 * so an unplaced part's pick is exactly what its mesh reports.
 */
export const turnDirection = (direction: Vec3, matrixWorld: Matrix4, toMesh = false): Vec3 => {
  const turn = toMesh
    ? new Matrix3().setFromMatrix4(matrixWorld).invert()
    : new Matrix3().getNormalMatrix(matrixWorld)
  if (turn.equals(IDENTITY)) return direction
  const { x, y, z } = new Vector3(direction.x, direction.y, direction.z)
    .applyMatrix3(turn)
    .normalize()
  return { x, y, z }
}

export interface BuildPickInput {
  readonly model: PartModel
  readonly region: number
  readonly triangleIndex: number
  readonly point: readonly [number, number, number]
  readonly normal: readonly [number, number, number]
  readonly pointer?: PointerLocation
  readonly modifiers?: PickModifiers
  /**
   * The machining direction the pick is scoped to, as an index into
   * `candidateDirections`, or past them into `tiltDirections`
   * (`activeDirectionOf`). Narrows the owners to two, one, or **none** — the
   * empty case is real, and reads as "nothing here in this direction" rather
   * than as a pick that missed.
   */
  readonly activeDirection?: number | null
  readonly viewDirection?: Vec3 | null
  /** Whether this click completed a double click. Defaults to `false`. */
  readonly doubled?: boolean
  /**
   * The features the pick may name, for a surface drawn on behalf of some of its owners only:
   * an exploded piece. Matched without regard to case. Those owning the face are its owners;
   * where none of them do, the scope's own features are.
   */
  readonly scope?: readonly FeatureTag[]
}

/** The face's owners within a scope, in report order, else the scope's features. */
const scopedOwners = (
  model: PartModel,
  owners: readonly FeatureTag[],
  scope: readonly FeatureTag[],
): readonly FeatureTag[] => {
  const wanted = new Set(scope.map((tag) => tag.toLowerCase()))
  const owning = owners.filter((tag) => wanted.has(tag.toLowerCase()))
  return owning.length > 0
    ? owning
    : model.features.map((feature) => feature.tag).filter((tag) => wanted.has(tag.toLowerCase()))
}

export function buildPick(input: BuildPickInput): PartPick {
  const { model, region } = input
  const owning = model.regionIndex.featuresForRegion(region)
  const owners = input.scope ? scopedOwners(model, owning, input.scope) : owning
  const context = {
    activeDirection:
      input.activeDirection == null ? null : directionAt(model, input.activeDirection),
    viewDirection: input.viewDirection ?? null,
  }

  return {
    region,
    owners,
    ranked: rankOwners(model, owners, context),
    best: bestOwner(model, owners, context),
    triangleIndex: input.triangleIndex,
    point: input.point,
    normal: input.normal,
    ...(input.pointer === undefined ? {} : { pointer: input.pointer }),
    modifiers: input.modifiers ?? NO_MODIFIERS,
    doubled: input.doubled ?? false,
  }
}

/**
 * The owner to focus for a click, given what the last click focused.
 *
 * Clicking the same face again walks its readings — the standard CAD escape
 * hatch for an ambiguous click — while a click on a different face starts from
 * that face's own best answer.
 */
export function focusForPick(
  pick: PartPick,
  previousRegion: number | null,
  previousFocus: FeatureTag | null,
): FeatureTag | null {
  if (pick.ranked.length === 0) return null
  if (previousRegion !== pick.region) return pick.best

  const index = previousFocus === null ? -1 : pick.ranked.indexOf(previousFocus)
  return pick.ranked[(index + 1) % pick.ranked.length] ?? pick.best
}
