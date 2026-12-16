import {
  directionsOf,
  featureDirection,
  isTagFeature,
  sameDirection,
  setupGroupsOf,
  statementOf,
  type CustomFeature,
  type DraftPlan,
  type DraftSetup,
  type HoleThread,
  type PlanDirection,
  type Statement,
  type ViseGrip,
  type Workholding,
} from '@toolpath/plan'

import {
  effectiveStock,
  firstSetupDirection,
  stockRequest,
  type PlanStock,
  type SentStock,
} from '../inputs/stock'
import type { ToolCrib } from '../inputs/tool-crib'

/*
  What a part is planned from, and the one text that says it. Every run, plan and estimate is stamped
  with a fingerprint of these inputs: a hash of `fingerprintText`. The app hashes it (SHA-256 on the
  server); everything here only reads and compares the fingerprints.
*/

/** Done faces as Toolpath takes them: region indices, and the kernel that numbered them. */
export interface DoneRegions {
  kernelVersion: string
  regions: Array<number>
}

/**
 * One setup's own inputs, as a fingerprint reads them: the settings it states (a vise grip only
 * where it states one), and how many setups
 * of the statement it is — one for each direction it states features from (`directionsOf`), so a
 * 3 axis setup is one, as it always was. A 3+2 setup's process is read: its machine's tilt is sent
 * with it (`sendsTilt`). The tilt itself is the machine profile's, and, as every profile's
 * content, not read. A 3 axis setup's process is never sent, so not read.
 */
export interface SetupInputs {
  machineProfileId: string | null
  toolCrib: ToolCrib
  workholding: Workholding
  /** Its vise grip, where it states one; absent for Toolpath's own. */
  viseGrip?: ViseGrip
  frames: number
  /** `3+2` for a 3+2 setup; absent for a 3 axis one. */
  process?: '3+2'
}

/** A direction a setup states its own features from, and those features, regions ascending. */
export interface CustomInputs {
  direction: PlanDirection
  features: Array<CustomFeature>
}

/**
 * The part-level inputs a plan is requested from: what the request to Toolpath carries that is the
 * part's own, and each setup's machine, crib and workholding. Org-level settings — what a library holds, a
 * machine's settings, the fallback tools — are deliberately not among them: they are read as the
 * request is built, and a change to them does not read as a change to the part.
 */
export interface PlanInputs {
  /**
   * The constraints (`statementOf`): each setup, one entry per direction it states features from,
   * in order, or null for none (Toolpath plans the part itself).
   */
  statement: Statement | null
  /** The faces ignored, with the kernel that numbered them; null for none. */
  done: DoneRegions | null
  /**
   * Each setup's own features, by the direction each is cut from (`CustomInputs`, in the
   * statement's order), region lists with the analysis that numbered them, where any setup has
   * one; null or absent for none. Only a plan spec carries them.
   */
  custom?: Array<CustomInputs> | null
  /**
   * `[]` where a draft states a setup and lets Toolpath add none; null or absent where Toolpath may
   * add any. Only a plan spec carries them.
   */
  additionalDirections?: Array<PlanDirection> | null
  /** Threads stated on holes, by region; null or absent for none. Only a plan spec carries them. */
  threads?: Array<HoleThread> | null
  /** The stock it is planned from (`effectiveStock`): a body of its file, or its policy. */
  stock: SentStock | null
  materialId: string | null
  /**
   * The machine and crib of a draft of no setups (the part's), or of one group held in a vise; null
   * and none otherwise.
   */
  machineProfileId: string | null
  toolCrib: ToolCrib
  /**
   * Each setup's own inputs (`SetupInputs`) where the draft is more than one group
   * (`setupGroupsOf`), holds a setup any other way than in a vise, or states a vise grip; null or
   * absent otherwise, its one group read as `machineProfileId` and `toolCrib`, as a part was
   * before its setups had settings.
   */
  setups?: Array<SetupInputs> | null
}

/** How a setup is held where every part was before it could say: in a vise. */
export const DEFAULT_WORKHOLDING: Workholding = 'syntheticVise'

/** A stored draft's fields that say what it states, as the app's row keeps them. */
export interface DraftRow {
  /**
   * The setups it states, in order (`DraftPlan`): none plans the part with its own machine and crib.
   */
  setups: ReadonlyArray<DraftSetup>
  /** Whether Toolpath may add setups after the last; a draft of no setups plans freely. */
  mayAddSetups: boolean
  doneRegions: ReadonlyArray<number>
  doneKernelVersion: string | null
  kernelVersion: string | null
  /** Absent or empty: every hole as its model draws it. */
  threads?: ReadonlyArray<HoleThread>
}

/** A part's columns that are its plan's inputs; absent reads as none. */
export interface FingerprintPart {
  /** Its stock: a policy, or the body of its file it is cut from. */
  machiningStock?: PlanStock | null
  materialId?: string | null
  /**
   * Its machine and crib: what a draft of no setups is planned with. Required, so a reader that
   * selects a part's columns by name can't leave them out and fingerprint the part as planned
   * without them.
   */
  machineProfileId: string | null
  toolCrib: ToolCrib | null
}

/** What a stored draft states, or null for nothing. */
export const draftStatement = (row: Pick<DraftRow, 'setups'>): Statement | null =>
  statementOf(row.setups)

/**
 * A stored draft's own features by setup and direction, in the statement's order
 * (`directionsOf`), or null for none.
 */
export const draftCustom = (row: Pick<DraftRow, 'setups'>): PlanInputs['custom'] => {
  const custom = row.setups.flatMap((setup) =>
    directionsOf(setup)
      .map((direction) => ({
        direction,
        features: setup.features.flatMap((feature) =>
          !isTagFeature(feature) && sameDirection(featureDirection(setup, feature), direction)
            ? [{ ...feature.custom, regions: [...feature.custom.regions].sort((a, b) => a - b) }]
            : [],
        ),
      }))
      .filter((each) => each.features.length > 0),
  )
  return custom.length > 0 ? custom : null
}

/** The faces a stored draft has ignored, as Toolpath is told them, or null for none. */
export const draftDone = (row: Omit<DraftRow, keyof DraftPlan>): DoneRegions | null =>
  row.doneRegions.length > 0
    ? {
        // Marked before the kernel was recorded: the plan's own kernel is the best there is.
        kernelVersion: row.doneKernelVersion ?? row.kernelVersion ?? '',
        regions: [...row.doneRegions],
      }
    : null

/**
 * A draft's settings as a fingerprint reads them: with no setups, the part's machine and crib; one
 * group held in a vise of Toolpath's own grip as a part read before its setups had settings — its
 * machine and crib, and
 * `[]` where Toolpath may add no setup; any other each setup's own (`setups`).
 */
const settingsRead = (
  draft: Pick<DraftRow, 'setups' | 'mayAddSetups'> | null,
  part: Pick<FingerprintPart, 'machineProfileId' | 'toolCrib'>,
): Pick<PlanInputs, 'machineProfileId' | 'toolCrib' | 'additionalDirections' | 'setups'> => {
  const setups = draft?.setups ?? []
  const [first] = setups
  if (!first) {
    return {
      machineProfileId: part.machineProfileId ?? null,
      toolCrib: [...(part.toolCrib ?? [])],
      additionalDirections: null,
      setups: null,
    }
  }
  const additionalDirections = draft!.mayAddSetups ? null : []
  if (
    setupGroupsOf(setups).length === 1 &&
    first.workholding === DEFAULT_WORKHOLDING &&
    !first.viseGrip &&
    setups.every((setup) => setup.process === '3axis')
  ) {
    return {
      machineProfileId: first.machineProfileId || null,
      toolCrib: [...first.toolCrib],
      additionalDirections,
      setups: null,
    }
  }
  return {
    machineProfileId: null,
    toolCrib: [],
    additionalDirections,
    setups: setups.map((setup) => ({
      machineProfileId: setup.machineProfileId || null,
      toolCrib: [...setup.toolCrib],
      workholding: setup.workholding,
      ...(setup.viseGrip ? { viseGrip: { min: setup.viseGrip.min, max: setup.viseGrip.max } } : {}),
      frames: directionsOf(setup).length,
      ...(setup.process === '3+2' ? { process: '3+2' as const } : {}),
    })),
  }
}

/**
 * A draft's threads in one order — by analysis, then smallest region, each hole's regions ascending
 * — or null for none: the same threads stored in another order are the same inputs, never a re-plan.
 */
const threadsSent = (threads: DraftRow['threads']): PlanInputs['threads'] => {
  if (!threads?.length) {
    return null
  }
  return threads
    .map((each) => ({ ...each, regions: [...each.regions].sort((a, b) => a - b) }))
    .sort(
      (a, b) =>
        a.preparationId.localeCompare(b.preparationId) || (a.regions[0] ?? 0) - (b.regions[0] ?? 0),
    )
}

/** A part's inputs as they stand: its row, and its draft as planned — none with the part's own. */
export const planInputsOf = (part: FingerprintPart, draft: DraftRow | null): PlanInputs => ({
  statement: draft ? draftStatement(draft) : null,
  done: draft ? draftDone(draft) : null,
  custom: draft ? draftCustom(draft) : null,
  threads: draft ? threadsSent(draft.threads) : null,
  stock: stockOf(part),
  materialId: part.materialId ?? null,
  ...settingsRead(draft, part),
})

/** A crib as its fingerprint reads it: its library ids in order, an explicit entry marked as one. */
const cribText = (crib: ToolCrib) =>
  crib.map((library) => (library.kind === 'explicit' ? { explicit: library.id } : library.id))

/** JSON with every object's keys in order, so the same inputs read the same however they were built. */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(canonical)
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical((value as Record<string, unknown>)[key])]),
    )
  }
  return value
}

/**
 * The text a fingerprint hashes: the inputs as one JSON string, every key in order. The features
 * stated from a direction are in any order, as are the faces done; names are never part of it; a tool
 * crib is its library ids, in order, an explicit entry marked as one. An explicit entry names a
 * version of a library, which never changes, so uploading a new version changes no part's text
 * until its crib names that version. Two inputs that plan the same part give the same text, and a
 * crib of implicit libraries alone reads as it did before explicit ones existed. A draft of one
 * group held in a vise reads as a part's inputs read before its setups had settings.
 */
export const fingerprintText = (inputs: PlanInputs): string =>
  JSON.stringify(
    canonical({
      statement:
        inputs.statement &&
        inputs.statement.setups.map((setup) =>
          setup.orientations.map(({ direction, features }) => ({
            direction,
            features: [...features].sort(),
          })),
        ),
      // Only where a draft has features of its own, so every other part's text is as it was.
      ...(inputs.custom ? { custom: inputs.custom } : {}),
      // Likewise only where Toolpath may not add setups everywhere.
      ...(inputs.additionalDirections ? { additionalDirections: inputs.additionalDirections } : {}),
      // And threads only where a draft states some.
      ...(inputs.threads ? { threads: inputs.threads } : {}),
      // And each setup's settings only where the draft is not one group held in a vise.
      ...(inputs.setups
        ? {
            setups: inputs.setups.map((setup) => ({
              ...setup,
              toolCrib: cribText(setup.toolCrib),
            })),
          }
        : {}),
      done: inputs.done && {
        kernelVersion: inputs.done.kernelVersion,
        regions: [...inputs.done.regions].sort((a, b) => a - b),
      },
      stock: inputs.stock,
      materialId: inputs.materialId,
      machineProfileId: inputs.machineProfileId,
      toolCrib: cribText(inputs.toolCrib),
    }),
  )

/** The stock the part is planned from (`effectiveStock`): its stock body, or its policy. */
export const stockOf = (part: Pick<FingerprintPart, 'machiningStock'>): SentStock | null =>
  effectiveStock(part.machiningStock ?? null)

/**
 * The part's stock as Toolpath is sent it with its draft (`stockRequest`): a body of its file as it
 * is; a fixed box, kept in the part's axes, turned into the frame of the first setup
 * (`firstSetupDirection`) — or why it can't be; null for no stock.
 */
export const stockSent = (
  part: Pick<FingerprintPart, 'machiningStock'>,
  draft: Pick<DraftRow, 'setups'> | null,
): SentStock | string | null => {
  const stock = stockOf(part)
  if (stock === null || stock.mode === 'body') {
    return stock
  }
  return stockRequest(stock, firstSetupDirection(draft?.setups ?? []))
}
