import { describe, expect, it } from 'vitest'
import { catalogThread, catalogThreadOf, THREAD_CATALOG } from '../../src/holes/catalog'

/** ISO 68-1: an internal thread's smallest minor diameter is D − 1.082532 P. */
const isoMinMinor = (basicDiameter: number, threadPitch: number): number =>
  basicDiameter - 1.082532 * threadPitch

describe('the thread catalog', () => {
  it('lists 75 ISO 6H and 52 Unified 2B threads, each name once', () => {
    expect(THREAD_CATALOG.filter((thread) => thread.family === 'metric')).toHaveLength(75)
    expect(THREAD_CATALOG.filter((thread) => thread.family === 'unified')).toHaveLength(52)
    expect(new Set(THREAD_CATALOG.map((thread) => thread.name)).size).toBe(127)
  })

  it('lists only ISO 261 pitches and the right Unified series, number sizes with a number sign', () => {
    const labels = THREAD_CATALOG.map((thread) => thread.label)
    expect(labels).not.toContain('M10×1.12')
    expect(catalogThread('ANSI 2 - 6 (UN 2B)')).toMatchObject({ label: '2-6 UN', series: 'UN' })
    expect(labels).toEqual(expect.arrayContaining(['#0-80 UNF', '#10-32 UNF', '#12-24 UNC']))
    expect(labels).toEqual(expect.arrayContaining(['1-8 UNC']))
  })

  it('lists each size and pitch once, so a modeled thread names one thread', () => {
    const sizes = THREAD_CATALOG.map(
      ({ dimensions }) =>
        `${dimensions.basicDiameter.toFixed(2)}x${dimensions.threadPitch.toFixed(3)}`,
    )
    expect(new Set(sizes).size).toBe(sizes.length)
  })

  it('gives every thread a minor diameter range inside its major diameter', () => {
    for (const { name, dimensions } of THREAD_CATALOG) {
      const { minMinorDiameter, maxMinorDiameter, minMajorDiameter, basicDiameter } = dimensions
      expect(minMinorDiameter, name).toBeGreaterThan(0)
      expect(minMinorDiameter, name).toBeLessThan(maxMinorDiameter)
      expect(maxMinorDiameter, name).toBeLessThan(minMajorDiameter)
      expect(minMajorDiameter, name).toBe(basicDiameter)
    }
  })

  it('gives every ISO thread the smallest minor diameter ISO 68-1 does', () => {
    for (const { name, family, dimensions } of THREAD_CATALOG) {
      if (family === 'metric') {
        const expected = isoMinMinor(dimensions.basicDiameter, dimensions.threadPitch)
        expect(dimensions.minMinorDiameter, name).toBeCloseTo(expected, 2)
      }
    }
  })

  it('holds M1.4×0.3 at its own minor diameter, not M1.4×0.2’s', () => {
    expect(catalogThread('ISO M1.4x0.3 6H Coarse')?.dimensions).toMatchObject({
      minMinorDiameter: 1.075,
      maxMinorDiameter: 1.16,
    })
  })

  it('holds Unified threads in millimetres', () => {
    expect(catalogThread('ANSI 1/4-20 (UNC 2B)')).toMatchObject({
      label: '1/4-20 UNC',
      family: 'unified',
      dimensions: {
        basicDiameter: 6.35,
        threadPitch: 1.27,
        minMinorDiameter: 4.9784,
        maxMinorDiameter: 5.2578,
      },
    })
  })

  it('cannot be changed by a caller', () => {
    const m6 = catalogThread('ISO M6x1 6H Coarse')!
    expect(Object.isFrozen(THREAD_CATALOG)).toBe(true)
    expect(Object.isFrozen(m6)).toBe(true)
    expect(Object.isFrozen(m6.dimensions)).toBe(true)
  })
})

describe('catalogThread', () => {
  it('finds a thread by its full name only', () => {
    expect(catalogThread('ISO M6x1 6H Coarse')?.label).toBe('M6×1')
    expect(catalogThread('M6×1')).toBeUndefined()
    expect(catalogThread('toString')).toBeUndefined()
  })
})

describe('catalogThreadOf', () => {
  it('finds a modeled thread by its diameter and pitch', () => {
    expect(catalogThreadOf(6, 1)?.label).toBe('M6×1')
    expect(catalogThreadOf(6, 0.75)?.label).toBe('M6×0.75')
    expect(catalogThreadOf(6.35, 1.27)?.label).toBe('1/4-20 UNC')
  })

  it('finds every catalog thread from its own figures', () => {
    for (const thread of THREAD_CATALOG) {
      const { basicDiameter, threadPitch } = thread.dimensions
      expect(catalogThreadOf(basicDiameter, threadPitch)?.name, thread.name).toBe(thread.name)
    }
  })

  it('finds a Unified thread modeled from its exact inch figures', () => {
    expect(catalogThreadOf(0.073 * 25.4, 25.4 / 64)?.label).toBe('#1-64 UNC')
  })

  it('finds no thread for a size or pitch the catalog does not hold', () => {
    expect(catalogThreadOf(6.2, 1)).toBeUndefined()
    expect(catalogThreadOf(6, 0.9)).toBeUndefined()
    expect(catalogThreadOf(Number.NaN, 1)).toBeUndefined()
  })
})
