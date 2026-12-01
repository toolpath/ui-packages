import { describe, expect, it } from 'vitest'
import { catalogThread } from '../../src/holes/catalog'
import {
  closestThreads,
  parseThreads,
  regionThreadingOf,
  setThreadsEdit,
  staleThreadsOf,
  statedThreadOf,
  tapDrill,
  statedThreadLookup,
  tooWideFor,
  type HoleThread,
} from '../../src/holes/threads'
import { planSpecOf } from '../../src/draft/custom'

const m6 = statedThreadOf(catalogThread('ISO M6x1 6H Coarse')!)
const m3 = statedThreadOf(catalogThread('ISO M3x0.5 6H Coarse')!)

describe('setThreadsEdit', () => {
  it('drops threads stated under another analysis, wherever they were', () => {
    const before: Array<HoleThread> = [
      { regions: [40], preparationId: 'p0', threading: m3 },
      { regions: [9], preparationId: 'p1', threading: m3 },
    ]
    expect(setThreadsEdit(before, [[4]], m6, 'p1')).toEqual([
      { regions: [4], preparationId: 'p1', threading: m6 },
      { regions: [9], preparationId: 'p1', threading: m3 },
    ])
  })

  it('gives every hole the thread, each by its own regions, stamped with the analysis', () => {
    expect(setThreadsEdit([], [[4, 3], [7]], m6, 'p1')).toEqual([
      { regions: [3, 4], preparationId: 'p1', threading: m6 },
      { regions: [7], preparationId: 'p1', threading: m6 },
    ])
  })

  it('replaces whatever was stated over any region of a hole, so no region is in two entries', () => {
    const before: Array<HoleThread> = [
      { regions: [3, 4], preparationId: 'p1', threading: m3 },
      { regions: [9], preparationId: 'p1', threading: m3 },
    ]
    expect(setThreadsEdit(before, [[4, 5]], null, 'p1')).toEqual([
      { regions: [4, 5], preparationId: 'p1', threading: null },
      { regions: [9], preparationId: 'p1', threading: m3 },
    ])
  })

  it('states holes given that share a region as one entry, so a reload keeps them both', () => {
    const threads = setThreadsEdit([], [[1, 2], [7], [2, 3]], m6, 'p1')
    expect(threads).toEqual([
      { regions: [1, 2, 3], preparationId: 'p1', threading: m6 },
      { regions: [7], preparationId: 'p1', threading: m6 },
    ])
    expect(parseThreads(JSON.parse(JSON.stringify(threads)))).toEqual(threads)
  })
})

describe('statedThreadLookup', () => {
  const threads: Array<HoleThread> = [
    { regions: [3, 4], preparationId: 'p1', threading: m6 },
    { regions: [7], preparationId: 'p1', threading: null },
    { regions: [9], preparationId: 'p0', threading: m6 },
  ]

  it('reads a thread, a plain hole, or none stated, under this analysis alone', () => {
    const statedOn = statedThreadLookup(threads, 'p1')
    expect(statedOn([4])).toBe(m6)
    expect(statedOn([7])).toBeNull()
    expect(statedOn([8])).toBeUndefined()
    expect(statedOn([9])).toBeUndefined()
  })

  it('reads a hole by any of its regions', () => {
    expect(statedThreadLookup(threads, 'p1')([8, 3])).toBe(m6)
    expect(statedThreadLookup(undefined, 'p1')([3])).toBeUndefined()
  })

  it('finds those stated under another analysis stale', () => {
    expect(staleThreadsOf(threads, 'p1')).toEqual([threads[2]])
    expect(staleThreadsOf(threads, null)).toEqual([])
  })
})

describe('regionThreadingOf', () => {
  it('states each hole of this analysis by its smallest region, null for a plain hole, the process only where chosen', () => {
    const threads: Array<HoleThread> = [
      {
        regions: [5, 2],
        preparationId: 'p1',
        threading: { ...m6, process: 'formTap', leftHand: true },
      },
      { regions: [3], preparationId: 'p1', threading: null },
      { regions: [8], preparationId: 'p0', threading: m6 },
    ]
    const spec = { ...m6.dimensions, threadPercentage: 75, handedness: 'Left' }
    expect(regionThreadingOf(threads, 'p1')).toEqual([
      { region: 2, threading: { spec, process: 'FormTap' } },
      { region: 3, threading: null },
    ])
    expect(regionThreadingOf([{ regions: [1], preparationId: 'p1', threading: m6 }], 'p1')).toEqual(
      [
        {
          region: 1,
          threading: { spec: { ...m6.dimensions, threadPercentage: 75, handedness: 'Right' } },
        },
      ],
    )
  })

  it('goes into a plan spec only where some thread is stated', () => {
    const draft = { setups: [], done: [] }
    expect(planSpecOf(draft, 'p1', []).spec.regionThreading).toBeUndefined()
    const threads: Array<HoleThread> = [{ regions: [1], preparationId: 'p1', threading: null }]
    expect(planSpecOf({ ...draft, threads }, 'p1', []).spec.regionThreading).toEqual([
      { region: 1, threading: null },
    ])
  })
})

describe('parseThreads', () => {
  it('reads threads back as saved', () => {
    const threads: Array<HoleThread> = [
      {
        regions: [3, 4],
        preparationId: 'p1',
        threading: { ...m6, process: 'cutTap', percentage: 70 },
      },
      { regions: [7], preparationId: 'p1', threading: null },
    ]
    expect(parseThreads(JSON.parse(JSON.stringify(threads)))).toEqual(threads)
  })

  it('drops what is malformed and a region taken twice in one analysis; bad figures go to defaults', () => {
    expect(
      parseThreads([
        { regions: [1], preparationId: 'p1', threading: { name: 'x', dimensions: {} } },
        { regions: [], preparationId: 'p1', threading: null },
        { regions: [2], threading: null },
        { regions: [3], preparationId: 'p1', threading: null },
        { regions: [3], preparationId: 'p1', threading: m6 },
        {
          regions: [3],
          preparationId: 'p0',
          threading: { ...m6, percentage: 140, process: 'drill' },
        },
      ]),
    ).toEqual([
      { regions: [3], preparationId: 'p1', threading: null },
      { regions: [3], preparationId: 'p0', threading: { ...m6, percentage: 75, process: null } },
    ])
    expect(parseThreads('[]')).toEqual([])
  })

  it('takes a thread’s dimensions from the catalog, never as stored', () => {
    const forged = { ...m6.dimensions, minMinorDiameter: 9, maxMinorDiameter: 1 }
    expect(
      parseThreads([
        { regions: [1], preparationId: 'p1', threading: { ...m6, dimensions: forged } },
        { regions: [2], preparationId: 'p1', threading: { ...m6, name: 'M6 custom' } },
      ]),
    ).toEqual([{ regions: [1], preparationId: 'p1', threading: m6 }])
  })

  it('drops a hole with a region past a u32, more regions than a spec can thread, or a long id', () => {
    const tooMany = Array.from({ length: 401 }, (_, region) => region)
    expect(
      parseThreads([
        { regions: [2 ** 32], preparationId: 'p1', threading: null },
        { regions: tooMany, preparationId: 'p1', threading: null },
        { regions: [5], preparationId: 'p'.repeat(129), threading: null },
      ]),
    ).toEqual([])
  })
})

describe('tap drills and the threads a hole fits', () => {
  it('drills a cut tap from D − %·P/76.98 and a form tap from D − %·P/147.06', () => {
    expect(tapDrill(m3.dimensions, 75, null)).toBeCloseTo(2.5129, 4)
    expect(tapDrill(m3.dimensions, 75, 'threadMill')).toBeCloseTo(2.5129, 4)
    expect(tapDrill(m3.dimensions, 65, 'formTap')).toBeCloseTo(2.779, 3)
  })

  it('offers first the threads whose tap drill is close to the hole, coarse first, each closest first, at most three', () => {
    expect(closestThreads(2.489).map((thread) => thread.label)).toEqual([
      'M3×0.5',
      '#5-40 UNC',
      '#6-32 UNC',
    ])
    // M6×1 before M5.5×0.5, closer as its tap drill is: a machinist reaches for a coarse thread.
    expect(closestThreads(5).map((thread) => thread.label)).toEqual([
      'M6×1',
      '1/4-20 UNC',
      'M5.5×0.5',
    ])
    expect(closestThreads(0.2)).toEqual([])
  })

  it('always offers the closest thread, in the last place where coarse ones would crowd it out', () => {
    // 18.5 mm is M20×1.5's tap drill; three coarse threads lie within a tenth of it.
    expect(closestThreads(18.5).map((thread) => thread.label)).toEqual([
      'M20×2.5',
      '7/8-9 UNC',
      'M20×1.5',
    ])
  })

  it('finds a hole wider than a thread’s major too wide for it', () => {
    expect(tooWideFor(9.093, catalogThread('ISO M2x0.4 6H Coarse')!.dimensions)).toBe(true)
    expect(tooWideFor(5, m6.dimensions)).toBe(false)
  })
})
