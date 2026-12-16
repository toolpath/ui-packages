import type { PlanDirection } from '../results/plan'
import type { SetupProcess } from './constraints'

/*
  Why an edit is refused, as a `kind` and its facts: the app says it in its own words.
  `constraints` and `actions` both give these.
*/

/** A setup or frame a refusal or a check is about: its id, and its name. */
export interface DraftRef {
  id: string
  name: string
}

/**
 * Why an edit can't be made.
 *
 * - `gone`: the setup, frame or feature is no longer in the draft.
 * - `tooManyGroups`: the edit would make more than `max` groups (`setupGroupsOf`).
 * - `tooManySetups`: the edit would make more than `max` setups in the plan.
 * - `idTaken`: the id for a new setup is another's.
 * - `notAnAction`: the action is not on the list, or not for this draft.
 * - `noTool`: no tool can cut the feature, so an assignment of it machines nothing.
 * - `needsSaved`: the edit needs the plan as saved.
 * - `notEmpty`: starting from Toolpath's plan needs a draft with no setups.
 * - `notWholeMove`: a setup moves, or is added, at a whole number of places.
 * - `directionTaken`: `setup` is held in that direction already, in the same group of setups
 *   (`setupGroupsOf`).
 * - `directionsJoined`: the edit would put `setup` and `other` in one group of setups, both held in
 *   one direction: a setup taken out or moved, or its machine, tool crib or workholding changed,
 *   joining two groups.
 * - `beyondTilt`: `setup` would state a feature cut from `direction`, which it does not reach
 *   (`setupReaches`): its machine tilts less, it is 3 axis, or it is on a vacuum table.
 * - `tiltedFeatures`: `setup` states features cut from other directions than its own, so it can't
 *   be made 3 axis or put on a vacuum table.
 * - `tiltOnVacuumTable`: `setup` is on a vacuum table, which tilts no setup: it can't be 3+2.
 * - `notByRegion`: the part's analysis numbers no regions (no `preparationId`), so no feature is
 *   made of them.
 * - `staleFeature`: the feature was made on another analysis of the part, whose regions name other
 *   faces now: it can only be let go, and made again.
 * - `tooManyLibraries`: a setup's tool crib lists at most `max` libraries.
 * - `tooManyFusionLibraries`: the setups' tool cribs name at most `max` Fusion libraries in all.
 * - `tooManyFeatures`: a setup states at most `max` features.
 * - `machineLacksProcess`: the machine chosen for the setup can't run its `process`.
 * - `processNotOnMachine`: the setup's machine can't run `process`.
 */
export type Refusal =
  | { kind: 'gone' }
  | { kind: 'tooManyGroups'; max: number }
  | { kind: 'tooManySetups'; max: number }
  | { kind: 'idTaken' }
  | { kind: 'notAnAction' }
  | { kind: 'noTool' }
  | { kind: 'needsSaved' }
  | { kind: 'notEmpty' }
  | { kind: 'notWholeMove' }
  | { kind: 'directionTaken'; setup: DraftRef }
  | { kind: 'directionsJoined'; setup: DraftRef; other: DraftRef }
  | { kind: 'beyondTilt'; setup: DraftRef; direction: PlanDirection }
  | { kind: 'tiltedFeatures'; setup: DraftRef }
  | { kind: 'tiltOnVacuumTable'; setup: DraftRef }
  | { kind: 'notByRegion' }
  | { kind: 'staleFeature' }
  | { kind: 'tooManyLibraries'; max: number }
  | { kind: 'tooManyFusionLibraries'; max: number }
  | { kind: 'tooManyFeatures'; max: number }
  | { kind: 'machineLacksProcess'; process: SetupProcess }
  | { kind: 'processNotOnMachine'; process: SetupProcess }

/** An edit that can't be made, and why. */
export interface Refused {
  refused: Refusal
}

/** A setup or frame as a refusal names it. */
export const draftRef = (each: DraftRef): DraftRef => ({ id: each.id, name: each.name })

export const GONE: Refusal = { kind: 'gone' }
export const NOT_AN_ACTION: Refusal = { kind: 'notAnAction' }
