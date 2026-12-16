/*
  Drafts for the tests, built as the plan holds them: setups, each on its machine with its crib, and
  the features stated in them. Every setup is on machine `m1` with crib `lib1`, in a vise, unless it
  says otherwise: one group. Machine `m1` tilts 90° where the rules say so (`TILTING`).
*/
import type {
  MachineProcess,
  Constraints,
  CustomFeature,
  DraftDefaults,
  DraftFeature,
  DraftSetup,
  PlanRules,
  SetupSettings,
} from '../../src/draft/constraints'
import type { PlanDirection } from '../../src/results/plan'
import { withFrames } from '../../src/draft/constraints'

export const up = { x: 0, y: 0, z: 1 }
export const down = { x: 0, y: 0, z: -1 }
export const side = { x: 1, y: 0, z: 0 }
export const front = { x: 0, y: 1, z: 0 }

/** What a milling machine runs: every setup process. */
export const MILLING: ReadonlyArray<MachineProcess> = ['3axis', '3+2']

/** The machine and crib every setup is on unless it says otherwise. */
export const M1: Pick<SetupSettings, 'machineProfileId' | 'toolCrib'> = {
  machineProfileId: 'm1',
  toolCrib: [{ kind: 'implicit', id: 'lib1' }],
}

/** What a setup added first is made with in the tests. */
export const DEFAULTS: DraftDefaults = { ...M1, workholding: 'syntheticVise', process: '3axis' }

/** A feature of the part's, by tag, cut from `direction` where given. */
export const tag = (name: string, direction?: PlanDirection): DraftFeature =>
  direction ? { tag: name, direction } : { tag: name }

/** A feature of the setup's own, cut from `direction` where given. */
export const own = (custom: CustomFeature, direction?: PlanDirection): DraftFeature =>
  direction ? { custom, direction } : { custom }

/** A 3 axis setup stating `features`: tags, or features as stated. */
export const setup3 = (
  id: string,
  direction: PlanDirection,
  features: Array<string | DraftFeature> = [],
  more: Partial<DraftSetup> = {},
): DraftSetup => ({
  id,
  name: id,
  ...M1,
  workholding: 'syntheticVise',
  process: '3axis',
  direction,
  features: features.map((each) => (typeof each === 'string' ? { tag: each } : each)),
  ...more,
})

/**
 * A 3+2 setup stating `features`: tags, or features as stated; its frames stored as read from them
 * (`withFrames`) unless `more` says.
 */
export const tilting = (
  id: string,
  direction: PlanDirection,
  features: Array<string | DraftFeature> = [],
  more: Partial<DraftSetup> = {},
): DraftSetup => withFrames(setup3(id, direction, features, { process: '3+2', ...more }))

/** These setups with other settings (a machine, crib or workholding): a group of their own. */
export const on = (
  settings: Partial<SetupSettings>,
  ...setups: Array<DraftSetup>
): Array<DraftSetup> => setups.map((setup) => ({ ...setup, ...settings }))

/** A draft of these setups, nothing done. */
export const draftOf = (setups: Array<DraftSetup>, mayAddSetups = false): Constraints => ({
  mayAddSetups,
  setups,
  done: [],
  doneKernel: null,
})

/** Machine `m1` tilting 90°; any other none. */
export const TILTING: Pick<PlanRules, 'maxTiltOf'> = {
  maxTiltOf: (machine) => (machine === 'm1' ? 90 : 0),
}

/** Rules reading features' regions from a table. */
export const rulesOf = (
  regions: Record<string, Array<number>> = {},
  more: Partial<PlanRules> = {},
): PlanRules => ({
  regionsOf: (tag) => regions[tag] ?? [],
  kernel: 'k1',
  defaults: DEFAULTS,
  ...more,
})

/** A setup of a draft, by id. */
export const setupIn = (draft: Pick<Constraints, 'setups'>, id: string): DraftSetup => {
  const found = draft.setups.find((each) => each.id === id)
  if (!found) {
    throw new Error(`no setup ${id}`)
  }
  return found
}

/** The tags a setup of a draft states, in order. */
export const tagsIn = (draft: Pick<Constraints, 'setups'>, id: string): Array<string> =>
  setupIn(draft, id).features.flatMap((each) => ('tag' in each ? [each.tag] : []))
