import { describe, expect, it } from 'vitest'
import {
  activeDirectionOf,
  directionAt,
  directionIndexOf,
  directionLabel,
  groupByDirection,
} from '../src/model/directions.js'
import type { Vec3 } from '../src/model/types.js'
import { cubeModel } from './fixtures.js'

describe('groupByDirection', () => {
  it("groups the cube's features in candidateDirections order", () => {
    const model = cubeModel()
    const groups = groupByDirection(model)

    expect(groups.map((group) => group.direction)).toEqual([...model.candidateDirections])
    // Six per direction: one face, one profile, four walls.
    expect(groups.map((group) => group.features.length)).toEqual([6, 6, 6, 6])
    expect(groups.flatMap((group) => group.features)).toHaveLength(24)
  })

  it('keeps a direction that no feature uses', () => {
    const model = cubeModel()
    const extra = { x: 1, y: 0, z: 0 }
    const groups = groupByDirection({
      ...model,
      candidateDirections: [...model.candidateDirections, extra],
    })

    // A setup with no features is still a setup the part can be held in, so it
    // stays in the list rather than vanishing from the panel.
    expect(groups).toHaveLength(5)
    expect(groups.at(-1)?.features).toEqual([])
  })

  /**
   * Every observed feature's direction is one of `candidateDirections` — 1122
   * of them across three parts, no exceptions — so this bucket is defensive.
   * What it must not do is drop the features silently.
   */
  it('collects features whose direction is not a candidate', () => {
    const model = cubeModel()
    const groups = groupByDirection({ ...model, candidateDirections: [{ x: 0, y: 0, z: 1 }] })

    expect(groups).toHaveLength(2)
    expect(groups[0]?.features).toHaveLength(6)
    expect(groups[1]?.index).toBe(-1)
    expect(groups[1]?.features).toHaveLength(18)
  })

  it('groups each tilt direction apart, past the candidates, marked as tilt', () => {
    const model = cubeModel()
    const [pz, nz, a, b] = model.candidateDirections
    const unused = { x: 1, y: 0, z: 0 }
    const groups = groupByDirection({
      ...model,
      candidateDirections: [pz!, nz!],
      tiltDirections: [unused, a!, b!],
    })

    // The tilt direction with no features has no group, and leaves the others' indices alone.
    expect(groups.map((group) => [group.index, group.tilt ?? false])).toEqual([
      [0, false],
      [1, false],
      [3, true],
      [4, true],
    ])
    expect(groups.map((group) => group.features.length)).toEqual([6, 6, 6, 6])
    expect(groups[2]?.direction).toEqual(a)
  })
})

describe('activeDirectionOf / directionAt', () => {
  it('numbers candidates first, then tilt directions past them', () => {
    const model = cubeModel()
    const [pz, nz, a] = model.candidateDirections
    const tilted = { ...model, candidateDirections: [pz!, nz!], tiltDirections: [a!] }

    expect(activeDirectionOf(tilted, nz!)).toBe(1)
    expect(activeDirectionOf(tilted, a!)).toBe(2)
    expect(activeDirectionOf(tilted, { x: 1, y: 0, z: 0 })).toBeNull()
    expect(activeDirectionOf(model, { x: 1, y: 0, z: 0 })).toBeNull()
    expect(directionAt(tilted, 1)).toEqual(nz)
    expect(directionAt(tilted, 2)).toEqual(a)
    expect(directionAt(tilted, 3)).toBeNull()
    expect(directionAt(model, 4)).toBeNull()
  })
})

describe('directionIndexOf', () => {
  it('finds a direction, and reports -1 for one that is absent', () => {
    const model = cubeModel()

    expect(directionIndexOf(model, { x: 0, y: 0, z: -1 })).toBe(1)
    expect(directionIndexOf(model, { x: 1, y: 0, z: 0 })).toBe(-1)
  })

  it('tolerates float drift rather than requiring bit equality', () => {
    const model = cubeModel()

    expect(directionIndexOf(model, { x: 0, y: 0, z: 1 - 1e-9 })).toBe(0)
  })
})

describe('directionLabel', () => {
  it('names an axis', () => {
    expect(directionLabel({ x: 0, y: 0, z: 1 })).toBe('+Z')
    expect(directionLabel({ x: 0, y: -1, z: 0 })).toBe('−Y')
    expect(directionLabel({ x: 1, y: 0, z: 0 })).toBe('+X')
  })

  /**
   * Real parts return tilted directions alongside the axis-aligned ones — a 36°
   * five-axis setup among them. Axis-aligned is the common case, not the only
   * one, so the general form has to be readable too.
   */
  it('spells out a direction that is not an axis', () => {
    const tilted: Vec3 = { x: 0.587_785_252_292_476_9, y: 0, z: 0.809_016_994_374_944_8 }

    expect(directionLabel(tilted)).toBe('0.588, 0, 0.809')
  })

  it('does not call a non-unit vector an axis', () => {
    expect(directionLabel({ x: 0, y: 0, z: 0.5 })).toBe('0, 0, 0.5')
  })
})
