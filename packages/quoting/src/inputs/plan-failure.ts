/*
  Why Toolpath could not plan a part cut from a body of its file, or one whose body its file no
  longer holds, in words to show with what to do: plain strings, with no package behind them, so
  `canRetry` in `/model` reads them too.
*/

/**
 * Why Toolpath could not plan a part cut from a body of its file that does not hold it: the job
 * failed `part_outside_initial_stock:` (`planFailureWords`), said in words of its own.
 */
export const STOCK_BODY_MISFIT =
  'This part doesn’t fit inside its stock body. Choose another body as its stock, or remove it as stock.'

/** A stock body that is the part's own: refused (`own_body`), or the job failed `own_body:`. */
const OWN_BODY =
  'A part can’t be cut from its own body. Choose another body of its file as its stock.'

/**
 * Toolpath's refusals of a stock body, by their code (Engine API 1.35, 400), in words to show: a
 * plan refused for one is recorded failed with them, and `refusalClauses` says them as they are.
 */
export const STOCK_BODY_REFUSALS: Readonly<Record<string, string>> = {
  stock_body_requires_file:
    'Only a part made from an uploaded file can be cut from another body of that file.',
  unknown_body: 'The file has no such body. Choose another body as this part’s stock.',
  own_body: OWN_BODY,
}

/**
 * Toolpath's refusals of a plan's setups as stated, by their code (Engine API 1.53, 400), in words
 * to show: setups making more planning jobs than it plans in one plan (a change of tool crib, fallback
 * tools or the machine's top spindle speed starts one, as does a direction stated again; a change of
 * workholding, grip or tilt alone does not), and cribs naming more Fusion libraries between them than
 * it plans with. A plan refused for one is recorded failed with them; only other setups get past it.
 */
export const SETUP_REFUSALS: Readonly<Record<string, string>> = {
  too_many_setup_groups:
    'The setups change tool crib or machine speed, or repeat a direction, over 15 times. Give more in a row the same ones.',
  too_many_tool_libraries:
    'The setups’ tool cribs name more than 16 Fusion libraries in all. Use fewer across the setups.',
}

/**
 * Setups held one way in one group: a draft refused so on save, or setups of two groups sent as one
 * because their machines, cribs and workholding resolve alike (`directionTwice`).
 */
export const DIRECTION_TWICE =
  'Each direction can be cut once among setups in a row on one machine, tool crib, workholding and process type.'

/**
 * Why Toolpath refuses to send a plan stated by region (`planSpec`), in words to show with what to
 * do: the plan is recorded failed with them, and `refusalClauses` says them as they are. Each is
 * for inputs made under another analysis of the part, more regions than one plan spec holds, or a
 * machine or tool library a setup names that no longer exists (`setupMachineGone`,
 * `setupLibraryGone`), a feature stated from a direction its setup's machine does not tilt to
 * (`setupBeyondTilt`), a 3+2 setup on a machine that no longer runs 3+2 (`setupMachineNoTilt`), or
 * setups of two groups that resolve alike holding one direction (`directionTwice`). The last three
 * a change to the workspace's settings can lift, so Try again sends again; for the rest only
 * changing the inputs gets past it — except an analysis that numbers no regions
 * (`notAnalyzedByRegion`), which Try again reads again (`runDecision`).
 */
export const REGION_PLAN_REFUSALS = {
  staleIgnored:
    'This part was analyzed again since its faces were ignored, so their numbers changed. Ignore them again.',
  staleCustom:
    'This part was analyzed again since a custom feature was made, so its regions changed. Re-create it.',
  staleThreads:
    'This part was analyzed again since threads were set on its holes, so their faces changed. Set them again.',
  unstatedPins: 'Some pinned features are not on this part’s current analysis. Pin them again.',
  notAnalyzedByRegion:
    'This part was analyzed before plans could be stated by region. Try again to analyze it again.',
  tooManyRegions:
    'This plan states more faces than Toolpath takes in one plan. Ignore fewer faces, make fewer or smaller custom features, or set threads on fewer holes.',
  setupMachineGone: 'A setup’s machine no longer exists. Choose another machine for it.',
  setupLibraryGone:
    'A tool library in a setup’s tool crib no longer exists. Choose its tools again.',
  setupBeyondTilt:
    'A setup states a feature from a direction its machine doesn’t tilt to. Move the feature, or choose another machine.',
  setupMachineNoTilt:
    'A 3+2 setup’s machine no longer runs 3+2. Choose another machine for it, or make it 3 axis.',
  directionTwice: DIRECTION_TWICE,
} as const

/**
 * The refusals above that the workspace's settings can lift without the part's inputs changing — a
 * machine's tilt or processes, a workspace's fallback library: refused before anything was sent, so
 * Try again sends again, at no cost (`isPermanentPlanFailure`).
 */
const SETTLED_BY_SETTINGS: ReadonlyArray<string> = [
  REGION_PLAN_REFUSALS.setupBeyondTilt,
  REGION_PLAN_REFUSALS.setupMachineNoTilt,
  REGION_PLAN_REFUSALS.directionTwice,
]

/**
 * Why a part whose saved plan can't be read is not sent (the app reads it as stating nothing, so
 * its pages still show): only setting its plan up again, and saving it, gets past it.
 */
export const UNREADABLE_PLAN =
  'This part’s saved plan can’t be read. Open Plan Part and set it up again.'

/**
 * Why Toolpath could not plan a part whose own body its file no longer holds as it did when the
 * part was made, as a later kernel release reads it: the job failed `body_mismatch:` or
 * `body_not_found:` for the part (Engine API 1.32). Only making the part again gets past it.
 */
export const PART_BODY_LOST =
  'Toolpath now reads this part’s file differently and can’t find the part in it. Upload the file again to make the part again.'

/**
 * Why Toolpath could not plan a part whose stock body its file no longer holds as it did when it
 * was chosen: the job failed `body_mismatch:` or `body_not_found:` naming the stock body (Engine
 * API 1.35). Only another stock gets past it.
 */
export const STOCK_BODY_LOST =
  'Toolpath now reads this part’s file differently and can’t find its stock body in it. Choose its stock body again, or remove it as stock.'

/**
 * Why Toolpath could not plan a part from a stock body it could not facet to cut the part from: the
 * job failed `stock_body_unusable:` (Engine API 1.35). Only another stock gets past it.
 */
export const STOCK_BODY_UNUSABLE =
  'Toolpath can’t cut this part from its stock body. Choose another body as its stock, or remove it as stock.'

/**
 * Why Toolpath refused a send it meters (402 `limit_exceeded`): the organization has used its
 * included quota, and is out of usage credits or over its monthly spend limit. Only the
 * organization can lift it, in the Toolpath portal; sending again then goes through.
 */
export const OUT_OF_CREDIT =
  'Out of Toolpath usage credits or over the monthly spend limit: add credits or raise the limit in the Toolpath portal.'

/**
 * Why Toolpath refused a request for being one of too many from the app's key in its window (429
 * `rate_limited`): the window passes by itself.
 */
export const RATE_LIMITED =
  'Too many requests reached Toolpath this minute: wait a minute, then try again.'

/**
 * The words for a refusal by Toolpath's status, where the status says why (402, 429); null for any
 * other, which is shown as Toolpath said it.
 */
export const refusalWordsFor = (status: number): string | null =>
  status === 402 ? OUT_OF_CREDIT : status === 429 ? RATE_LIMITED : null

/** What a refusal known by its status came of (`refusalWordsFor`). */
export type FailureCause = 'out_of_credit' | 'rate_limited'

/**
 * The known cause a failed part's error was recorded as, from its words, or null for any other
 * failure. Read where the cause decides what to say or link beside the error.
 */
export const failureCauseOf = (error: string | null): FailureCause | null =>
  error === OUT_OF_CREDIT ? 'out_of_credit' : error === RATE_LIMITED ? 'rate_limited' : null

/** The code a job's `error` begins with (`body_mismatch: …`), or null for none. */
const failureCode = (error: string): string | null => /^([a-z_]+):/.exec(error)?.[1] ?? null

/**
 * A failed plan's words as the part keeps them: for a part cut from a body of its file
 * (`bodyIndex`), a part outside its initial stock is {@link STOCK_BODY_MISFIT}. A body lost to the
 * file is {@link STOCK_BODY_LOST} where Toolpath names the stock body, else {@link PART_BODY_LOST};
 * a stock body that is the part's own, or one Toolpath can't use, is said with what to choose
 * instead. Anything else as Toolpath said it.
 */
export const planFailureWords = (error: string | null, bodyIndex: number | null): string | null => {
  if (error === null) {
    return null
  }
  switch (failureCode(error)) {
    case 'part_outside_initial_stock':
      return bodyIndex === null ? error : STOCK_BODY_MISFIT
    case 'body_mismatch':
    case 'body_not_found':
      // Toolpath says "stock body" where the stock body is the one lost, and never of the part's own.
      return bodyIndex !== null && error.includes('stock body') ? STOCK_BODY_LOST : PART_BODY_LOST
    case 'own_body':
      return OWN_BODY
    case 'stock_body_unusable':
      return STOCK_BODY_UNUSABLE
    default:
      return error
  }
}

/** The failures no run of the same inputs gets past, in their words (`planFailureWords`). */
const PERMANENT_FAILURES: ReadonlyArray<string> = [
  PART_BODY_LOST,
  STOCK_BODY_LOST,
  STOCK_BODY_UNUSABLE,
  STOCK_BODY_MISFIT,
  UNREADABLE_PLAN,
  ...Object.values(STOCK_BODY_REFUSALS),
  ...Object.values(SETUP_REFUSALS),
  ...Object.values(REGION_PLAN_REFUSALS).filter(
    (words) =>
      words !== REGION_PLAN_REFUSALS.notAnalyzedByRegion && !SETTLED_BY_SETTINGS.includes(words),
  ),
]

/** Their codes, for an error kept as Toolpath gave it, before it was worded. */
const PERMANENT_CODES: ReadonlyArray<string> = [
  'body_mismatch',
  'body_not_found',
  'own_body',
  'stock_body_unusable',
  'unknown_body',
  'stock_body_requires_file',
  ...Object.keys(SETUP_REFUSALS),
  'part_outside_initial_stock',
  'unholdable_initial_stock',
]

/**
 * Whether a failed plan failed for good: its part's body or its stock body lost to the file, a part
 * that doesn't fit its stock, stock its fixture can't hold, or a stock body Toolpath refused or
 * can't use — its own, one the file has no such body for, or any for a part not made from a file —
 * or setups Toolpath refused as stated (`SETUP_REFUSALS`). Sending the same inputs again can
 * only fail again, so offer no Try again: the words say what to change, and changing the stock asks
 * for a run of its own. Takes the error as the part keeps it (`planFailureWords`) or as Toolpath
 * gave it, as one kept before it was worded is. Not a refusal the workspace's settings can lift: a
 * setup beyond its machine's tilt, on a machine no longer running 3+2, or two groups resolving
 * alike, each refused before anything was sent.
 */
export const isPermanentPlanFailure = (error: string | null): boolean => {
  if (error === null) {
    return false
  }
  const code = failureCode(error)
  return PERMANENT_FAILURES.includes(error) || (code !== null && PERMANENT_CODES.includes(code))
}
