import { describe, expect, it } from 'vitest'
import type { EnginePlan } from '../../src/results/plan'
import {
  draftView,
  featureSections,
  featureTypeLabel,
  listsTag,
  planCounts,
  refusalClauses,
  refusedSpecOf,
  rowsOf,
  sharedFaces,
  shownFaces,
} from '../../src/details/view'
import {
  planView,
  type PlanFeatureRow,
  type PlanPart,
  type PlanSetupView,
} from '../../src/results/plan-view'
import { frameIdOf, move } from '../../src/draft/constraints'
import { on, setup3, tag, tilting } from '../draft/build'
import { trimmedFeature } from '../trimmed-feature'
import { describeClause } from '../../src/check/checks'

const up = { x: 0, y: 0, z: 1 }
const down = { x: 0, y: 0, z: -1 }
const side = { x: 1, y: 0, z: 0 }

const part: PlanPart = {
  directionIndex: (direction) =>
    [up, down, side].findIndex((d) => d.z === direction.z && d.x === direction.x),
  featureLabel: (tag) => `Pocket ${tag}`,
}

const plan = (overrides: Partial<EnginePlan> = {}): EnginePlan => ({
  planId: 'plan-1',
  jobId: null,
  level: 'toolpathed',
  kernelVersion: '0.17.0',
  issues: [],
  setups: [
    {
      idx: 0,
      direction: up,
      unmachined: ['c'],
      actions: [
        { idx: 0, toolName: 'Face', featureTags: ['a'] },
        { idx: 1, toolName: 'Flat', featureTags: ['b', 'a'] },
      ],
    },
    { idx: 1, direction: side, unmachined: [], actions: [] },
  ],
  setupPlan: null,
  trimmedFeatures: [],
  ...overrides,
})

describe('planView', () => {
  it('reads each setup’s features off its passes when the Engine states no plan', () => {
    const [top, second] = planView(plan(), part)
    expect(top).toMatchObject({
      name: 'Setup 1',
      process: '3axis',
      operations: 2,
      orientations: [
        {
          direction: up,
          directionIndex: 0,
          features: [
            { tag: 'a', label: 'Pocket a' },
            { tag: 'b', label: 'Pocket b' },
          ],
        },
      ],
      notMachined: [{ tag: 'c', label: 'Pocket c' }],
    })
    expect(second!.orientations).toEqual([
      expect.objectContaining({ direction: side, directionIndex: 2, features: [] }),
    ])
  })

  it('says which of what a setup leaves a pass still cuts: roughed, not finished (MP-22)', () => {
    const [top] = planView(
      plan({
        setups: [
          {
            idx: 0,
            direction: up,
            unmachined: ['c', 'b'],
            actions: [{ idx: 0, toolName: 'Flat', featureTags: ['a', 'b'] }],
          },
        ],
      }),
      part,
    )
    expect(top!.notMachined.map((row) => row.tag)).toEqual(['c', 'b'])
    expect(top!.notFinished).toEqual(['b'])
  })

  it('takes every direction of a 3+2 setup from the plan’s own statement', () => {
    const setups = planView(
      plan({
        setupPlan: {
          setups: [
            {
              orientations: [
                { direction: up, features: ['a'] },
                { direction: down, features: ['d'] },
              ],
            },
            { orientations: [{ direction: side, features: [] }] },
          ],
        },
      }),
      part,
    )
    expect(setups[0]!.process).toBe('3+2')
    expect(
      setups[0]!.orientations.map((o) => [o.directionIndex, o.features.map((f) => f.tag)]),
    ).toEqual([
      [0, ['a']],
      [1, ['d']],
    ])
    expect(planCounts(setups)).toEqual({ setups: 2, orientations: 3 })
  })
})

describe('shownFaces', () => {
  const directions = [up, down, side]
  const face = (region: number, ...owners: Array<string>) => ({ region, area: 1, owners })
  const view = (id: string, directionIndex: number, features: Array<PlanFeatureRow>) => ({
    ...planView(plan(), part)[0]!,
    id,
    setupId: id,
    orientations: [
      { id: `${id}-0`, direction: directions[directionIndex]!, directionIndex, features },
    ],
  })
  // Top holds the assignment p; Side the assignment q.
  const setups = [
    view('top', 0, [{ tag: 'p', label: 'P' }]),
    view('side', 2, [{ tag: 'q', label: 'Q' }]),
  ]
  const faces = {
    assigned: [face(1, 'p', 'a'), face(3, 'q')],
    atShape: [],
    done: [face(4, 'a')],
    open: [face(2, 'a'), face(5, 'c')],
    machined: [],
    notMachined: [face(6)],
  }

  // The setup of each direction in `setups`, where a test names none.
  const setupOfIndex = ['top', undefined, 'side']
  const inDirection = (
    region: number,
    directionIndex: number,
    setupId = setupOfIndex[directionIndex],
  ) => ({
    region,
    kind: 'direction',
    direction: directions[directionIndex],
    directionIndex,
    setupId,
  })
  const otherDirection = (region: number) => ({ region, kind: 'otherDirection' })
  const sharedWith = (
    region: number,
    directionIndex: number,
    setupId = setupOfIndex[directionIndex],
  ) => ({
    region,
    direction: directions[directionIndex],
    directionIndex,
    setupId,
  })
  const done = { region: 4, kind: 'done' }
  const notMachined = { region: 6, kind: 'notMachined' }

  it('shows each face by its constraint: an assignment in its group’s direction, done, open not listed', () => {
    const whole = [inDirection(1, 0), inDirection(3, 2), done, notMachined]
    expect(shownFaces({ faces, setups, openId: null })).toEqual(whole)
    // An id no group has is no group open either.
    expect(shownFaces({ faces, setups, openId: 'gone' })).toEqual(whole)
  })

  it('shows a face at shape in its stock body as at shape, before the done, where the app shows something else', () => {
    const atShape = { ...faces, atShape: [face(7, 'a')] }
    expect(shownFaces({ faces: atShape, setups, openId: null, uncovered: false })).toEqual([
      inDirection(1, 0),
      inDirection(3, 2),
      { region: 7, kind: 'atShape' },
      done,
    ])
  })

  it('leaves out what no group covers where the app shows something else there', () => {
    expect(shownFaces({ faces, setups, openId: null, uncovered: false })).toEqual([
      inDirection(1, 0),
      inDirection(3, 2),
      done,
    ])
  })

  it('shows only the open group’s direction with one open, which wins where they share a face', () => {
    // Face 3 is Side's alone: with Top open it is another direction's, shared with Side.
    expect(shownFaces({ faces, setups, openId: 'top' })).toEqual([
      inDirection(1, 0),
      otherDirection(3),
      done,
      notMachined,
    ])
    const shared = { ...faces, assigned: [face(1, 'p', 'q')] }
    expect(shownFaces({ faces: shared, setups, openId: 'side' })).toEqual([
      inDirection(1, 2),
      done,
      notMachined,
    ])
  })

  describe('sharedFaces', () => {
    it.each(['assigned', 'machined'] as const)(
      'lists the other directions of shared %s faces at the part level, the first shown',
      (kind) => {
        const shared = {
          ...faces,
          assigned: [],
          machined: [],
          [kind]: [face(1, 'p', 'q'), face(3, 'q', 'p'), face(7, 'p'), face(8, 'unlisted')],
        }
        const input = { faces: shared, setups, openId: null }
        expect(shownFaces(input)).toEqual([
          inDirection(1, 0),
          inDirection(3, 2),
          inDirection(7, 0),
          done,
          notMachined,
        ])
        const others = [sharedWith(1, 2), sharedWith(3, 0)]
        expect(sharedFaces(input)).toEqual(others)
        expect(sharedFaces({ ...input, openId: 'gone' })).toEqual(others)
        expect(sharedFaces({ ...input, everyFrame: false })).toEqual([])
      },
    )

    it('lists each other setup’s direction once at the part level, leaving out the first and done faces', () => {
      const repeated = [
        ...setups,
        view('top2', 0, [{ tag: 'r', label: 'R' }]),
        view('side2', 2, [{ tag: 's', label: 'S' }]),
        view('bottom', 1, [{ tag: 't', label: 'T' }]),
      ]
      const shared = {
        ...faces,
        assigned: [face(1, 'p', 'r', 'q', 's', 't')],
        done: [face(4, 'p', 'q')],
      }
      expect(sharedFaces({ faces: shared, setups: repeated, openId: null })).toEqual([
        sharedWith(1, 0, 'top2'),
        sharedWith(1, 2),
        sharedWith(1, 2, 'side2'),
        sharedWith(1, 1, 'bottom'),
      ])
    })

    it('lists what the other frames take in their direction, with one open', () => {
      expect(sharedFaces({ faces, setups, openId: 'top' })).toEqual([sharedWith(3, 2)])
    })

    it('lists the other direction of a face the open group shares, shown in its own', () => {
      const shared = { ...faces, assigned: [face(1, 'p', 'q')] }
      expect(sharedFaces({ faces: shared, setups, openId: 'side' })).toEqual([sharedWith(1, 0)])
      expect(shownFaces({ faces: shared, setups, openId: 'side' })).toContainEqual(
        inDirection(1, 2),
      )
    })

    it('reads every frame of the open setup as selected, and a frame open alone as the one', () => {
      const frame = { parentId: 'top', setupId: 'top' }
      const tilt = { ...view('tilt', 2, [{ tag: 'q', label: 'Q' }]), ...frame }
      const own = { ...view('own', 0, [{ tag: 'p', label: 'P' }]), ...frame }
      const indexed = [{ ...view('top', 0, []), orientations: [], frames: [own, tilt] }]
      const two = { ...faces, assigned: [face(1, 'p'), face(3, 'q')] }
      const setupOpen = shownFaces({ faces: two, setups: indexed, openId: 'top' })
      expect(setupOpen).toContainEqual(inDirection(1, 0))
      expect(setupOpen).toContainEqual(inDirection(3, 2, 'top'))
      expect(sharedFaces({ faces: two, setups: indexed, openId: 'top' })).toEqual([])
      const frameOpen = shownFaces({ faces: two, setups: indexed, openId: 'tilt' })
      expect(frameOpen).toContainEqual(inDirection(3, 2, 'top'))
      expect(frameOpen).toContainEqual(otherDirection(1))
      expect(sharedFaces({ faces: two, setups: indexed, openId: 'tilt' })).toEqual([
        sharedWith(1, 0),
      ])
    })

    it('reads a 3+2 setup’s other ways as other directions, its first the one selected', () => {
      const turned = {
        ...view('setup', 0, []),
        orientations: [
          { id: 's-0', direction: up, directionIndex: 0, features: [{ tag: 'p', label: 'P' }] },
          { id: 's-1', direction: side, directionIndex: 2, features: [{ tag: 'q', label: 'Q' }] },
        ],
      }
      const both = { ...faces, assigned: [], machined: [face(1, 'p'), face(3, 'q')] }
      const shown = shownFaces({ faces: both, setups: [turned], openId: 'setup' })
      expect(shown).toContainEqual(inDirection(1, 0, 'setup'))
      expect(shown).toContainEqual(otherDirection(3))
      expect(sharedFaces({ faces: both, setups: [turned], openId: 'setup' })).toEqual([
        sharedWith(3, 2, 'setup'),
      ])
    })

    it('lists nothing for unshared faces at the part level, nor with direction colours off', () => {
      expect(sharedFaces({ faces, setups, openId: null })).toEqual([])
      expect(sharedFaces({ faces, setups, openId: 'gone' })).toEqual([])
      expect(sharedFaces({ faces, setups, openId: 'top', everyFrame: false })).toEqual([])
    })

    it('lists a setup’s direction once per face, and never what is done', () => {
      const twice = [...setups, view('side2', 2, [{ tag: 'r', label: 'R' }])]
      const both = { ...faces, assigned: [face(3, 'q', 'r', 'q')], done: [face(4, 'q')] }
      expect(sharedFaces({ faces: both, setups: twice, openId: 'top' })).toEqual([
        sharedWith(3, 2),
        sharedWith(3, 2, 'side2'),
      ])
    })
  })

  it('shows a done face as done though an assignment includes it: done outranks assigned', () => {
    // classifyFaces has put face 1, the assignment p's, under done: the assignment's direction
    // does not reach it.
    const overlap = { ...faces, assigned: [], done: [face(1, 'p', 'a')] }
    const shown = shownFaces({ faces: overlap, setups, openId: null })
    expect(shown.filter((each) => each.region === 1)).toEqual([{ region: 1, kind: 'done' }])
  })

  it('shows only the open group with direction colours off, and no group at the part level', () => {
    expect(shownFaces({ faces, setups, openId: null, everyFrame: false })).toEqual([
      done,
      notMachined,
    ])
    expect(shownFaces({ faces, setups, openId: 'top', everyFrame: false })).toEqual([
      inDirection(1, 0),
      done,
      notMachined,
    ])
  })
})

describe('featureTypeLabel', () => {
  it('says a feature type the way a person does', () => {
    expect(featureTypeLabel('open_pocket')).toBe('Open pocket')
  })
})

describe('draftView', () => {
  it('labels an assigned trimmed tag from the latest plan, and as the part does with no plan', () => {
    const draft = { setups: [setup3('s-up', up, ["Y'", 'x'], { name: 'Top' })] }
    const trimmedFeatures = [
      trimmedFeature({ featureTag: "y'", regionIdxs: [2], fromFeatureTag: 'y' }),
      // Not assigned: never a row of the constraints.
      trimmedFeature({ featureTag: "w'", regionIdxs: [3], fromFeatureTag: 'w' }),
    ]
    const rows = (plan: Parameters<typeof draftView>[2]) =>
      draftView(draft, part, plan).flatMap(rowsOf)
    expect(rows({ trimmedFeatures })).toEqual([
      { tag: "Y'", label: 'Pocket y (custom)', type: 'pocket', trimmed: true },
      { tag: 'x', label: 'Pocket x', type: undefined },
    ])
    expect(rows(null)[0]).toEqual({ tag: "Y'", label: "Pocket Y'", type: undefined })
  })

  it('lays the draft out in its order, a 3 axis setup listing its assignments in the order assigned', () => {
    const setups = draftView(
      {
        setups: [
          setup3('s-side', side, ['z'], { name: 'Side first' }),
          setup3('s-up', up, ['y', 'x'], { name: 'Top' }),
        ],
      },
      part,
    )
    expect(setups.map((s) => [s.id, s.name, s.isFrame, s.frames])).toEqual([
      ['s-side', 'Side first', false, []],
      ['s-up', 'Top', false, []],
    ])
    expect(setups[0]).toMatchObject({
      parentId: null,
      setupId: 's-side',
      depth: 0,
      orientations: [
        { direction: side, directionIndex: 2, features: [{ tag: 'z', label: 'Pocket z' }] },
      ],
    })
    expect(setups[1]!.orientations[0]!.features.map((f) => f.tag)).toEqual(['y', 'x'])
  })

  it('shows a 3+2 setup’s frames, each its own direction, and none of a setup stating nothing', () => {
    const setups = draftView(
      {
        setups: [
          tilting('s-up', up, [tag('z', side), 'a'], { name: 'Top' }),
          tilting('s-down', down, [], { name: 'Bottom' }),
        ],
      },
      part,
    )
    const [top, bottom] = setups
    expect(top!.process).toBe('3+2')
    expect(top!.orientations).toEqual([])
    expect(top!.frames.map((f) => [f.id, f.name, f.depth, f.isFrame, f.parentId])).toEqual([
      [frameIdOf('s-up', up), 'Frame 1', 1, true, 's-up'],
      [frameIdOf('s-up', side), 'Frame 2', 1, true, 's-up'],
    ])
    expect(top!.frames[1]!.orientations[0]).toMatchObject({
      direction: side,
      features: [{ tag: 'z' }],
    })
    expect(bottom).toMatchObject({ orientations: [], frames: [] })
    expect(planCounts(setups)).toEqual({ setups: 2, orientations: 2 })
  })

  it('follows the setups as they are moved', () => {
    const setups = [
      setup3('s-up', up, ['a'], { name: 'Top' }),
      setup3('s-down', down, ['c'], { name: 'Bottom' }),
    ]
    const moved = move(setups, 's-down', 0)
    if (!Array.isArray(moved)) {
      throw new Error(moved.refused.kind)
    }
    expect(
      draftView({ setups: moved }, part).map((view) => [view.name, rowsOf(view).map((f) => f.tag)]),
    ).toEqual([
      ['Bottom', ['c']],
      ['Top', ['a']],
    ])
  })
})

describe('rowsOf and listsTag', () => {
  const group: PlanSetupView = {
    id: 'f',
    name: 'Group 1',
    process: '3axis',
    orientations: [
      {
        id: 'f-0',
        direction: up,
        directionIndex: 0,
        features: [{ tag: 'Hole1', label: 'Hole 1' }],
      },
    ],
    depth: 0,
    setupId: 'f',
    parentId: null,
    isFrame: false,
    frames: [],
  }

  it('lists the group’s rows, and finds a tag among them spelled in any case', () => {
    expect(rowsOf(group).map((row) => row.tag)).toEqual(['Hole1'])
    expect(listsTag(group, 'hole1')).toBe(true)
    expect(listsTag(group, 'other')).toBe(false)
  })
})

describe('refusalClauses', () => {
  it('lists each statement Toolpath refused', () => {
    expect(
      refusalClauses(
        'refused_user_plan: 2 statements of the user plan refused: setup 1, orientation 0: profile FeatureTag(6c74) is planned in the first setup only; setup 2: the direction was already listed; and 3 more',
      ),
    ).toEqual([
      {
        kind: 'clause',
        text: 'setup 1, orientation 0: profile FeatureTag(6c74) is planned in the first setup only',
      },
      { kind: 'clause', text: 'setup 2: the direction was already listed' },
      { kind: 'clause', text: 'and 3 more' },
    ])
  })

  it('lists each statement of a plan spec Toolpath refused, with the setup and feature it names', () => {
    const regions = Array.from({ length: 20 }, (_, i) => 100 + i).join(', ')
    expect(
      refusalClauses(
        'refused_plan_spec: 7 statements of the plan spec refused: ' +
          'setup 0: feature 1 holds region 3, which the plan skips; ' +
          'setup 1: holds regions 7, 8 exclusively, which no feature of its direction holds; ' +
          'setup 0: feature 0 holds region 8, which setup 1 holds exclusively; ' +
          'setup 12: feature 30 reads as no feature; ' +
          `the plan spec: names regions ${regions} and 2 more, which this part does not have; ` +
          'additional direction 0: the part was not analyzed from direction [0, 1, 0], nor from any direction like it; ' +
          'and 1 more',
      ),
    ).toEqual([
      {
        kind: 'clause',
        text: 'setup 0: feature 1 holds region 3, which the plan skips',
        setup: 0,
        feature: 1,
      },
      {
        kind: 'clause',
        text: 'setup 1: holds regions 7, 8 exclusively, which no feature of its direction holds',
        setup: 1,
      },
      {
        kind: 'clause',
        text: 'setup 0: feature 0 holds region 8, which setup 1 holds exclusively',
        setup: 0,
        feature: 0,
      },
      { kind: 'clause', text: 'setup 12: feature 30 reads as no feature', setup: 12, feature: 30 },
      {
        kind: 'clause',
        text: `the plan spec: names regions ${regions} and 2 more, which this part does not have`,
      },
      {
        kind: 'clause',
        text: 'additional direction 0: the part was not analyzed from direction [0, 1, 0], nor from any direction like it',
      },
      { kind: 'clause', text: 'and 1 more' },
    ])
  })

  it('gives faces marked done on another analysis as kinds, with no words of its own', () => {
    expect(refusalClauses('stale_regions: 4, 6 were marked on kernel 0.9')).toEqual([
      { kind: 'staleRegions' },
    ])
    expect(refusalClauses('unknown_regions: 4012')).toEqual([{ kind: 'unknownRegions' }])
  })

  it('is not about any other failure', () => {
    expect(refusalClauses('geometry: the part could not be read')).toBeNull()
    expect(refusalClauses(null)).toBeNull()
  })
})

describe('featureSections', () => {
  const hole = (tag: string, diameter?: number) => ({
    tag,
    label: `Hole ${tag}`,
    type: 'blind_hole',
    ...(diameter ? { bore: { diameter, label: `⌀${diameter} mm` } } : {}),
  })

  it('sections rows by type in the order first assigned, keeping each row’s assigned order', () => {
    const sections = featureSections([
      { tag: 'p1', label: 'Pocket 1', type: 'pocket' },
      { tag: 'w1', label: 'Wall 1', type: 'wall' },
      { tag: 'p2', label: 'Pocket 2', type: 'pocket' },
      { tag: 'x', label: 'Feature' },
    ])
    expect(sections.map((section) => [section.label, section.tags])).toEqual([
      ['Pockets', ['p1', 'p2']],
      ['Walls', ['w1']],
      ['Other', ['x']],
    ])
    expect(sections.every((section) => section.sections.length === 0)).toBe(true)
  })

  it('sections a hole type’s rows again by bore, smallest first, unread bores after', () => {
    const [holes] = featureSections([hole('a', 8), hole('b', 3), hole('c'), hole('d', 8.00001)])
    expect(holes!.label).toBe('Blind holes')
    expect(holes!.sections.map((section) => [section.level, section.label, section.tags])).toEqual([
      ['bore', '⌀3 mm', ['b']],
      ['bore', '⌀8 mm', ['a', 'd']],
    ])
    expect(holes!.rows.map((row) => row.tag)).toEqual(['c'])
    expect(holes!.tags).toEqual(['b', 'a', 'd', 'c'])
  })

  describe('with each hole’s shape read', () => {
    const shaped = (tag: string, depth: number, thread: boolean) => ({
      ...hole(tag),
      bore: {
        diameter: 5,
        label: `Hole ${depth}`,
        hole: {
          kind: 'blind' as const,
          diameter: 5,
          depth,
          thread: thread ? { basicDiameter: 6, threadPitch: 1, leftHand: false } : null,
          direction: up,
        },
      },
    })

    it('sections holes of one bore apart where their shapes differ, shallowest first', () => {
      const [holes] = featureSections([
        shaped('a', 12, false),
        shaped('b', 8, false),
        shaped('c', 12, false),
        shaped('d', 12, true),
      ])
      expect(holes!.sections.map((section) => [section.label, section.tags])).toEqual([
        ['Hole 8', ['b']],
        ['Hole 12', ['a', 'c']],
        ['Hole 12', ['d']],
      ])
    })

    it('gives every section of one type its own key', () => {
      const [holes] = featureSections([shaped('a', 12, false), shaped('d', 12, true)])
      const keys = holes!.sections.map((section) => section.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('keeps a hole with its shape read apart from one of the same bore without, that first', () => {
      const [holes] = featureSections([shaped('a', 12, false), hole('b', 5)])
      expect(holes!.sections.map((section) => section.tags)).toEqual([['b'], ['a']])
    })

    it('sections a hole whose shape is not read whole by its bore alone', () => {
      const unread = shaped('x', Number.NaN, false)
      const [holes] = featureSections([unread, hole('y', 5)])
      expect(holes!.sections.map((section) => section.tags)).toEqual([['x', 'y']])
    })
  })
})

describe('a refused plan spec of several groups', () => {
  // Two groups: the first from above, then one on another machine held in thin air, from below.
  const draft = {
    mayAddSetups: false,
    setups: [
      setup3('s1', up, ['a', 'b'], { name: 'S1' }),
      ...on(
        { machineProfileId: 'm2' },
        setup3('s2', down, ['c'], { name: 'S2', workholding: 'thinAir' }),
      ),
    ],
    done: [],
  }
  const spec = {
    preparationId: 'a1',
    features: [
      { featureTag: 'a', regionIdxs: [1], featureType: 'face', machiningDirection: up },
      { featureTag: 'b', regionIdxs: [2], featureType: 'wall', machiningDirection: up },
      { featureTag: 'c', regionIdxs: [3], featureType: 'pocket', machiningDirection: down },
    ],
  }
  /** The folder and the feature a clause marks, read against the spec as sent. */
  const marked = (error: string) => {
    const [clause] = refusalClauses(error)!
    if (clause?.kind !== 'clause' || clause.setup === undefined) {
      throw new Error('Expected a clause naming a setup')
    }
    const sent = refusedSpecOf(draft, spec)
    return {
      folder: sent.setups[clause.setup]?.id ?? null,
      feature:
        clause.feature === undefined
          ? null
          : (sent.sources[clause.setup]?.[clause.feature] ?? null),
    }
  }

  it('reads a clause’s setup as the draft’s setup of that place, whatever its group', () => {
    expect(
      marked(
        'refused_plan_spec: 1 statements of the plan spec refused: setup 1: feature 0 reads as no feature',
      ),
    ).toEqual({ folder: 's2', feature: { setupId: 's2', feature: { tag: 'c' } } })
    expect(
      marked(
        'refused_plan_spec: 1 statements of the plan spec refused: setup 0: feature 1 reads as no feature',
      ),
    ).toEqual({ folder: 's1', feature: { setupId: 's1', feature: { tag: 'b' } } })
    expect(
      describeClause('setup 1: feature 0 reads as no feature', draft, () => null, []).text,
    ).toBe('S2: feature 0 reads as no feature')
  })

  it('marks nothing for a setup the draft has not', () => {
    expect(
      marked('refused_plan_spec: 1 statements of the plan spec refused: setup 5: feature 0 x'),
    ).toEqual({ folder: null, feature: null })
  })
})
