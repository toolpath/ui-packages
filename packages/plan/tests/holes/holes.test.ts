import { describe, expect, it } from 'vitest'
import {
  holeGroupsOf,
  holeKey,
  holeKindOf,
  holeRows,
  holesAmong,
  isReadHole,
  regionsKey,
  sameHoleShape,
  type HoleShape,
} from '../../src/holes/holes'

const up = { x: 0, y: 0, z: 1 }
const down = { x: 0, y: 0, z: -1 }
const hole: HoleShape = {
  kind: 'blind',
  diameter: 5,
  depth: 12,
  tipAngle: 118,
  thread: null,
  direction: up,
}
const m6 = { basicDiameter: 6, threadPitch: 1, leftHand: false }
/** 5/32" (3.96875 mm), read either side of a rounding step at four places: kernel noise. */
const fiveThirtySeconds = (noise: number): HoleShape => ({
  ...hole,
  diameter: 3.96875 + noise,
  depth: 3.96875 - noise,
})

describe('sameHoleShape', () => {
  it('matches holes whose figures differ by kernel noise, across a rounding step', () => {
    expect(sameHoleShape(fiveThirtySeconds(-1e-12), fiveThirtySeconds(1e-12))).toBe(true)
  })

  it('tells apart holes that differ in any figure, kind, hand or presence of a thread', () => {
    expect(sameHoleShape(hole, { ...hole, diameter: 5.001 })).toBe(false)
    expect(sameHoleShape(hole, { ...hole, tipAngle: 90 })).toBe(false)
    expect(sameHoleShape(hole, { ...hole, kind: 'through' })).toBe(false)
    expect(sameHoleShape(hole, { ...hole, thread: m6 })).toBe(false)
    expect(
      sameHoleShape({ ...hole, thread: m6 }, { ...hole, thread: { ...m6, leftHand: true } }),
    ).toBe(false)
    expect(sameHoleShape(hole, { ...hole, direction: down })).toBe(false)
  })
})

describe('holeKindOf', () => {
  it('reads every Engine hole type as blind or through', () => {
    expect(holeKindOf('blind_hole')).toBe('blind')
    expect(holeKindOf('filleted_blind_hole')).toBe('blind')
    expect(holeKindOf('threaded_blind_hole')).toBe('blind')
    expect(holeKindOf('through_hole')).toBe('through')
    expect(holeKindOf('threaded_through_hole')).toBe('through')
  })

  it('reads no other type as a hole, including names an object inherits', () => {
    expect(holeKindOf('open_pocket')).toBeNull()
    expect(holeKindOf(undefined)).toBeNull()
    expect(holeKindOf('toString')).toBeNull()
    expect(holeKindOf('constructor')).toBeNull()
    expect(holeKindOf('__proto__')).toBeNull()
  })
})

describe('holeKey', () => {
  it('is one key for holes alike to four places', () => {
    expect(holeKey({ ...hole, diameter: 5.00001 })).toBe(holeKey(hole))
  })

  it('is one key for directions that differ only in the sign of a zero', () => {
    const noisy = { ...hole, direction: { x: -0.00001, y: -0, z: 1 } }
    expect(holeKey(noisy)).toBe(holeKey(hole))
  })

  it('tells holes apart by kind, bore, depth, bottom, thread, hand, %, process and direction', () => {
    const others: Array<HoleShape> = [
      { ...hole, kind: 'through' },
      { ...hole, diameter: 5.1 },
      { ...hole, depth: 12.1 },
      { ...hole, tipAngle: 180 },
      { ...hole, thread: m6 },
      { ...hole, thread: { ...m6, leftHand: true } },
      { ...hole, thread: { ...m6, threadPitch: 0.75 } },
      { ...hole, thread: { ...m6, percentage: 65 } },
      { ...hole, thread: { ...m6, process: 'formTap' } },
      { ...hole, direction: down },
      { ...hole, direction: null },
    ]
    const keys = new Set([hole, ...others].map(holeKey))
    expect(keys.size).toBe(others.length + 1)
  })

  it('reads no bottom on a through hole', () => {
    const through: HoleShape = { ...hole, kind: 'through' }
    expect(holeKey({ ...through, tipAngle: 180 })).toBe(holeKey(through))
  })
})

describe('isReadHole', () => {
  it('reads a hole whose every figure is a finite number', () => {
    expect(isReadHole(hole)).toBe(true)
    expect(isReadHole({ ...hole, thread: m6, direction: null })).toBe(true)
  })

  it('does not read a hole with a figure of its key that is not a number', () => {
    expect(isReadHole({ ...hole, diameter: Number.NaN })).toBe(false)
    expect(isReadHole({ ...hole, direction: { ...up, z: Number.POSITIVE_INFINITY } })).toBe(false)
    expect(isReadHole({ ...hole, thread: { ...m6, threadPitch: Number.NaN } })).toBe(false)
  })

  it('ignores a through hole’s cone, which is not part of its key', () => {
    expect(isReadHole({ ...hole, kind: 'through', tipAngle: Number.NaN })).toBe(true)
  })
})

describe('holeRows', () => {
  const row = (tag: string, shape: HoleShape | null, tool = 'Drill') => ({
    tag,
    label: tag,
    tool,
    ...(shape ? { bore: { diameter: shape.diameter, label: tag, hole: shape } } : {}),
  })
  const tagsOf = (rows: Array<{ tags: Array<string> }>) => rows.map(({ tags }) => tags)

  it('lists identical holes as one row where the first is, everything else as it is', () => {
    const rows = [row('a', hole), row('p', null), row('b', { ...hole, depth: 8 }), row('c', hole)]
    expect(holeRows(rows).map(({ row: lead, tags }) => [lead.tag, tags])).toEqual([
      ['a', ['a', 'c']],
      ['p', ['p']],
      ['b', ['b']],
    ])
  })

  it('keeps identical holes apart where they differ in what else the list asks them to share', () => {
    const rows = [row('a', hole, 'Drill'), row('b', hole, 'End mill'), row('c', hole, 'Drill')]
    expect(tagsOf(holeRows(rows, (each) => each.tool))).toEqual([['a', 'c'], ['b']])
  })

  it('lists a hole apart from those identical to it where its bore says so', () => {
    const apart = { ...row('b', hole), bore: { diameter: 5, label: 'b', hole, apart: 'b' } }
    expect(holeRows([row('a', hole), apart, row('c', hole)]).map(({ tags }) => tags)).toEqual([
      ['a', 'c'],
      ['b'],
    ])
  })

  it('never groups rows with no hole read, however alike', () => {
    expect(tagsOf(holeRows([row('p', null), row('q', null)]))).toEqual([['p'], ['q']])
  })

  it('never groups holes whose shape has a figure that is not a number', () => {
    const unread = { ...hole, depth: Number.NaN }
    const endless = { ...hole, thread: { ...m6, threadPitch: Number.POSITIVE_INFINITY } }
    const rows = [row('a', unread), row('b', unread), row('c', endless), row('d', endless)]
    expect(tagsOf(holeRows(rows))).toEqual([['a'], ['b'], ['c'], ['d']])
  })

  it('lists holes kernel noise sets either side of a rounding step as one row', () => {
    const rows = [row('a', fiveThirtySeconds(-1e-12)), row('b', fiveThirtySeconds(1e-12))]
    expect(tagsOf(holeRows(rows))).toEqual([['a', 'b']])
  })

  it('leaves the rows it is given as they were', () => {
    const rows = [row('a', hole), row('b', hole)]
    const before = structuredClone(rows)
    holeRows(rows)
    expect(rows).toEqual(before)
  })
})

describe('regionsKey', () => {
  it('is one key for a set of faces, in any order and each face once', () => {
    expect(regionsKey([9, 2, 2, 10])).toBe('2,9,10')
    expect(regionsKey([10, 9, 2])).toBe(regionsKey([2, 9, 10]))
    expect(regionsKey([])).toBe('')
  })
})

describe('holesAmong', () => {
  const feature = (tag: string, regions: Array<number>, shape: HoleShape | null = hole) => ({
    tag,
    label: tag,
    regions,
    ...(shape ? { bore: { diameter: shape.diameter, label: tag, hole: shape } } : {}),
  })

  it('takes the holes all of whose faces are among the regions, identical ones as one row', () => {
    const { rows, rest } = holesAmong(
      [feature('a', [1, 2]), feature('b', [3, 4]), feature('c', [5, 6]), feature('p', [7], null)],
      [1, 2, 3, 4, 5, 7, 9],
    )
    expect(rows.map(({ tags }) => tags)).toEqual([['a', 'b']])
    // c has a face left out; p is no hole.
    expect(rest).toEqual([5, 7, 9])
  })

  it('keeps holes apart that differ in what else the list asks them to share', () => {
    const { rows } = holesAmong(
      [feature('a', [1, 2]), feature('b', [3, 4]), feature('c', [5, 6])],
      [1, 2, 3, 4, 5, 6],
      (each) => (each.tag === 'b' ? 'apart' : ''),
    )
    expect(rows.map(({ tags }) => tags)).toEqual([['a', 'c'], ['b']])
  })

  it('takes a hole read from two directions once', () => {
    const below = { ...hole, direction: down }
    const { rows } = holesAmong([feature('top', [1, 2]), feature('bottom', [2, 1], below)], [1, 2])
    expect(rows.map(({ tags }) => tags)).toEqual([['top']])
  })

  it('takes no hole with no faces', () => {
    const { rows, rest } = holesAmong([feature('empty', [])], [1])
    expect(rows).toEqual([])
    expect(rest).toEqual([1])
  })
})

describe('holeGroupsOf', () => {
  const placed = (tag: string, place: string, shape: HoleShape = hole) => ({
    tag,
    regions: [tag.length],
    hole: shape,
    place,
  })

  it('groups identical holes in one place, smallest then shallowest first', () => {
    const groups = holeGroupsOf([
      placed('a', 'f1'),
      placed('b', 'f1', { ...hole, depth: 4 }),
      placed('c', 'f1'),
      placed('d', 'f1', { ...hole, diameter: 3 }),
    ])
    expect(groups.map((group) => group.holes.map((each) => each.tag))).toEqual([
      ['d'],
      ['b'],
      ['a', 'c'],
    ])
  })

  it('groups holes kernel noise sets either side of a rounding step', () => {
    const groups = holeGroupsOf([
      placed('a', 'f1', fiveThirtySeconds(-1e-12)),
      placed('b', 'f1', fiveThirtySeconds(1e-12)),
    ])
    expect(groups.map((group) => group.holes.map((each) => each.tag))).toEqual([['a', 'b']])
  })

  it('keeps identical holes in two places apart', () => {
    const groups = holeGroupsOf([placed('a', 'f1'), placed('b', 'open'), placed('c', 'f1')])
    expect(groups.map((group) => group.holes.map((each) => each.tag))).toEqual([['a', 'c'], ['b']])
    expect(new Set(groups.map((group) => group.key)).size).toBe(2)
  })

  it('never groups holes whose shape has a figure that is not a number, and lists them last', () => {
    const unread = { ...hole, depth: Number.NaN }
    const groups = holeGroupsOf([
      placed('a', 'f1', unread),
      placed('b', 'f1', unread),
      placed('c', 'f1'),
    ])
    expect(groups.map((group) => group.holes.map((each) => each.tag))).toEqual([
      ['c'],
      ['a'],
      ['b'],
    ])
  })
})
