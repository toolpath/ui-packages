import { catalogThread, THREAD_CATALOG, type CatalogThread, type ThreadDimensions } from './catalog'

/*
  Threads a person states on holes: a thread for a plain hole, another for a modeled one, or none
  where the model draws one. A thread is the hole's faces', as Ignore is, not a folder's: it is kept
  by region beside the setups, and no reshaping of folders carries it. Toolpath cuts a stated thread
  over the geometry as drawn: a hole drawn smaller is drilled out to the thread's tap drill, but one
  narrower than the thread's crest is refused by the Engine (`refused_plan_spec`).
*/

/** How a thread is cut. */
export type ThreadProcess = 'cutTap' | 'formTap' | 'threadMill'

/** A thread as a person states it: a catalog thread, how much of it is formed, how it is cut. */
export interface StatedThread {
  /** The catalog's name for it (`CatalogThread.name`). */
  name: string
  dimensions: ThreadDimensions
  /** How much of the thread's depth is formed, as a percentage: what sets the tap drill. */
  percentage: number
  /** How it is cut; null leaves it to Toolpath. */
  process: ThreadProcess | null
  leftHand: boolean
}

/**
 * One hole's stated thread: its regions, the analysis that numbered them, and the thread — or null,
 * a plain hole whatever the model draws.
 */
export interface HoleThread {
  regions: Array<number>
  preparationId: string
  threading: StatedThread | null
}

/** Thread % a stated thread starts at: 75, but 65 for a form tap (Kennametal's). */
export const defaultPercentage = (process: ThreadProcess | null): number =>
  process === 'formTap' ? 65 : 75

/** A catalog thread stated as it starts: its default %, right-hand, cut as Toolpath chooses. */
export const statedThreadOf = (thread: CatalogThread): StatedThread => ({
  name: thread.name,
  dimensions: thread.dimensions,
  percentage: defaultPercentage(null),
  process: null,
  leftHand: false,
})

/**
 * The drill a thread is cut from (Kennametal's formulas): the major diameter less the thread's
 * formed depth — `D − %·P / 76.98` for a cut tap or a thread mill, `D − %·P / 147.06` for a form
 * tap, which displaces metal rather than cutting it. Millimetres.
 */
export const tapDrill = (
  { basicDiameter, threadPitch }: Pick<ThreadDimensions, 'basicDiameter' | 'threadPitch'>,
  percentage: number,
  process: ThreadProcess | null,
): number => basicDiameter - (percentage * threadPitch) / (process === 'formTap' ? 147.06 : 76.98)

/**
 * How far past a limit the Engine still takes a hole's wall: the catalog's rounding (tp-kernel's
 * `withRegionThreading`: "each edge but a stud's root admits a wall past it"). Millimetres.
 */
const ROUNDING = 0.001

/** Whether a hole drawn this wide leaves the thread nothing to cut: wider than its major. */
export const tooWideFor = (holeDiameter: number, dimensions: ThreadDimensions): boolean =>
  holeDiameter > dimensions.minMajorDiameter + ROUNDING

/**
 * Where a thread's flanks meet in a hole: its smallest major less the pitch over the tangent of
 * half its 60° form (1.732 pitches). The narrowest wall the Engine cuts the thread over.
 * Millimetres.
 */
export const sharpCrestOf = ({
  minMajorDiameter,
  threadPitch,
}: Pick<ThreadDimensions, 'minMajorDiameter' | 'threadPitch'>): number =>
  minMajorDiameter - threadPitch * Math.sqrt(3)

/**
 * Whether a hole drawn this narrow leaves the thread's form no room: narrower than its sharp crest.
 * The Engine refuses the plan rather than open the hole up that far.
 */
export const tooNarrowFor = (holeDiameter: number, dimensions: ThreadDimensions): boolean =>
  holeDiameter < sharpCrestOf(dimensions) - ROUNDING

/** Why a hole can't take a thread, as the Engine refuses it; null where the thread fits. */
export type HoleFit = 'tooWide' | 'tooNarrow' | null

/** Whether a hole drawn this size takes the thread: too wide, too narrow, or null for it fits. */
export const holeFitOf = (holeDiameter: number, dimensions: ThreadDimensions): HoleFit =>
  tooWideFor(holeDiameter, dimensions)
    ? 'tooWide'
    : tooNarrowFor(holeDiameter, dimensions)
      ? 'tooNarrow'
      : null

/** A refused plan spec's clause about a stated thread, as the Engine opens it. */
const THREAD_REFUSAL = /^the plan spec: the thread stated over region (\d+) is refused:\s*(.*)$/s

/**
 * The region a refused plan spec's clause (`refusalClauses`) says a stated thread can't be cut over,
 * and the Engine's reason as it wrote it; null for a clause about anything else.
 */
export const threadRefusalOf = (text: string): { region: number; reason: string } | null => {
  const [, region, reason] = THREAD_REFUSAL.exec(text) ?? []
  return region === undefined ? null : { region: Number(region), reason: reason ?? '' }
}

/** How far, as a share of the hole, a thread's tap drill may be from it and still be offered first. */
const CLOSE_SHARE = 0.1

/** A coarse thread — ISO Coarse, Unified UNC — the one a machinist reaches for first. */
const coarse = (thread: CatalogThread): boolean =>
  thread.series === 'Coarse' || thread.series === 'UNC'

/**
 * The threads a hole of this diameter fits best: those it takes (`holeFitOf`) whose tap drill at the
 * default % is within a tenth of it, coarse ones first, each closest first — at most `limit`. The
 * closest of all is always among them, in the last place where the coarse ones would crowd it out:
 * an 18.5 mm hole is drilled for M20×1.5.
 */
export const closestThreads = (holeDiameter: number, limit = 3): Array<CatalogThread> => {
  const close = THREAD_CATALOG.filter(
    (thread) => holeFitOf(holeDiameter, thread.dimensions) === null,
  )
    .map((thread) => ({
      thread,
      off: Math.abs(tapDrill(thread.dimensions, defaultPercentage(null), null) - holeDiameter),
    }))
    .filter(({ off }) => off <= holeDiameter * CLOSE_SHARE)
  const closest = close.reduce<(typeof close)[number] | undefined>(
    (best, each) => (best === undefined || each.off < best.off ? each : best),
    undefined,
  )
  const offered = close
    .sort((a, b) => Number(coarse(b.thread)) - Number(coarse(a.thread)) || a.off - b.off)
    .slice(0, limit)
  if (closest && limit > 0 && !offered.includes(closest)) {
    offered[offered.length - 1] = closest
  }
  return offered.map(({ thread }) => thread)
}

/** Regions each once, smallest first. */
const ascending = (regions: Iterable<number>): Array<number> =>
  [...new Set(regions)].sort((a, b) => a - b)

const overlaps = (a: ReadonlyArray<number>, b: ReadonlySet<number>): boolean =>
  a.some((region) => b.has(region))

/** Holes that share a region as one, so no region is in two of them; those with none left out. */
const disjoint = (holes: ReadonlyArray<ReadonlyArray<number>>): Array<Array<number>> =>
  holes.reduce<Array<Array<number>>>((merged, hole) => {
    const regions = new Set(hole)
    const apart = merged.filter((each) => !overlaps(each, regions))
    const joined = merged.filter((each) => overlaps(each, regions)).flat()
    return regions.size > 0 ? [...apart, ascending([...joined, ...regions])] : merged
  }, [])

/**
 * `holes` given one thread — or made plain, with null — each replacing whatever was stated over any
 * of its regions, so no region is in two entries; holes given that share a region are one entry. A
 * hole with no regions is passed over. Threads stated under another analysis go too: their regions
 * name other faces now, and kept, they would refuse every plan (`staleThreadsOf`) with no hole left
 * to set them again on.
 */
export const setThreadsEdit = (
  threads: ReadonlyArray<HoleThread>,
  holes: ReadonlyArray<ReadonlyArray<number>>,
  threading: StatedThread | null,
  preparationId: string,
): Array<HoleThread> => {
  const taken = new Set(holes.flat())
  return [
    ...threads.filter(
      (each) => each.preparationId === preparationId && !overlaps(each.regions, taken),
    ),
    ...disjoint(holes).map((regions) => ({ regions, preparationId, threading })),
  ].sort((a, b) => a.regions[0]! - b.regions[0]!)
}

/**
 * The thread stated over a hole, by its regions, under this analysis: a thread, null for a plain
 * hole, undefined for none stated — the hole as the model draws it. Built once, read for each hole:
 * no region is in two entries of one analysis (`setThreadsEdit`, `parseThreads`).
 */
export const statedThreadLookup = (
  threads: ReadonlyArray<HoleThread> | undefined,
  preparationId: string | null,
): ((regions: ReadonlyArray<number>) => StatedThread | null | undefined) => {
  const byRegion = new Map<number, HoleThread>()
  for (const each of threads ?? []) {
    if (each.preparationId === preparationId) {
      each.regions.forEach((region) => byRegion.set(region, each))
    }
  }
  return (regions) => {
    for (const region of regions) {
      const entry = byRegion.get(region)
      if (entry) {
        return entry.threading
      }
    }
    return undefined
  }
}

/** Threads stated under another analysis than `preparationId`: sent, they would name other faces. */
export const staleThreadsOf = (
  threads: ReadonlyArray<HoleThread> | undefined,
  preparationId: string | null,
): Array<HoleThread> =>
  preparationId === null
    ? []
    : (threads ?? []).filter((each) => each.preparationId !== preparationId)

/** How the Engine names a process. */
const ENGINE_PROCESS: Record<ThreadProcess, 'CutTap' | 'FormTap' | 'ThreadMill'> = {
  cutTap: 'CutTap',
  formTap: 'FormTap',
  threadMill: 'ThreadMill',
}

/** One entry of a plan spec's `regionThreading`: a region's thread, or null for none. */
export interface RegionThreadingStatement {
  region: number
  threading: {
    spec: ThreadDimensions & { threadPercentage: number; handedness: 'Right' | 'Left' }
    process?: 'CutTap' | 'FormTap' | 'ThreadMill'
  } | null
}

/**
 * The threads stated under this analysis as a plan spec states them: one entry per hole, by its
 * smallest region. The Engine threads a whole hole from any one of its regions, and each entry
 * counts as 50 region indices toward a spec's cap, so a hole's other regions would only spend it.
 */
export const regionThreadingOf = (
  threads: ReadonlyArray<HoleThread> | undefined,
  preparationId: string,
): Array<RegionThreadingStatement> =>
  (threads ?? [])
    .filter((each) => each.preparationId === preparationId && each.regions.length > 0)
    .map(({ regions, threading }) => ({
      region: Math.min(...regions),
      threading: threading && {
        spec: {
          ...threading.dimensions,
          threadPercentage: threading.percentage,
          handedness: threading.leftHand ? ('Left' as const) : ('Right' as const),
        },
        ...(threading.process ? { process: ENGINE_PROCESS[threading.process] } : {}),
      },
    }))
    .sort((a, b) => a.region - b.region)

const PROCESSES: ReadonlyArray<ThreadProcess> = ['cutTap', 'formTap', 'threadMill']
const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

/**
 * A stated thread as stored or sent, checked; undefined where it can't be read. A thread is a
 * catalog thread: its dimensions are the catalog's for its name, never the ones stored or sent, so
 * no thread the catalog does not hold reaches a plan.
 */
const parseStated = (value: unknown): StatedThread | null | undefined => {
  if (value === null) {
    return null
  }
  if (typeof value !== 'object' || value === undefined) {
    return undefined
  }
  const each = value as Record<string, unknown>
  const thread = typeof each.name === 'string' ? catalogThread(each.name) : undefined
  if (!thread) {
    return undefined
  }
  const process = PROCESSES.find((one) => one === each.process) ?? null
  return {
    name: thread.name,
    dimensions: thread.dimensions,
    percentage:
      positive(each.percentage) && each.percentage <= 100
        ? each.percentage
        : defaultPercentage(process),
    process,
    leftHand: each.leftHand === true,
  }
}

/** The most stated threads a draft keeps, the most regions one holds, and the largest region (a `u32`). */
const MAX_THREADS = 5000
const MAX_THREAD_REGIONS = 400
const MAX_REGION_INDEX = 2 ** 32 - 1
const MAX_PREPARATION_ID = 128

/**
 * Stated threads as stored or sent, checked: anything malformed is dropped, as is an entry over a
 * region an earlier one of its analysis holds.
 */
export const parseThreads = (value: unknown): Array<HoleThread> => {
  if (!Array.isArray(value)) {
    return []
  }
  const taken = new Set<string>()
  return value.slice(0, MAX_THREADS).flatMap((raw): Array<HoleThread> => {
    if (typeof raw !== 'object' || raw === null) {
      return []
    }
    const each = raw as Record<string, unknown>
    const regions =
      Array.isArray(each.regions) && each.regions.length <= MAX_THREAD_REGIONS
        ? ascending(
            each.regions.filter(
              (region): region is number =>
                Number.isInteger(region) && region >= 0 && region <= MAX_REGION_INDEX,
            ),
          )
        : []
    const threading = parseStated(each.threading)
    const preparationId = each.preparationId
    if (
      regions.length === 0 ||
      typeof preparationId !== 'string' ||
      preparationId.length > MAX_PREPARATION_ID ||
      threading === undefined ||
      regions.some((region) => taken.has(`${preparationId}:${region}`))
    ) {
      return []
    }
    regions.forEach((region) => taken.add(`${preparationId}:${region}`))
    return [{ regions, preparationId, threading }]
  })
}
