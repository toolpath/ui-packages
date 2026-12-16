import { describe, expect, it } from 'vitest'
import {
  addFeatures,
  assignFrom,
  assignInto,
  assignmentOf,
  assignTargetOf,
  currentFor,
  doneAsSaved,
  frameIdOf,
  directionsOf,
  framesOf,
  holdsFor,
  limitPassed,
  locate,
  matchDirection,
  MAX_CRIB_LIBRARIES,
  MAX_FEATURES,
  MAX_FUSION_LIBRARIES,
  MAX_SETUP_GROUPS,
  MAX_SETUPS,
  moveFeatures,
  newlyOutOfReach,
  nextName,
  outOfReach,
  parseDraftPlan,
  planFromResults,
  plannedSetups,
  removeFromPlan,
  restoreFeature,
  sendsTilt,
  setDirection,
  setupGroupsOf,
  setupReaches,
  setupsFromPlan,
  unassignFeature,
  withDone,
  withoutDone,
  statedFrom,
  type Assigned,
  type DraftSetup,
  type MachineProcess,
  type PlanMadeFrom,
} from '../../src/draft/constraints'
import { statementOf } from '../../src/draft/statement'
import { DEFAULTS, down, front, M1, on, setup3, side, tag, tilting, up } from './build'

/** A unit direction this many degrees from +Z, toward +X. */
const fromZ = (degrees: number) => {
  const angle = (degrees * Math.PI) / 180
  return { x: Math.sin(angle), y: 0, z: Math.cos(angle) }
}

describe('matchDirection', () => {
  // Toolpath's own tokens: never exactly what a face measures.
  const served = { x: 1e-17, y: 0, z: 1 }
  const detected = { x: 0, y: 1, z: 0 }

  it('takes the part’s direction exactly as served when a pick is within 0.1°', () => {
    expect(matchDirection([detected, served], fromZ(0.08))).toEqual({ direction: served, index: 1 })
  })

  it('keeps a pick past 0.1° as a direction the part does not have, unit length', () => {
    const { direction, index } = matchDirection([served], { x: 0, y: 2, z: 2 })
    expect(index).toBe(-1)
    expect(direction.x).toBe(0)
    expect(direction.y).toBeCloseTo(Math.SQRT1_2, 12)
    expect(direction.z).toBeCloseTo(Math.SQRT1_2, 12)
    expect(matchDirection([served], fromZ(0.12)).index).toBe(-1)
  })

  it('never takes the opposite direction: a flipped pick matches the other way', () => {
    expect(matchDirection([served, down], down)).toEqual({ direction: down, index: 1 })
    expect(matchDirection([served], down).index).toBe(-1)
  })

  it('prefers the first of two within reach: analyzed before detected', () => {
    const near = fromZ(0.06)
    expect(matchDirection([served, near], fromZ(0.03)).index).toBe(0)
    expect(matchDirection([near, served], fromZ(0.03)).index).toBe(0)
  })
})

describe('setupReaches, as the Engine reads a setup’s reach', () => {
  const held = tilting('s', up)

  it('reaches its own direction, whatever the machine', () => {
    expect(setupReaches(held, 0, up)).toBe(true)
    expect(setupReaches(setup3('s', up), 0, up)).toBe(true)
    expect(setupReaches({ ...held, workholding: 'vacuumTable' }, 90, up)).toBe(true)
  })

  it('reaches a direction within the tilt, and one exactly at it', () => {
    expect(setupReaches(held, 30, fromZ(20))).toBe(true)
    expect(setupReaches(held, 30, fromZ(30))).toBe(true)
    expect(setupReaches(held, 90, side)).toBe(true)
  })

  it('does not reach past the tilt, nor tilt with a machine that tilts none', () => {
    expect(setupReaches(held, 30, fromZ(30.01))).toBe(false)
    expect(setupReaches(held, 0, fromZ(1))).toBe(false)
  })

  it('never reaches the opposite direction, even tilting 180°', () => {
    expect(setupReaches(held, 180, down)).toBe(false)
    expect(setupReaches(held, 180, fromZ(179))).toBe(true)
  })

  it('reaches only its own direction 3 axis, or on a vacuum table', () => {
    expect(setupReaches(setup3('s', up), 90, side)).toBe(false)
    expect(setupReaches({ ...held, workholding: 'vacuumTable' }, 90, side)).toBe(false)
  })

  it('reads directions of any length, as the kernel’s unit ones', () => {
    expect(setupReaches(held, 45, { x: 2, y: 0, z: 2 })).toBe(true)
  })
})

describe('outOfReach', () => {
  it('finds each direction a setup states a feature from and does not reach, once', () => {
    const setups = [
      tilting('a', up, [tag('p', side), tag('q', side), tag('r', front)], {
        machineProfileId: 'm2',
      }),
      tilting('b', up, [tag('s', side)]),
    ]
    const tilts = (machine: string) => (machine === 'm1' ? 90 : 45)
    expect(outOfReach(setups, tilts).map(({ setup, direction }) => [setup.id, direction])).toEqual([
      ['a', side],
      ['a', front],
    ])
    // With no tilt known, a 3+2 setup reaches only its own direction.
    expect(outOfReach(setups).map(({ setup }) => setup.id)).toEqual(['a', 'a', 'b'])
    expect(outOfReach([tilting('c', up, ['p'], { machineProfileId: '' })], tilts)).toEqual([])
  })
})

describe('framesOf', () => {
  it('groups a 3+2 setup’s features by direction, its own first, then as first named', () => {
    const setup = tilting('s', up, [tag('a', side), 'b', tag('c', front), tag('d', side)])
    expect(framesOf(setup)).toEqual([
      {
        id: frameIdOf('s', up),
        name: 'Frame 1',
        setupId: 's',
        direction: up,
        features: [tag('b')],
      },
      {
        id: frameIdOf('s', side),
        name: 'Frame 2',
        setupId: 's',
        direction: side,
        features: [tag('a', side), tag('d', side)],
      },
      {
        id: frameIdOf('s', front),
        name: 'Frame 3',
        setupId: 's',
        direction: front,
        features: [tag('c', front)],
      },
    ])
  })

  it('has no frame of its own direction without features there, and none of a 3 axis setup', () => {
    expect(framesOf(tilting('s', up, [tag('a', side)])).map((each) => each.direction)).toEqual([
      side,
    ])
    expect(framesOf(tilting('s', up))).toEqual([])
    expect(framesOf(setup3('s', up, ['a']))).toEqual([])
  })

  it('renumbers once a frame goes with its last feature, each keeping its id', () => {
    const setup = tilting('s', up, [tag('a', side), tag('c', front)])
    const [, second] = framesOf(setup)
    const left = removeFromPlan([setup], { features: [{ tag: 'a', setupId: 's' }], ids: [] })
    expect(framesOf(left[0]!)).toEqual([{ ...second!, name: 'Frame 1' }])
    // An empty frame, by its id.
    const empty = tilting('s', up, [tag('c', front)], { frames: [side, front] })
    expect(
      removeFromPlan([empty], { features: [], ids: [frameIdOf('s', side)] })[0]!.frames,
    ).toEqual([front])
  })

  it('reads a 3+2 setup’s frames in their stored order, empty ones included', () => {
    const setup = tilting('s', up, [tag('a', side)], { frames: [front, side, up] })
    expect(framesOf(setup).map((frame) => [frame.name, frame.direction, frame.features])).toEqual([
      ['Frame 1', front, []],
      ['Frame 2', side, [tag('a', side)]],
      ['Frame 3', up, []],
    ])
    // Only the directions it states features from are stated: no empty frame is sent.
    expect(directionsOf(setup)).toEqual([up, side])
  })

  it('names frames by ids no setup id has: JSON, which no setup id begins', () => {
    expect(frameIdOf('s', up)).toBe('["s",0,0,1]')
    expect(frameIdOf('a","b', up)).not.toBe(frameIdOf('a', { x: 0, y: 0, z: 1 }))
  })
})

describe('nextName', () => {
  it('names one past the highest of its word, never twice', () => {
    expect(nextName([], 'Job')).toBe('Job 1')
    expect(nextName(['Setup 2', 'Setup 7', 'Top', 'Job 9'], 'Setup')).toBe('Setup 8')
    expect(nextName(['Frame (1)'], 'Frame')).toBe('Frame 1')
  })
})

describe('the statement', () => {
  it('states each setup in order, a 3+2 setup once for each direction it states features from', () => {
    const setups = [
      tilting('top', up, [tag('b', side), 'a', tag('d', front), tag('e', side)]),
      ...on({ machineProfileId: 'm2' }, setup3('bottom', down, ['c'])),
      tilting('empty', front, [], { machineProfileId: 'm3' }),
    ]
    // Tilted features are stated, from their own directions, as the old builder stated frames.
    expect(statementOf(setups)).toEqual({
      setups: [
        { orientations: [{ direction: up, features: ['a'] }] },
        { orientations: [{ direction: side, features: ['b', 'e'] }] },
        { orientations: [{ direction: front, features: ['d'] }] },
        { orientations: [{ direction: down, features: ['c'] }] },
        { orientations: [{ direction: front, features: [] }] },
      ],
    })
  })

  it('states nothing with no setups: Toolpath decides', () => {
    expect(statementOf([])).toBeNull()
  })

  it('states no empty frame: with and without them, the same statement', () => {
    const plain = [tilting('top', up, [tag('b', side), 'a']), tilting('empty', front, [])]
    const empty = [
      tilting('top', up, [tag('b', side), 'a'], { frames: [down, side, up] }),
      tilting('empty', front, [], { frames: [up] }),
    ]
    expect(statementOf(empty)).toEqual(statementOf(plain))
  })
})

describe('newlyOutOfReach', () => {
  const own = (regions: Array<number>) => ({
    custom: { regions, preparationId: '0' },
    direction: down,
  })
  const far = [tilting('t', up, [tag('a', down), own([1])])]

  it('finds each feature an edit puts out of reach, never one left as it was', () => {
    expect(newlyOutOfReach(far, far, () => 90)).toEqual([])
    const more = [{ ...far[0]!, features: [...far[0]!.features, tag('b', down)] }]
    expect(newlyOutOfReach(far, more, () => 90)).toEqual([{ setup: more[0], direction: down }])
    // A machine tilting less: what was out of reach under it before is not new.
    const turned = [tilting('t', up, [tag('a', fromZ(60))])]
    expect(newlyOutOfReach(turned, turned, () => 30)).toEqual([])
  })

  it('reads a feature of the setup’s own out of reach, its regions edited, as the same; one more as new', () => {
    const edited = [{ ...far[0]!, features: [tag('a', down), own([1, 2])] }]
    expect(newlyOutOfReach(far, edited, () => 90)).toEqual([])
    const added = [{ ...far[0]!, features: [...far[0]!.features, own([3])] }]
    expect(newlyOutOfReach(far, added, () => 90)).toEqual([{ setup: added[0], direction: down }])
  })
})

describe('reading a direction', () => {
  it('refuses a zero vector, which points nowhere, as a setup’s or a feature’s direction', () => {
    const zero = { x: 0, y: 0, z: 0 }
    const read = (setup: unknown) => parseDraftPlan({ mayAddSetups: true, setups: [setup] })
    expect(read({ ...setup3('s', up), direction: zero })).toEqual({
      invalid: { kind: 'setupDirection' },
    })
    expect(read(tilting('s', up, [{ tag: 'a', direction: zero }]))).toEqual({
      invalid: { kind: 'featureDirection' },
    })
  })
})

describe('setupGroupsOf', () => {
  const ids = (setups: Array<DraftSetup>) =>
    setupGroupsOf(setups).map((group) => group.map((setup) => setup.id))

  it('makes one group of setups one after another with one machine, crib and workholding', () => {
    expect(ids([setup3('a', up), setup3('b', down), setup3('c', side)])).toEqual([['a', 'b', 'c']])
    expect(setupGroupsOf([])).toEqual([])
  })

  it('starts a group where the machine changes', () => {
    expect(
      ids([
        setup3('a', up),
        ...on({ machineProfileId: 'm2' }, setup3('b', down), setup3('c', side)),
      ]),
    ).toEqual([['a'], ['b', 'c']])
  })

  it('starts a group where the crib changes, its libraries or only their order', () => {
    const lib2 = { kind: 'explicit' as const, id: 'lib2' }
    const both = [M1.toolCrib[0]!, lib2]
    expect(
      ids([
        setup3('a', up, [], { toolCrib: both }),
        setup3('b', down, [], { toolCrib: [...both].reverse() }),
        setup3('c', side, [], { toolCrib: [...both].reverse() }),
        setup3('d', front),
      ]),
    ).toEqual([['a'], ['b', 'c'], ['d']])
  })

  it('starts a group where the workholding changes, the machine and crib the same', () => {
    expect(
      ids([
        setup3('a', up),
        ...on({ workholding: 'vacuumTable' }, setup3('b', down), setup3('c', side)),
        setup3('d', front),
      ]),
    ).toEqual([['a'], ['b', 'c'], ['d']])
  })

  it('starts a group where the vise grip changes, one stated or none', () => {
    const grip = { viseGrip: { min: 4, max: 12 } }
    expect(
      ids([
        setup3('a', up),
        ...on(grip, setup3('b', down), setup3('c', side)),
        setup3('d', front, [], { viseGrip: { min: 4, max: 11 } }),
      ]),
    ).toEqual([['a'], ['b', 'c'], ['d']])
  })

  it('groups by the grip held: none stated is the default’s, 3 to 10', () => {
    expect(
      ids([setup3('a', up), setup3('b', down, [], { viseGrip: { min: 3, max: 10 } })]),
    ).toEqual([['a', 'b']])
    expect(ids([setup3('a', up), setup3('b', down, [], { viseGrip: { min: 3, max: 5 } })])).toEqual(
      [['a'], ['b']],
    )
    // A repeated direction across them is one group's.
    const twice = (viseGrip: { min: number; max: number }) => {
      const parsed = parseDraftPlan({
        mayAddSetups: false,
        setups: [setup3('a', up), setup3('b', up, [], { viseGrip })],
      })
      return 'invalid' in parsed ? parsed.invalid.kind : null
    }
    expect(twice({ min: 3, max: 10 })).toBe('directionTwice')
    expect(twice({ min: 3, max: 5 })).toBeNull()
  })

  it('starts a group where a 3+2 setup follows a 3 axis one on one machine: its tilt is sent', () => {
    expect(
      ids([setup3('a', up), tilting('b', down), tilting('c', side), setup3('d', front)]),
    ).toEqual([['a'], ['b', 'c'], ['d']])
    expect(sendsTilt(tilting('b', down))).toBe(true)
    expect(sendsTilt(setup3('a', up))).toBe(false)
  })

  it('keeps a 3+2 setup of no machine with 3 axis ones of none: no tilt is sent', () => {
    const none = { machineProfileId: '' }
    expect(sendsTilt(tilting('b', down, [], none))).toBe(false)
    expect(ids(on(none, setup3('a', up), tilting('b', down)))).toEqual([['a', 'b']])
  })

  it('makes three groups of A, B, then A again: only setups one after another are one group', () => {
    expect(
      ids([setup3('a', up), ...on({ machineProfileId: 'm2' }, setup3('b', up)), setup3('c', up)]),
    ).toEqual([['a'], ['b'], ['c']])
  })
})

describe('limitPassed', () => {
  const fusion = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({ kind: 'explicit' as const, id: `f${from + i}` }))
  /** Setups held ways of their own, each with the crib given. */
  const withCribs = (...cribs: Array<DraftSetup['toolCrib']>) =>
    cribs.map((toolCrib, i) => setup3(`s${i}`, { x: 1, y: i, z: 0 }, [], { toolCrib }))

  it('takes at most 16 Fusion libraries across the setups’ cribs, each counted once', () => {
    const half = MAX_FUSION_LIBRARIES / 2
    expect(limitPassed(withCribs(fusion(0, half), fusion(half, half)))).toBeNull()
    expect(limitPassed(withCribs(fusion(0, half), fusion(0, half), fusion(half, half)))).toBeNull()
    expect(limitPassed(withCribs(fusion(0, half), fusion(half, half + 1)))).toEqual({
      kind: 'tooManyFusionLibraries',
      max: MAX_FUSION_LIBRARIES,
    })
    // Implicit libraries are not Fusion libraries.
    expect(limitPassed(withCribs([...fusion(0, half), ...M1.toolCrib], fusion(half, half)))).toBe(
      null,
    )
  })

  it('takes at most 16 groups, a change of workholding starting one as a machine does', () => {
    const byTurns = (count: number) =>
      Array.from({ length: count }, (_, i) =>
        setup3(`s${i}`, { x: 1, y: i, z: 0 }, [], {
          workholding: i % 2 ? 'vacuumTable' : 'syntheticVise',
        }),
      )
    expect(limitPassed(byTurns(MAX_SETUP_GROUPS))).toBeNull()
    expect(limitPassed(byTurns(MAX_SETUP_GROUPS + 1))).toEqual({
      kind: 'tooManyGroups',
      max: MAX_SETUP_GROUPS,
    })
  })

  it('takes at most 64 setups, and 5000 features in a setup, however many directions', () => {
    const setups = (count: number) =>
      Array.from({ length: count }, (_, i) => setup3(`s${i}`, { x: 1, y: i, z: 0 }))
    expect(limitPassed(setups(MAX_SETUPS))).toBeNull()
    expect(limitPassed(setups(MAX_SETUPS + 1))).toEqual({ kind: 'tooManySetups', max: MAX_SETUPS })
    const crowded = (count: number) =>
      tilting(
        's',
        up,
        Array.from({ length: count }, (_, i) => tag(i.toString(16), i % 2 ? side : up)),
      )
    expect(limitPassed([crowded(MAX_FEATURES)])).toBeNull()
    expect(limitPassed([crowded(MAX_FEATURES + 1)])).toEqual({
      kind: 'tooManyFeatures',
      max: MAX_FEATURES,
    })
  })
})

describe('parseDraftPlan', () => {
  const custom = { regions: [3, 4], preparationId: 'a1' }
  const valid = {
    mayAddSetups: true,
    setups: [
      setup3('top', up, ['a1', { custom }]),
      tilting('tilted', down, ['b2', tag('c3', side), { custom, direction: front }]),
      setup3('top2', up, [], { workholding: 'vacuumTable', machineProfileId: 'm2' }),
    ],
  }
  /** The valid plan with one field of its first setup changed. */
  const withSetup = (change: Record<string, unknown>, at = 0) => ({
    ...valid,
    setups: valid.setups.map((setup, i) => (i === at ? { ...setup, ...change } : setup)),
  })
  const withFeature = (feature: unknown, at = 0) =>
    withSetup({ features: [...valid.setups[at]!.features, feature] }, at)
  const kind = (value: unknown) => {
    const parsed = parseDraftPlan(value)
    return 'invalid' in parsed ? parsed.invalid.kind : null
  }

  it('keeps a well-formed plan as it is', () => {
    expect(parseDraftPlan(valid)).toEqual(valid)
    expect(parseDraftPlan({ mayAddSetups: false, setups: [] })).toEqual({
      mayAddSetups: false,
      setups: [],
    })
  })

  it('keeps a 3+2 setup cut from its opposite way, setups on a vacuum table, and one way twice in two groups', () => {
    const plans = [
      [tilting('top', up, ['a1', tag('c3', side), tag('f', down)]), setup3('bottom', down, ['d4'])],
      [
        setup3('top', up, ['a1'], { workholding: 'vacuumTable' }),
        setup3('side', side, ['c3'], { workholding: 'vacuumTable' }),
      ],
      // Held alike but for the grip: two groups, never joined.
      [setup3('a', up, ['a1']), setup3('b', up, ['b2'], { viseGrip: { min: 20, max: 50 } })],
    ].map((setups) => ({ mayAddSetups: false, setups }))
    for (const plan of plans) {
      expect(parseDraftPlan(plan)).toEqual(plan)
    }
  })

  it('keeps a 3+2 setup’s frames, empty ones included, and reads them from its features where none are stored', () => {
    const framed = withSetup({ frames: [down, front, up, side] }, 1)
    expect(parseDraftPlan(framed)).toEqual(framed)
    const { frames: _frames, ...unframed } = valid.setups[1]!
    expect(parseDraftPlan(withSetup(unframed, 1))).toEqual(valid)
    expect(valid.setups[1]!.frames).toEqual([down, side, front])
  })

  it('reads stale frames: one missing a feature’s direction refused, one listed with no features an empty frame', () => {
    // Its features are cut from −Z (its own), +X and +Y.
    expect(kind(withSetup({ frames: [down, side] }, 1))).toBe('setupFrames')
    const extra = parseDraftPlan(withSetup({ frames: [down, side, front, up] }, 1))
    expect('setups' in extra && framesOf(extra.setups[1]!).at(-1)).toMatchObject({
      direction: up,
      features: [],
    })
  })

  it('refuses frames on a 3 axis setup, or a 3+2 setup’s frames not each a direction once and one for each feature', () => {
    expect(kind(withSetup({ frames: [up] }))).toBe('setupFrames')
    expect(kind(withSetup({ frames: [down, side, front, side] }, 1))).toBe('setupFrames')
    expect(kind(withSetup({ frames: [down, side] }, 1))).toBe('setupFrames')
    expect(kind(withSetup({ frames: [down, side, front, { x: 0, y: 0, z: 0 }] }, 1))).toBe(
      'setupFrames',
    )
    expect(kind(withSetup({ frames: 'up' }, 1))).toBe('setupFrames')
  })

  it('drops anything else stored, and trims names, naming a blank one as a new one is', () => {
    const parsed = parseDraftPlan({
      mayAddSetups: false,
      extra: 1,
      setups: [
        { ...setup3('top', up), name: ` ${'x'.repeat(120)} `, stamp: 2 },
        { ...setup3('side', side, [{ tag: 'a', extra: 1 } as never]), name: '' },
      ],
    })
    expect(parsed).toEqual({
      mayAddSetups: false,
      setups: [
        { ...setup3('top', up), name: 'x'.repeat(100) },
        { ...setup3('side', side, ['a']), name: 'Setup 1' },
      ],
    })
  })

  it('needs every field: nothing is inherited', () => {
    expect(kind([])).toBe('notAPlan')
    expect(kind({ setups: [] })).toBe('notAPlan')
    expect(kind({ mayAddSetups: 'yes', setups: [] })).toBe('notAPlan')
    expect(kind({ mayAddSetups: true })).toBe('notAPlan')
    expect(kind(withSetup({ id: undefined }))).toBe('badId')
    expect(kind(withSetup({ name: 3 }))).toBe('badId')
    expect(kind({ mayAddSetups: true, setups: ['setup'] })).toBe('badId')
    expect(kind(withSetup({ machineProfileId: undefined }))).toBe('setupFields')
    expect(kind(withSetup({ toolCrib: [{ kind: 'other', id: 'x' }] }))).toBe('setupFields')
    expect(kind(withSetup({ toolCrib: undefined }))).toBe('setupFields')
    expect(kind(withSetup({ toolCrib: [...M1.toolCrib, ...M1.toolCrib] }))).toBe('setupFields')
    expect(kind(withSetup({ direction: { x: 0 } }))).toBe('setupDirection')
    expect(kind(withSetup({ process: undefined }))).toBe('setupProcess')
    expect(kind(withSetup({ process: '3+1' }))).toBe('setupProcess')
    expect(kind(withSetup({ process: 'turning' }))).toBe('setupProcess')
    expect(kind(withSetup({ workholding: undefined }))).toBe('setupWorkholding')
    expect(kind(withSetup({ features: undefined }))).toBe('notFeatures')
    expect(kind(withSetup({ frames: [], features: undefined }))).toBe('notFeatures')
    expect(kind(withFeature({ tag: 'XYZ' }))).toBe('notFeatures')
    expect(kind(withFeature({ tag: 'ab', custom }))).toBe('notFeatures')
    expect(kind(withFeature('ab'))).toBe('notFeatures')
    expect(kind(withFeature({ custom: { regions: [], preparationId: 'a1' } }))).toBe(
      'notCustomFeatures',
    )
    expect(kind(withFeature({ tag: 'ab', direction: 'up' }, 1))).toBe('featureDirection')
  })

  it('keeps a setup with no machine chosen yet, for the app to fill or refuse', () => {
    expect(parseDraftPlan(withSetup({ machineProfileId: '' }))).toEqual(
      withSetup({ machineProfileId: '' }),
    )
  })

  it('keeps a vise setup’s grip; refuses one off a vise, or not finite 0 < min <= max', () => {
    const gripped = withSetup({ viseGrip: { min: 2.5, max: 2.5 } })
    expect(parseDraftPlan(gripped)).toEqual(gripped)
    expect(kind(withSetup({ viseGrip: { min: 2, max: 8 } }, 2))).toBe('setupViseGrip')
    for (const viseGrip of [
      null,
      { min: 0, max: 8 },
      { min: 9, max: 8 },
      { min: '2', max: 8 },
      { min: 2 },
      { min: 2, max: Number.POSITIVE_INFINITY },
    ]) {
      expect(kind(withSetup({ viseGrip }))).toBe('setupViseGrip')
    }
    const extra = parseDraftPlan(withSetup({ viseGrip: { min: 2, max: 8, unit: 'in' } }))
    expect('setups' in extra && extra.setups[0]!.viseGrip).toEqual({ min: 2, max: 8 })
  })

  it('takes setup ids unique, none beginning as a frame id does', () => {
    expect(kind({ ...valid, setups: [...valid.setups, setup3('top', side)] })).toBe('badId')
    expect(kind(withSetup({ id: '["top",0,0,1]' }))).toBe('badId')
  })

  it('stores a feature cut from its setup’s direction with no direction', () => {
    const parsed = parseDraftPlan(withFeature({ tag: 'ee', direction: { x: 0, y: 0, z: -1 } }, 1))
    expect('setups' in parsed && parsed.setups[1]!.features.at(-1)).toEqual({ tag: 'ee' })
    // A 3 axis setup's features are all its direction's.
    const same = parseDraftPlan(withFeature({ tag: 'ee', direction: up }))
    expect('setups' in same && same.setups[0]!.features.at(-1)).toEqual({ tag: 'ee' })
  })

  it('refuses a 3 axis setup a feature from another direction, and 3+2 on a vacuum table', () => {
    expect(kind(withFeature({ tag: 'ee', direction: side }))).toBe('featureDirection')
    expect(kind(withSetup({ workholding: 'vacuumTable' }, 1))).toBe('tiltOnVacuumTable')
  })

  it('takes each feature once in the draft, a repeat in one setup kept once', () => {
    expect(kind({ ...valid, setups: [...valid.setups, setup3('x', side, ['a1'])] })).toBe(
      'assignedTwice',
    )
    const twice = parseDraftPlan({ mayAddSetups: false, setups: [setup3('x', side, ['a', 'a'])] })
    expect('setups' in twice && twice.setups[0]!.features).toEqual([{ tag: 'a' }])
  })

  it('reads a draft beyond any machine’s tilt: reach is checked where tilts are known', () => {
    const far = tilting('t', up, [tag('ab', fromZ(170))])
    expect(kind({ mayAddSetups: false, setups: [far] })).toBeNull()
  })

  it('takes a setup’s direction once a group: again only past a change of machine, crib or workholding', () => {
    const twice = (second: 'syntheticVise' | 'vacuumTable', third = 'syntheticVise') =>
      kind({
        mayAddSetups: false,
        setups: [
          setup3('s1', up),
          setup3('s2', side, [], { workholding: second }),
          setup3('s3', up, [], { workholding: third as 'syntheticVise' }),
        ],
      })
    expect(twice('syntheticVise')).toBe('directionTwice')
    expect(twice('vacuumTable')).toBeNull()
    expect(twice('vacuumTable', 'vacuumTable')).toBeNull()
    const plan = (...setups: Array<DraftSetup>) => kind({ mayAddSetups: false, setups })
    // A tilt is no setup's direction: only setups' directions count.
    expect(plan(tilting('s1', up, [tag('a', side)]), setup3('s2', side))).toBeNull()
    // In another group, a direction is held again.
    expect(plan(setup3('s1', up), ...on({ machineProfileId: 'm2' }, setup3('s2', up)))).toBeNull()
  })

  /** `count` setups in one group, each held a way of its own. */
  const setupsOf = (count: number, prefix = 's') =>
    Array.from({ length: count }, (_, i) => setup3(`${prefix}${i}`, { x: 1, y: i, z: 0 }))

  it('holds the limits: setups, groups, libraries and features', () => {
    expect(kind({ mayAddSetups: false, setups: setupsOf(MAX_SETUPS) })).toBeNull()
    expect(kind({ mayAddSetups: false, setups: setupsOf(MAX_SETUPS + 1) })).toBe('tooManySetups')
    const byTurns = (count: number) =>
      setupsOf(count).map((setup, i) => ({ ...setup, machineProfileId: `m${i % 2}` }))
    expect(kind({ mayAddSetups: false, setups: byTurns(MAX_SETUP_GROUPS) })).toBeNull()
    expect(kind({ mayAddSetups: false, setups: byTurns(MAX_SETUP_GROUPS + 1) })).toBe(
      'tooManyGroups',
    )
    const crib = (count: number) =>
      Array.from({ length: count }, (_, i) => ({ kind: 'explicit', id: `l${i}` }))
    expect(kind(withSetup({ toolCrib: crib(MAX_CRIB_LIBRARIES) }))).toBeNull()
    expect(kind(withSetup({ toolCrib: crib(MAX_CRIB_LIBRARIES + 1) }))).toBe('setupFields')
    const features = Array.from({ length: MAX_FEATURES + 1 }, (_, i) => ({ tag: i.toString(16) }))
    expect(kind(withSetup({ features }))).toBe('notFeatures')
  })
})

describe('locate', () => {
  const setups = [setup3('a', up, ['p']), tilting('b', up, [tag('q', side)])]

  it('locates a setup by its id, and a frame by its frame id', () => {
    expect(locate(setups, 'a')).toMatchObject({ setup: { id: 'a' }, frame: null })
    expect(locate(setups, frameIdOf('b', side))).toMatchObject({
      setup: { id: 'b' },
      frame: { direction: side, name: 'Frame 1' },
    })
    expect(locate(setups, frameIdOf('b', up))).toBeUndefined()
    expect(locate(setups, frameIdOf('a', up))).toBeUndefined()
    expect(locate(setups, 'gone')).toBeUndefined()
  })
})

/** The setups an assignment made, where it was not refused. */
const assignedSetups = (result: Assigned): Array<DraftSetup> => {
  if ('refused' in result) {
    throw new Error(result.refused.kind)
  }
  return result.setups
}

describe('assigning features', () => {
  // Top in a vise, Bottom on a vacuum table, both on m1; Top again on m2: three groups.
  const setups = [
    setup3('top', up, ['a']),
    setup3('bottom', down, [], { workholding: 'vacuumTable' }),
    ...on({ machineProfileId: 'm2' }, setup3('top2', up)),
  ]
  const id = 'ns'

  it('assigns a feature in the setup held its way, and lets it go on a second click', () => {
    const result = assignFrom(setups, { direction: up, tag: 'p', id, defaults: DEFAULTS })
    expect(result).toMatchObject({ setupId: 'top', added: false, unassigned: false })
    const again = assignFrom(assignedSetups(result), {
      direction: up,
      tag: 'p',
      id,
      defaults: DEFAULTS,
    })
    expect(again).toMatchObject({ setupId: 'top', unassigned: true })
    expect(assignedSetups(again)).toEqual(setups)
  })

  it('takes a setup held along the direction, else the first reaching it by tilt', () => {
    const turned = [tilting('t', up), setup3('s', side)]
    expect(assignTargetOf(turned, side)).toBe('s')
    expect(assignTargetOf(turned, side, () => 90)).toBe('s')
    expect(assignTargetOf([tilting('t', up), setup3('s', down)], side, () => 90)).toBe('t')
    const into = assignFrom([turned[0]!], {
      direction: side,
      tag: 'p',
      id,
      defaults: DEFAULTS,
      maxTiltOf: () => 90,
    })
    expect(assignedSetups(into)[0]!.features).toEqual([tag('p', side)])
  })

  it('adds a setup last where none reaches the direction, as the one above it', () => {
    const added = assignFrom(setups, { direction: side, tag: 'p', id, defaults: DEFAULTS })
    expect(added).toMatchObject({ setupId: 'ns', added: true })
    expect(assignedSetups(added).at(-1)).toEqual(
      setup3('ns', side, ['p'], { name: 'Setup 1', machineProfileId: 'm2' }),
    )
  })

  it('adds the first setup as the defaults say, 3 axis on a vacuum table', () => {
    const first = (defaults: typeof DEFAULTS) =>
      assignedSetups(assignFrom([], { direction: up, tag: 'p', id, defaults }))[0]!.process
    expect(first({ ...DEFAULTS, process: '3+2' })).toBe('3+2')
    expect(first({ ...DEFAULTS, process: '3+2', workholding: 'vacuumTable' })).toBe('3axis')
  })

  it('assigns into a setup from a direction, taking the feature from where it was', () => {
    const moved = assignedSetups(assignInto(setups, { setupId: 'top2', tag: 'A', direction: up }))
    expect(assignmentOf(moved, 'a')).toEqual({ setupId: 'top2', tag: 'A', direction: up })
    expect(moved[0]!.features).toEqual([])
    expect(unassignFeature(moved, 'top2', 'a')[2]!.features).toEqual([])
    expect(assignInto(setups, { setupId: 'gone', tag: 'q', direction: up })).toEqual({
      refused: { kind: 'gone' },
    })
  })

  it('stores a direction only where it is not the setup’s', () => {
    const turned = [tilting('t', up)]
    const tilted = assignedSetups(assignInto(turned, { setupId: 't', tag: 'q', direction: side }))
    expect(tilted[0]!.features).toEqual([tag('q', side)])
    const own = assignedSetups(assignInto(turned, { setupId: 't', tag: 'q', direction: up }))
    expect(own[0]!.features).toEqual([tag('q')])
  })
})

describe('addFeatures and moveFeatures', () => {
  const custom = { regions: [1], preparationId: 'a1' }

  it('adds features each from its direction, a tag leaving where it was', () => {
    const setups = [setup3('a', up, ['p']), tilting('t', up)]
    expect(
      addFeatures(setups, 't', [tag('p', side), tag('q', up), { custom, direction: front }]),
    ).toEqual([
      setup3('a', up),
      // Each new direction a frame after the others, in the order added.
      tilting('t', up, [tag('p', side), tag('q'), { custom, direction: front }], {
        frames: [side, up, front],
      }),
    ])
    expect(addFeatures(setups, 'gone', [tag('p')])).toEqual({ refused: { kind: 'gone' } })
  })

  it('moves one of a setup’s own over the same regions out of where it was', () => {
    const setups = [tilting('t', up, [{ custom: { ...custom, regions: [2, 1] }, direction: side }])]
    const moved = addFeatures(setups, 't', [
      { custom: { ...custom, regions: [1, 2] }, direction: front },
    ])
    expect(Array.isArray(moved) && moved[0]!.features).toEqual([
      { custom: { ...custom, regions: [1, 2] }, direction: front },
    ])
  })

  it('moves one of another setup’s own over the same regions, or keeps it there with share', () => {
    const own = { custom: { ...custom, regions: [1, 2] }, direction: side }
    const setups = [tilting('a', up, [own]), tilting('t', up)]
    const added = { custom: { ...custom, regions: [2, 1] }, direction: front }
    const moved = addFeatures(setups, 't', [added])
    expect(Array.isArray(moved) && moved.map((setup) => setup.features)).toEqual([[], [added]])
    const shared = addFeatures(setups, 't', [added], true)
    expect(Array.isArray(shared) && shared.map((setup) => setup.features)).toEqual([[own], [added]])
    // Its own kept too, cut from both ways.
    const both = addFeatures([tilting('t', up, [own])], 't', [added], true)
    expect(Array.isArray(both) && both[0]!.features).toEqual([own, added])
  })

  it('moves features into a setup, each keeping the direction it is cut from', () => {
    const setups = [tilting('a', up, [tag('p', side), { custom }, 'r']), tilting('b', up)]
    const moved = moveFeatures(
      setups,
      [
        { setupId: 'a', feature: { tag: 'p' } },
        { setupId: 'a', feature: { custom: 1 } },
      ],
      'b',
    )
    // The frame its last feature left goes with it.
    expect(moved).toEqual([
      tilting('a', up, ['r']),
      tilting('b', up, [tag('p', side), { custom }], { frames: [side, up] }),
    ])
    // Held the way a feature is cut from, the setup states it with no direction.
    const toSide = moveFeatures(
      [...setups, setup3('c', side)],
      [{ setupId: 'a', feature: { tag: 'p' } }],
      'c',
    )
    expect(Array.isArray(toSide) && toSide[2]!.features).toEqual([tag('p')])
    expect(moveFeatures(setups, [{ setupId: 'a', feature: { custom: 2 } }], 'b')).toEqual({
      refused: { kind: 'gone' },
    })
  })
})

describe('setDirection', () => {
  it('turns a 3 axis setup’s features with it', () => {
    expect(setDirection([setup3('s', up, ['p'])], 's', side)).toEqual([setup3('s', side, ['p'])])
  })

  it('keeps a 3+2 setup’s features where they were cut from', () => {
    const turned = setDirection([tilting('s', up, ['p', tag('q', side)])], 's', side)
    // Its frames keep their directions and their order.
    expect(turned).toEqual([tilting('s', side, [tag('p', up), tag('q')], { frames: [up, side] })])
  })
})

describe('restoreFeature', () => {
  const saved = [setup3('top', up, ['a', 'p', 'b']), tilting('bottom', down, [tag('q', side)])]

  it('puts an assignment back at its place, from its direction, and out of where it went since', () => {
    const moved = assignedSetups(
      assignInto(unassignFeature(saved, 'top', 'p'), {
        setupId: 'bottom',
        tag: 'p',
        direction: down,
      }),
    )
    expect(restoreFeature(moved, saved, 'p')).toEqual(saved)
    const away = unassignFeature(saved, 'bottom', 'q')
    expect(restoreFeature(away, saved, 'q')).toEqual(saved)
  })

  it('takes out an assignment saved nowhere, and passes over a setup made since', () => {
    const more = [...saved, setup3('x', side)]
    const assigned = assignedSetups(assignInto(more, { setupId: 'x', tag: 't', direction: side }))
    expect(restoreFeature(assigned, saved, 't')).toEqual(more)
  })
})

describe('removeFromPlan', () => {
  it('takes out setups, frames with their features, and features named', () => {
    const setups = [
      tilting('a', up, ['p', tag('q', side), tag('r', side)]),
      setup3('b', down, ['s']),
    ]
    expect(
      removeFromPlan(setups, {
        features: [{ tag: 's', setupId: 'b' }],
        ids: [frameIdOf('a', side), 'gone'],
      }),
    ).toEqual([tilting('a', up, ['p']), setup3('b', down)])
    expect(removeFromPlan(setups, { features: [], ids: ['a'] })).toEqual([setups[1]])
  })
})

describe('currentFor and the faces done', () => {
  it('keeps a list stamped with what holds now, or not stamped, and lets the rest go', () => {
    expect(currentFor([1, 2], 'k1', 'k1')).toEqual([1, 2])
    expect(currentFor([1, 2], null, 'k1')).toEqual([1, 2])
    expect(currentFor([1, 2], 'k1', 'k2')).toEqual([])
    expect(currentFor(undefined, undefined, 'k1')).toEqual([])
  })

  it('adds faces once each, sorted, numbered by the kernel; another kernel’s are let go first', () => {
    expect(withDone({ done: [5, 3], doneKernel: 'k1' }, [3, 1], 'k1')).toEqual({
      done: [1, 3, 5],
      doneKernel: 'k1',
    })
    expect(withDone({ done: [5], doneKernel: 'k0' }, [1], 'k1')).toEqual({
      done: [1],
      doneKernel: 'k1',
    })
  })

  it('takes faces out, letting the kernel go with the last of them', () => {
    expect(withoutDone({ done: [3], doneKernel: 'k1' }, [3], 'k1')).toEqual({
      done: [],
      doneKernel: null,
    })
  })

  it('puts faces back as saved, every other as the plan has it, on one kernel', () => {
    const saved = { done: [3, 8], doneKernel: 'k1' }
    expect(doneAsSaved({ done: [5, 8], doneKernel: 'k1' }, saved, [3, 5], 'k1')).toEqual({
      done: [3, 8],
      doneKernel: 'k1',
    })
  })
})

describe('Toolpath’s plan as setups', () => {
  let count = 0
  const newId = () => `id-${(count += 1)}`
  const facing = (direction: typeof up, ...tags: Array<string>) => ({
    direction,
    features: tags.map((each) => ({ tag: each })),
  })
  const m2 = { machineProfileId: 'm2', toolCrib: [{ kind: 'explicit' as const, id: 'lib2' }] }
  /** A plan made from no setups, with the part's own machine and crib. */
  const NONE: PlanMadeFrom = { setups: [], own: M1 }
  const tilts = () => 90

  it('reads a 3+2 setup’s tilts from its features’ directions: its orientations list only its own', () => {
    count = 0
    const madeFrom: PlanMadeFrom = { setups: [tilting('x', up)], own: M1 }
    const stated = planFromResults(
      [
        {
          orientations: [facing(up, 'a', 'b', 'x')],
          rows: [
            { tag: 'a', direction: up },
            { tag: 'b', direction: side },
            { tag: 'x', direction: front },
          ],
          statedSetup: 0,
          // A pass's direction is its tool's: a cut from the side does not move a, nor b.
          actions: [
            { featureTags: ['a', 'x'], direction: side },
            { featureTags: ['B'], direction: up },
          ],
        },
      ],
      newId,
      DEFAULTS,
      madeFrom,
      tilts,
    )
    expect(stated).toMatchObject([
      { process: '3+2', direction: up, features: [tag('a'), tag('b', side), tag('x', front)] },
    ])
    // Rows of no direction, as a plan read before: the orientations, as listed.
    const before = planFromResults(
      [
        {
          orientations: [facing(up, 'a'), facing(side, 'b')],
          statedSetup: 0,
          actions: [{ featureTags: ['b'] }],
        },
      ],
      newId,
      DEFAULTS,
      madeFrom,
      tilts,
    )
    expect(before[0]!.features).toEqual([tag('a'), tag('b', side)])
  })

  it('holds a setup 3 axis where the only feature away from its direction is not machined', () => {
    count = 0
    const madeFrom: PlanMadeFrom = { setups: [tilting('x', up)], own: M1 }
    const stated = planFromResults(
      [
        {
          orientations: [facing(up, 'a', 'x')],
          rows: [
            { tag: 'a', direction: up },
            { tag: 'x', direction: side, mark: 'notMachined' },
          ],
          statedSetup: 0,
          actions: [{ featureTags: ['a'], direction: side }],
        },
      ],
      newId,
      DEFAULTS,
      madeFrom,
      tilts,
    )
    expect(stated).toMatchObject([{ process: '3axis', direction: up, features: [tag('a')] }])
  })

  it('states a setup per setup, with the settings of the stated setup it came from', () => {
    count = 0
    const madeFrom: PlanMadeFrom = {
      setups: [
        setup3('x', up, [], m2),
        setup3('y', down, [], { workholding: 'vacuumTable' }),
        setup3('z', side, [], { viseGrip: { min: 4, max: 12 } }),
      ],
      own: M1,
    }
    const stated = setupsFromPlan(
      [
        { orientations: [facing(up, 'a')], statedSetup: 0 },
        { orientations: [facing(down)], statedSetup: 1 },
        // Toolpath's own, after the last stated setup: with its settings, its vise grip too.
        { orientations: [facing(up)] },
      ],
      newId,
      DEFAULTS,
      madeFrom,
    )
    expect(stated).toEqual([
      setup3('id-1', up, [], { name: 'Setup 1', ...m2 }),
      setup3('id-2', down, [], { name: 'Setup 2', workholding: 'vacuumTable' }),
      setup3('id-3', up, [], { name: 'Setup 3', viseGrip: { min: 4, max: 12 } }),
    ])
    expect(setupGroupsOf(stated)).toHaveLength(3)
    expect(parseDraftPlan({ mayAddSetups: false, setups: stated })).toEqual({
      mayAddSetups: false,
      setups: stated,
    })
  })

  it('states no grip where the stated setup stated none, whatever grip the plan served', () => {
    count = 0
    // Toolpath serves the grip it held every vise setup at, the default's where none was stated.
    const served = { viseGrip: { min: 3, max: 10 } }
    const stated = setupsFromPlan(
      [{ orientations: [facing(up)], statedSetup: 0, ...served }],
      newId,
      DEFAULTS,
      { setups: [setup3('x', up)], own: M1 },
    )
    expect(stated[0]).not.toHaveProperty('viseGrip')
  })

  it('takes the part’s own machine and crib for a plan of no setups, held as Toolpath held it', () => {
    count = 0
    const stated = setupsFromPlan(
      [
        { orientations: [facing(up)], workholding: 'vacuumTable' },
        { orientations: [facing(down)] },
      ],
      newId,
      DEFAULTS,
      { setups: [], own: m2 },
    )
    expect(
      stated.map(({ machineProfileId, toolCrib, workholding }) => [
        machineProfileId,
        toolCrib,
        workholding,
      ]),
    ).toEqual([
      ['m2', m2.toolCrib, 'vacuumTable'],
      ['m2', m2.toolCrib, 'syntheticVise'],
    ])
  })

  it('reads two of the plan’s groups stated alike as one, passing over a direction they repeat', () => {
    count = 0
    // Toolpath planned nothing from the side, so the two setups held up come one after another.
    const madeFrom: PlanMadeFrom = {
      setups: [setup3('a', up), ...on(m2, setup3('b', side)), setup3('c', up), setup3('d', down)],
      own: M1,
    }
    const { setups: stated, joined } = statedFrom(
      [
        { orientations: [facing(up)], statedSetup: 0 },
        { orientations: [facing(up)], statedSetup: 2 },
        { orientations: [facing(down)], statedSetup: 3 },
      ],
      newId,
      false,
      DEFAULTS,
      madeFrom,
    )
    expect(stated.map((each) => each.direction)).toEqual([up, down])
    expect(setupGroupsOf(stated)).toHaveLength(1)
    expect(joined).toMatchObject({ kind: 'directionsJoined', setup: { name: 'Setup 1' } })
  })

  it('states a setup cutting one way 3+2 on a machine that runs no 3 axis', () => {
    count = 0
    const oneWay = [{ orientations: [facing(up)], statedSetup: 0 }]
    const from = (setup: DraftSetup): PlanMadeFrom => ({ setups: [setup], own: M1 })
    const processOn = (setup: DraftSetup, processes?: ReadonlyArray<MachineProcess>) =>
      setupsFromPlan(
        oneWay,
        newId,
        DEFAULTS,
        from(setup),
        tilts,
        processes && ((id) => (id === 'm2' ? processes : [])),
      )[0]!.process
    const [onM2] = on(m2, setup3('a', up))
    const inVise = { ...onM2!, workholding: 'syntheticVise' as const }
    expect(processOn(inVise, ['3+2'])).toBe('3+2')
    expect(processOn(inVise, ['3axis', '3+2'])).toBe('3axis')
    // Its processes not known, or no machine: 3 axis, as before.
    expect(processOn(inVise)).toBe('3axis')
    expect(processOn(inVise, [])).toBe('3axis')
    // 3+2 is refused on a vacuum table whatever the machine.
    expect(processOn({ ...inVise, workholding: 'vacuumTable' }, ['3+2'])).toBe('3axis')
  })

  it('states a setup turned to further directions 3+2 where its machine tilts, else 3 axis', () => {
    count = 0
    const planned = [{ orientations: [facing(up), facing(side), facing(front)] }]
    expect(setupsFromPlan(planned, newId, DEFAULTS, NONE, tilts)[0]).toMatchObject({
      process: '3+2',
      direction: up,
      features: [],
    })
    expect(setupsFromPlan(planned, newId, DEFAULTS, NONE)[0]!.process).toBe('3axis')
    const vacuum = [{ ...planned[0]!, workholding: 'vacuumTable' as const }]
    expect(setupsFromPlan(vacuum, newId, DEFAULTS, NONE, tilts)[0]!.process).toBe('3axis')
  })

  it('passes over a direction its group holds already, a setup with none, and anything past MAX_SETUPS', () => {
    count = 0
    const stated = setupsFromPlan(
      [
        { orientations: [facing(up)] },
        { orientations: [facing(up)] },
        { orientations: [] },
        { orientations: [facing(up)], workholding: 'vacuumTable' },
      ],
      newId,
      DEFAULTS,
      NONE,
    )
    expect(stated.map((each) => [each.direction, each.workholding])).toEqual([
      [up, 'syntheticVise'],
      [up, 'vacuumTable'],
    ])
    const many = Array.from({ length: 70 }, (_, i) => ({
      orientations: [facing({ x: 1, y: i, z: 0 })],
    }))
    expect(setupsFromPlan(many, newId, DEFAULTS, NONE)).toHaveLength(MAX_SETUPS)
  })

  it('states each feature from the orientation it was planned from, where the setup reaches it', () => {
    count = 0
    const stated = planFromResults(
      [
        {
          orientations: [facing(up, 'a', '1f'), facing(side, 'a', 'b'), facing(down, 'd')],
          rows: [{ tag: 'a' }, { tag: '2e' }, { tag: '1f', mark: 'notMachined' }],
        },
        { orientations: [facing(down, 'b', 'c')] },
      ],
      newId,
      DEFAULTS,
      NONE,
      tilts,
    )
    expect(stated.map((each) => each.features)).toEqual([
      // Down is opposite up: no tilt reaches it, so `d` stays open.
      [tag('a'), tag('2e'), tag('b', side)],
      [tag('c')],
    ])
  })

  it('leaves open what a setup with no tilt is planned from elsewhere', () => {
    count = 0
    const stated = planFromResults(
      [{ orientations: [facing(up, 'a1'), facing(side, 'b1')] }],
      newId,
      DEFAULTS,
      NONE,
    )
    expect(stated.map((each) => each.features)).toEqual([[tag('a1')]])
  })

  it('assigns nothing of a setup it passes over for the Engine’s limits', () => {
    count = 0
    const full = Array.from({ length: MAX_SETUPS }, (_, i) => ({
      orientations: [facing({ x: 1, y: i, z: 0 })],
    }))
    const stated = planFromResults(
      [...full, { orientations: [facing(down, 'late')] }, { orientations: [facing(up, 'late')] }],
      newId,
      DEFAULTS,
      NONE,
    )
    expect(stated).toHaveLength(MAX_SETUPS)
    expect(stated.flatMap((each) => each.features)).toEqual([])
  })

  it('states the same setups as setupsFromPlan, assignments apart', () => {
    const planned = [{ orientations: [facing(up, 'a'), facing(side, 'b')] }]
    count = 0
    const bare = setupsFromPlan(planned, newId, DEFAULTS, NONE, tilts)
    count = 0
    const full = planFromResults(planned, newId, DEFAULTS, NONE, tilts)
    expect(full.map((each) => ({ ...each, features: [] }))).toEqual(bare)
  })
})

describe('plannedSetups', () => {
  const setups = [
    tilting('top', up, [tag('a', side)]),
    setup3('vac', up, [], { workholding: 'vacuumTable' }),
    ...on({ machineProfileId: 'm2' }, setup3('bottom', down)),
  ]
  const ids = (matched: ReturnType<typeof plannedSetups>) => matched.map((each) => each?.id ?? null)

  it('takes the setup of the plan spec’s setup each came from, by its place', () => {
    const planned = [0, 1, 2].map((statedSetup) => ({ directions: [up], statedSetup }))
    expect(ids(plannedSetups(setups, planned))).toEqual(['top', 'vac', 'bottom'])
  })

  it('takes a setup again where the planner split its work, and none for Toolpath’s own', () => {
    expect(
      ids(
        plannedSetups(setups, [
          { directions: [up], statedSetup: 1 },
          { directions: [up], statedSetup: 1 },
          { directions: [front] },
          { directions: [front], statedSetup: null },
          { directions: [up], statedSetup: 9 },
        ]),
      ),
    ).toEqual(['vac', 'vac', null, null, null])
  })
})

describe('holdsFor', () => {
  const setups = [
    tilting('top', up, ['a', tag('b', side)]),
    setup3('vac', up, [], { workholding: 'vacuumTable' }),
    setup3('top3', up),
    ...on({ machineProfileId: 'm2' }, setup3('bottom', down)),
  ]

  it('groups Toolpath’s setups by the setup they were planned from, its own each a hold', () => {
    expect(
      holdsFor(setups, [
        { idx: 0, statedSetup: 0 },
        { idx: 1, statedSetup: 0 },
        { idx: 2, statedSetup: 1 },
        { idx: 3, statedSetup: 2 },
        { idx: 4, statedSetup: 2 },
        { idx: 5, statedSetup: 3 },
        { idx: 6 },
      ]),
    ).toEqual([
      { key: 'top', name: 'top', setupIdxs: [0, 1] },
      { key: 'vac', name: 'vac', setupIdxs: [2] },
      { key: 'top3', name: 'top3', setupIdxs: [3, 4] },
      { key: 'bottom', name: 'bottom', setupIdxs: [5] },
      { key: 'setup:6', name: 'Setup 7', setupIdxs: [6] },
    ])
  })

  it('holds each setup Toolpath added on its own, where any setup names its stated setup', () => {
    expect(
      holdsFor(setups, [
        { idx: 0, statedSetup: 0, direction: up },
        { idx: 1, direction: side },
      ]).map((hold) => hold.key),
    ).toEqual(['top', 'setup:1'])
  })
})

describe('plannedSetups and holdsFor of a plan made before `statedSetup`', () => {
  const vise = 'syntheticVise' as const
  // A: up in a vise, down on a vacuum table, up in a vise again. B: the last held to the side.
  const a = [
    setup3('v1', up),
    setup3('vac', down, [], { workholding: 'vacuumTable' }),
    setup3('v2', up),
  ]
  const b = [
    setup3('v1', up),
    setup3('vac', down, [], { workholding: 'vacuumTable' }),
    setup3('v2', side),
  ]
  const ids = (matched: ReturnType<typeof plannedSetups>) => matched.map((each) => each?.id ?? null)
  const planned = (...directions: Array<typeof up>) =>
    directions.map((direction) => ({ directions: [direction], workholding: vise }))

  it('matches by direction: a repeated direction is a later group’s, a group that planned nothing passed over', () => {
    expect(ids(plannedSetups(a, planned(up, up)))).toEqual(['v1', 'v2'])
    expect(ids(plannedSetups(b, planned(up, side)))).toEqual(['v1', 'v2'])
  })

  it('takes a setup again where the planner split its work, and none no way faces', () => {
    const split = [up, up, side].map((direction) => ({ directions: [direction] }))
    expect(ids(plannedSetups([setup3('v1', up)], split))).toEqual(['v1', 'v1', null])
  })

  it('holds a 3+2 setup’s frames, each sent as a setup then, as one hold', () => {
    const top = [tilting('top', up, ['a', tag('b', side)])]
    expect(
      holdsFor(top, [
        { idx: 0, direction: up },
        { idx: 1, direction: side },
        { idx: 2, direction: down },
      ]),
    ).toEqual([
      { key: 'top', name: 'top', setupIdxs: [0, 1] },
      { key: 'setup:2', name: 'Setup 3', setupIdxs: [2] },
    ])
  })
})
