import type { MachineProcess, MaxTiltOf } from '@toolpath/plan'

/*
  How far a machine tilts its tool, as the browser and the server both read a machine profile.
*/

/** How far a machine that runs 3+2 tilts where it says none: as every machine was backfilled. */
export const DEFAULT_TILT_DEG = 90

/** The most a machine tilts, degrees: as Toolpath takes it. */
export const MAX_TILT_DEG = 180

/** What a machine profile says of its tilt. */
export interface MachineTiltFields {
  processes: ReadonlyArray<MachineProcess>
  maxTiltDeg: number | null
}

/**
 * How far a machine tilts its tool, degrees: its `maxTiltDeg` where it runs 3+2 — {@link
 * DEFAULT_TILT_DEG} where that is null, as a machine an older release inserted has it — and none
 * where it does not run 3+2.
 */
export const machineTilt = ({ processes, maxTiltDeg }: MachineTiltFields): number =>
  processes.includes('3+2') ? (maxTiltDeg ?? DEFAULT_TILT_DEG) : 0

/**
 * Each machine's tilt by profile (`machineTilt`), from machines read: what a setup on it reaches.
 * One not among them — deleted, say — tilts none.
 */
export const tiltByProfile =
  (machines: ReadonlyMap<string, MachineTiltFields>): MaxTiltOf =>
  (id) => {
    const machine = machines.get(id)
    return machine ? machineTilt(machine) : 0
  }
