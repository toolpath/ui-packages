import { describe, expect, it } from 'vitest'
import type { EnginePlan } from '../../src/results/plan'
import { frameIdOf, framesOf, planFromResults, type DraftSetup } from '../../src/draft/constraints'
import { classifyFaces, planFeaturesOf } from '../../src/faces/coverage'
import { rowsOf } from '../../src/details/view'
import { planView, type PlanPart } from '../../src/results/plan-view'
import { resultsView, setupOf, type ResultsTreeView } from '../../src/results/view'
import { trimmedFeature } from '../trimmed-feature'
import { DEFAULTS, setup3, tag, tilting } from '../draft/build'

const up = { x: 0, y: 0, z: 1 }
const side = { x: 1, y: 0, z: 0 }
const down = { x: 0, y: 0, z: -1 }
const back = { x: 0, y: 1, z: 0 }

const part: PlanPart = {
  directionIndex: (direction) => [up, side, down].findIndex((d) => d === direction),
  featureLabel: (tag) => `Feature ${tag}`,
  featureType: () => 'pocket',
}

const plan = (overrides: Partial<EnginePlan> = {}): EnginePlan => ({
  planId: 'plan-1',
  jobId: null,
  level: 'toolpathed',
  kernelVersion: 'k1',
  issues: [],
  setups: [
    {
      idx: 0,
      direction: up,
      unmachined: ['c', 'd'],
      actions: [
        { idx: 0, toolName: 'Face mill', featureTags: ['a'] },
        { idx: 1, toolName: 'End mill', featureTags: ['b', 'a', 'c'] },
      ],
    },
    {
      idx: 1,
      direction: side,
      unmachined: [],
      actions: [{ idx: 0, toolName: 'Drill', featureTags: ['e'] }],
    },
  ],
  setupPlan: null,
  trimmedFeatures: [],
  ...overrides,
})

/** A plan with each setup planned from the stated setup at these places; none, Toolpath's own. */
const statedAs = (from: EnginePlan, ...places: Array<number | undefined>): EnginePlan => ({
  ...from,
  setups: from.setups.map((setup, at) =>
    places[at] === undefined ? setup : { ...setup, statedSetup: places[at] },
  ),
})

/** Constraints holding these setups. */
const holding = (...setups: Array<DraftSetup>) => ({ setups })

describe('resultsView', () => {
  it('is empty with no plan', () => {
    expect(resultsView({ plan: null, constraints: null, part })).toEqual({
      setups: [],
      tree: [],
      leftOut: [],
      faceSetups: [],
    })
  })

  it('names a setup by the setup it was planned from, else Setup N, and lists left-out setups', () => {
    const constraints = holding(
      setup3('f1', up, [], { name: 'Top' }),
      setup3('f2', down, [], { name: 'Under' }),
    )
    const { setups, leftOut } = resultsView({ plan: statedAs(plan(), 0), constraints, part })
    expect(setups.map((each) => [each.idx, each.name, each.fromSetup])).toEqual([
      [0, 'Top', 'f1'],
      [1, 'Setup 2', null],
    ])
    expect(leftOut).toEqual([{ id: 'f2', name: 'Under' }])
  })

  it('marks a setup no stated setup is the origin of as added, only where setups are stated', () => {
    const constraints = holding(setup3('f1', up, [], { name: 'Top' }))
    const added = (tree: ReturnType<typeof resultsView>['tree']) =>
      tree.map((each) => [each.name, each.added ?? false])
    expect(added(resultsView({ plan: statedAs(plan(), 0), constraints, part }).tree)).toEqual([
      ['Top', false],
      ['Setup 2', true],
    ])
    // A second setup from a stated setup is that setup's work split: listed in it.
    const split = statedAs(
      plan({ setups: [plan().setups[0]!, { ...plan().setups[1]!, direction: up }] }),
      0,
      0,
    )
    const splitView = resultsView({ plan: split, constraints, part })
    expect(added(splitView.tree)).toEqual([['Top', false]])
    expect(shape(splitView.tree)).toEqual([['Top', 0, ['a', 'b', 'c', 'd', 'e'], []]])
    // With nothing stated, every setup is Toolpath's: none is marked.
    expect(added(resultsView({ plan: plan(), constraints: null, part }).tree)).toEqual([
      ['Setup 1', false],
      ['Setup 2', false],
    ])
  })

  it('lists each setup’s rows with their tools, marks, and what no pass cuts after them', () => {
    const [top] = resultsView({ plan: plan(), constraints: null, part }).setups
    expect(top!.rows.map((row) => [row.tag, row.tool, row.mark])).toEqual([
      ['a', 'Face mill, End mill', false],
      ['b', 'End mill', false],
      // Roughed by a pass but on the unmachined list: not finished.
      ['c', 'End mill', 'notFinished'],
      // Meant to be machined here and cut by nothing: listed after the rows, unmachined.
      ['d', null, 'notMachined'],
    ])
    expect(top!.rows[3]).toMatchObject({ label: 'Feature d', type: 'pocket' })
    expect(top!.orientations[0]!.directionIndex).toBe(0)
  })

  it('names nothing and leaves nothing out with no applied constraints to read the plan against', () => {
    const { setups, leftOut } = resultsView({
      plan: plan(),
      constraints: null,
      part,
    })
    expect(setups.map((each) => [each.name, each.fromSetup])).toEqual([
      ['Setup 1', null],
      ['Setup 2', null],
    ])
    expect(leftOut).toEqual([])
    expect(shape(resultsView({ plan: plan(), constraints: null, part }).tree)).toEqual([
      ['Setup 1', 0, ['a', 'b', 'c', 'd'], []],
      ['Setup 2', 1, ['e'], []],
    ])
  })

  it('names a 3+2 setup of the plan by its stated setup, whatever directions it turns to', () => {
    const stated = plan({
      setups: [plan().setups[0]!],
      setupPlan: {
        setups: [
          {
            orientations: [
              { direction: up, features: ['a'] },
              { direction: side, features: ['b'] },
            ],
          },
        ],
      },
    })
    const constraints = holding(tilting('top', up, ['a', tag('b', side)], { name: 'Top' }))
    const { setups, leftOut } = resultsView({ plan: statedAs(stated, 0), constraints, part })
    expect(setups.map((each) => [each.name, each.fromSetup])).toEqual([['Top', 'top']])
    expect(leftOut).toEqual([])
  })

  it('lists a tag two orientations share once, under the first', () => {
    const stated = plan({
      setups: [plan().setups[0]!],
      setupPlan: {
        setups: [
          {
            orientations: [
              { direction: up, features: ['a', 'b'] },
              { direction: side, features: ['B', 'c'] },
            ],
          },
        ],
      },
    })
    const [only] = resultsView({ plan: stated, constraints: null, part }).setups
    expect(only!.rows.map((row) => row.tag)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('takes every direction of a 3+2 setup from the plan’s statement', () => {
    const stated = plan({
      setups: [plan().setups[0]!],
      setupPlan: {
        setups: [
          {
            orientations: [
              { direction: up, features: ['a'] },
              { direction: side, features: ['b'] },
            ],
          },
        ],
      },
    })
    const [only] = resultsView({ plan: stated, constraints: null, part }).setups
    expect(only!.orientations.map((o) => o.direction)).toEqual([up, side])
    expect(only!.process).toBe('3+2')
  })
})

/** A tree as its names, setups, rows and frames inside. */
type Shape = [string, number | null, Array<string>, Array<Shape>]
const shape = (views: ReadonlyArray<ResultsTreeView>): Array<Shape> =>
  views.map((view) => [view.name, view.idx, view.rows.map((row) => row.tag), shape(view.frames)])

/** A plan of one setup per direction, each cutting its tags with one tool. */
const cutting = (...setups: Array<[typeof up, Array<string>]>): EnginePlan =>
  plan({
    setups: setups.map(([direction, tags], idx) => ({
      idx,
      direction,
      unmachined: [],
      actions: [{ idx: 0, toolName: 'End mill', featureTags: tags }],
    })),
  })

/** The part's features as analyzed: each tag with the direction it is read from. */
const reading = (...ways: Array<[typeof up, Array<string>]>) =>
  ways.flatMap(([machiningDirection, tags]) =>
    tags.map((each) => ({ tag: each, featureType: 'pocket', machiningDirection })),
  )

describe('resultsView tree', () => {
  // Top (+Z, 3+2) stating a, b from +Z and c from +Y.
  const constraints = holding(tilting('top', up, ['a', 'b', tag('c', back)], { name: 'Top' }))

  it('groups a 3+2 setup’s rows into frames by each feature’s direction in the plan', () => {
    // Toolpath cuts d from +Z itself, c from +Y, and adds a setup from -Z.
    const turned = plan({
      setups: [
        {
          idx: 0,
          direction: up,
          statedSetup: 0,
          unmachined: ['u'],
          actions: [
            { idx: 0, toolName: 'End mill', featureTags: ['a', 'b', 'd'], direction: up },
            // An action's direction is its tool's: it does not move a feature.
            { idx: 1, toolName: 'Drill', featureTags: ['c', 'a'], direction: side },
          ],
        },
        {
          idx: 1,
          direction: down,
          unmachined: [],
          actions: [{ idx: 0, toolName: 'End mill', featureTags: ['e'] }],
        },
      ],
    })
    const { tree, leftOut } = resultsView({
      plan: turned,
      constraints,
      part,
      reportFeatures: reading([up, ['a', 'b', 'd', 'u']], [back, ['c']], [down, ['e']]),
    })
    expect(shape(tree)).toEqual([
      [
        'Top',
        0,
        ['a', 'b', 'd', 'c', 'u'],
        [
          // u, cut by nothing, in its own direction.
          ['Frame 1', 0, ['a', 'b', 'd', 'u'], []],
          ['Frame 2', 0, ['c'], []],
        ],
      ],
      ['Setup 2', 1, ['e'], []],
    ])
    expect(tree[0]!.frames.map((frame) => [frame.id, frame.isFrame, frame.parentId])).toEqual([
      [frameIdOf('top', up), true, 'top'],
      [frameIdOf('top', back), true, 'top'],
    ])
    // A frame's rows are its orientation's features, as the constraints tree reads them.
    expect(tree[0]!.frames[1]!.orientations[0]!.features.map((row) => row.tag)).toEqual(['c'])
    expect(tree[0]!.orientations).toEqual([])
    expect(leftOut).toEqual([])
  })

  it('turns a setup planned from a 3+2 setup to its frames’ ways, in the tree’s order, whatever the plan’s orientations', () => {
    // The plan states one way, +Z, for b and c; c is read from +Y, Plan Part's first frame.
    const oneWay = statedAs(
      plan({
        setups: [
          {
            idx: 0,
            direction: up,
            unmachined: ['u'],
            actions: [{ idx: 0, toolName: 'Drill', featureTags: ['b', 'c'] }],
          },
          {
            idx: 1,
            direction: down,
            unmachined: [],
            actions: [{ idx: 0, toolName: 'End mill', featureTags: ['e'] }],
          },
        ],
        setupPlan: {
          setups: [
            { orientations: [{ direction: up, features: ['b', 'c'] }] },
            { orientations: [{ direction: down, features: ['e'] }] },
          ],
        },
      }),
      0,
    )
    const { setups, tree } = resultsView({
      plan: oneWay,
      constraints: holding(
        tilting('top', up, ['b', tag('c', back)], { name: 'Top', frames: [back, up] }),
      ),
      part,
      reportFeatures: reading([up, ['b', 'u']], [back, ['c']], [down, ['e']]),
    })
    const ways = (at: number) =>
      setups[at]!.orientations.map(({ id, direction, directionIndex, features }) => [
        id,
        direction,
        directionIndex,
        features.map((row) => row.tag),
      ])
    // u, which nothing cuts and no orientation lists, is in none, as before.
    expect(ways(0)).toEqual([
      ['setup-0-0', back, -1, ['c']],
      ['setup-0-1', up, 0, ['b']],
    ])
    expect(setups[0]!.process).toBe('3+2')
    expect(tree[0]!.frames.map((frame) => frame.orientations[0]!.direction)).toEqual([back, up])
    // A setup Toolpath added keeps the plan's orientations.
    expect(ways(1)).toEqual([['setup-1-0', down, 2, ['e']]])
    expect(setups[1]!.process).toBe('3axis')
  })

  it('turns a feature with no direction to the way its 3+2 setup is held', () => {
    const { setups } = resultsView({
      plan: statedAs(cutting([back, ['a', 'c']]), 0),
      constraints,
      part,
      reportFeatures: [...reading([back, ['c']]), { tag: 'a', featureType: 'pocket' }],
    })
    expect(
      setups[0]!.orientations.map((each) => [each.direction, each.features.map((f) => f.tag)]),
    ).toEqual([
      [up, ['a']],
      [back, ['c']],
    ])
  })

  it('keeps the plan’s orientations of a setup planned from a 3 axis setup', () => {
    const plain = statedAs(cutting([up, ['a', 'c']]), 0)
    const reportFeatures = reading([up, ['a']], [back, ['c']])
    const { setups } = resultsView({
      plan: plain,
      constraints: holding(setup3('top', up, [], { name: 'Top' })),
      part,
      reportFeatures,
    })
    expect(setups[0]!.orientations).toEqual(planView(plain, part)[0]!.orientations)
  })

  it('shows a setup planned from a 3+2 setup’s faces in frames with the tree’s ids, any other as it is', () => {
    const { setups, faceSetups } = resultsView({
      plan: statedAs(cutting([up, ['a', 'c']], [down, ['e']]), 0),
      constraints,
      part,
      reportFeatures: reading([up, ['a']], [back, ['c']], [down, ['e']]),
    })
    expect(faceSetups[0]!.orientations).toEqual([])
    expect(
      faceSetups[0]!.frames.map((frame) => [
        frame.id,
        frame.setupId,
        frame.parentId,
        frame.isFrame,
        frame.orientations,
      ]),
    ).toEqual(
      setups[0]!.orientations.map((orientation) => [
        frameIdOf('top', orientation.direction),
        setups[0]!.id,
        setups[0]!.id,
        true,
        [orientation],
      ]),
    )
    // Toolpath's own setup, as it is.
    expect(faceSetups[1]).toBe(setups[1])
  })

  describe('stated by Auto setups', () => {
    const stateAll = (
      held: DraftSetup,
      planned: EnginePlan,
      reportFeatures: ReturnType<typeof reading>,
    ) => {
      let count = 0
      const constraints = holding(held)
      const { setups } = resultsView({ plan: planned, constraints, part, reportFeatures })
      return planFromResults(
        setups,
        () => `id-${(count += 1)}`,
        DEFAULTS,
        { setups: constraints.setups, own: DEFAULTS },
        () => 90,
      )
    }

    it('holds a setup planned from a 3+2 setup as that setup is, not as its first frame', () => {
      const [stated] = stateAll(
        tilting('top', up, ['b', tag('c', back)], { machineProfileId: 'm', frames: [back, up] }),
        statedAs(cutting([up, ['b', 'c']]), 0),
        reading([up, ['b']], [back, ['c']]),
      )
      expect(stated).toMatchObject({ direction: up, process: '3+2' })
      expect(stated!.features).toEqual([tag('b'), tag('c', back)])
    })

    it('holds it as its stated setup is where nothing is cut from that way', () => {
      // Toolpath's setup starts at +Y, its one feature's way.
      const [stated] = stateAll(
        tilting('top', up, [tag('c', back)], { machineProfileId: 'm' }),
        statedAs(cutting([back, ['c']]), 0),
        reading([back, ['c']]),
      )
      expect(stated).toMatchObject({ direction: up, process: '3+2' })
      expect(stated!.features).toEqual([tag('c', back)])
    })
  })

  it('reads a 3+2 setup as one frame where the plan gives no feature’s direction', () => {
    // c is stated from +Y and cut by a pass from +Y: neither is the plan's feature.
    const tilted = plan({
      setups: [
        {
          idx: 0,
          direction: up,
          statedSetup: 0,
          unmachined: [],
          actions: [{ idx: 0, toolName: 'Drill', featureTags: ['a', 'b', 'c'], direction: back }],
        },
      ],
    })
    const { tree } = resultsView({ plan: tilted, constraints, part })
    expect(shape(tree)).toEqual([['Top', 0, ['a', 'b', 'c'], []]])
    expect(tree[0]!.orientations.map((each) => each.direction)).toEqual([up])
  })

  it('puts a row whose feature has no direction in the setup’s own frame', () => {
    const { tree } = resultsView({
      plan: statedAs(cutting([up, ['a', 'b', 'c']]), 0),
      constraints,
      part,
      reportFeatures: [...reading([back, ['c']]), { tag: 'a', featureType: 'pocket' }],
    })
    expect(shape(tree)).toEqual([
      [
        'Top',
        0,
        ['a', 'b', 'c'],
        [
          ['Frame 1', 0, ['a', 'b'], []],
          ['Frame 2', 0, ['c'], []],
        ],
      ],
    ])
  })

  it('frames a feature the plan trimmed or added from a tilt by its own direction', () => {
    const { tree } = resultsView({
      plan: statedAs(
        {
          ...cutting([up, ['a', 'x']]),
          trimmedFeatures: [trimmedFeature({ featureTag: 'x', machiningDirection: back })],
        },
        0,
      ),
      constraints: holding(tilting('top', up, ['a'], { name: 'Top' })),
      part,
    })
    expect(shape(tree)).toEqual([
      [
        'Top',
        0,
        ['a', 'x'],
        [
          ['Frame 1', 0, ['a'], []],
          ['Frame 2', 0, ['x'], []],
        ],
      ],
    ])
  })

  it('keeps Plan Part’s frames for stated features none cuts, then frames Toolpath’s own', () => {
    // Pinned p, q, r each from a tilt, none cut; Toolpath cuts s, t from the setup's direction.
    const left = { x: -1, y: 0, z: 0 }
    const pinned = holding(
      tilting('top', up, [tag('p', back), tag('q', side), tag('r', left)], { name: 'Top' }),
    )
    const turned = plan({
      setups: [
        {
          idx: 0,
          direction: up,
          statedSetup: 0,
          unmachined: ['p', 'q', 'r'],
          actions: [{ idx: 0, toolName: 'End mill', featureTags: ['s', 't'], direction: up }],
        },
      ],
    })
    const { tree } = resultsView({
      plan: turned,
      constraints: pinned,
      part,
      reportFeatures: reading([back, ['p']], [side, ['q']], [left, ['r']], [up, ['s', 't']]),
    })
    expect(shape(tree)).toEqual([
      [
        'Top',
        0,
        ['s', 't', 'p', 'q', 'r'],
        [
          ['Frame 1', 0, ['p'], []],
          ['Frame 2', 0, ['q'], []],
          ['Frame 3', 0, ['r'], []],
          ['Frame 4', 0, ['s', 't'], []],
        ],
      ],
    ])
    expect(tree[0]!.frames.map((frame) => [frame.id, frame.name])).toEqual([
      ...framesOf(pinned.setups[0]!).map((frame) => [frame.id, frame.name]),
      [frameIdOf('top', up), 'Frame 4'],
    ])
  })

  it('leaves out a Plan Part frame with no row, keeping the others’ names', () => {
    // b, from +Z, is not in the plan: Plan Part's Frame 1 has nothing to show.
    const { tree } = resultsView({
      plan: statedAs(
        plan({
          setups: [
            {
              idx: 0,
              direction: up,
              unmachined: [],
              actions: [{ idx: 0, toolName: 'Drill', featureTags: ['c'], direction: back }],
            },
          ],
        }),
        0,
      ),
      constraints: holding(tilting('top', up, ['b', tag('c', back)], { name: 'Top' })),
      part,
      reportFeatures: reading([up, ['b']], [back, ['c']]),
    })
    expect(shape(tree)).toEqual([['Top', 0, ['c'], [['Frame 2', 0, ['c'], []]]]])
  })

  it('shows no empty frame, each frame named by its place in Plan Part, empty ones counted', () => {
    const view = (frames?: Array<typeof up>) =>
      resultsView({
        plan: statedAs(
          plan({
            setups: [
              {
                idx: 0,
                direction: up,
                unmachined: [],
                actions: [{ idx: 0, toolName: 'Drill', featureTags: ['b', 'c'], direction: back }],
              },
            ],
          }),
          0,
        ),
        constraints: holding(
          tilting('top', up, ['b', tag('c', back)], { name: 'Top', ...(frames ? { frames } : {}) }),
        ),
        part,
        reportFeatures: reading([up, ['b']], [back, ['c']]),
      }).tree
    expect(shape(view())).toEqual([
      [
        'Top',
        0,
        ['b', 'c'],
        [
          ['Frame 1', 0, ['b'], []],
          ['Frame 2', 0, ['c'], []],
        ],
      ],
    ])
    // An empty frame added after: nothing shown of it, the others as they were.
    expect(shape(view([up, back, side]))).toEqual(shape(view()))
    // One left empty between them keeps its place, as Plan Part names them.
    expect(shape(view([up, side, back]))).toEqual([
      [
        'Top',
        0,
        ['b', 'c'],
        [
          ['Frame 1', 0, ['b'], []],
          ['Frame 3', 0, ['c'], []],
        ],
      ],
    ])
  })

  it('reads a plan made before `statedSetup` as before: a setup of the plan per way sent', () => {
    // Then each frame was its own 3-axis setup: +Z, then +Y.
    const { tree, setups } = resultsView({
      plan: cutting([up, ['a', 'b']], [back, ['c']], [down, ['e']]),
      constraints,
      part,
      reportFeatures: reading([up, ['a', 'b']], [back, ['c']], [down, ['e']]),
    })
    expect(setups.map((each) => each.fromSetup)).toEqual(['top', 'top', null])
    expect(shape(tree)).toEqual([
      [
        'Top',
        0,
        ['a', 'b', 'c'],
        [
          ['Frame 1', 0, ['a', 'b'], []],
          ['Frame 2', 0, ['c'], []],
        ],
      ],
      ['Setup 3', 2, ['e'], []],
    ])
  })

  it('appends a setup Toolpath added as its own, even from a setup’s way', () => {
    const top = holding(setup3('top', up, [], { name: 'Top' }))
    const { tree } = resultsView({
      plan: statedAs(cutting([up, ['a']], [up, ['b']]), 0),
      constraints: top,
      part,
    })
    expect(shape(tree)).toEqual([
      ['Top', 0, ['a'], []],
      ['Setup 2', 1, ['b'], []],
    ])
  })

  it('lists a setup left out with nothing in it', () => {
    const two = holding(
      setup3('top', up, [], { name: 'Top' }),
      setup3('under', down, [], { name: 'Under' }),
    )
    const { tree, leftOut } = resultsView({
      plan: statedAs(cutting([up, ['a']]), 0),
      constraints: two,
      part,
    })
    expect(shape(tree)).toEqual([
      ['Top', 0, ['a'], []],
      ['Under', null, [], []],
    ])
    expect(leftOut).toEqual([{ id: 'under', name: 'Under' }])
  })
})

describe('resultsView, with trimmed features', () => {
  // The part's report: a and b pockets, h a blind hole with its bore read.
  const reported: Record<string, string> = { a: 'pocket', b: 'pocket', h: 'blind_hole' }
  const bore = { diameter: 6, label: '⌀6 mm' }
  const reportPart: PlanPart = {
    ...part,
    featureType: (tag) => reported[tag.toLowerCase()],
    featureBore: (tag) => (tag.toLowerCase() === 'h' ? bore : undefined),
  }
  const cutting = (tags: Array<string>, trimmedFeatures: EnginePlan['trimmedFeatures']) =>
    plan({
      setups: [
        {
          idx: 0,
          direction: up,
          unmachined: [],
          actions: [{ idx: 0, toolName: 'End mill', featureTags: tags }],
        },
      ],
      trimmedFeatures,
    })
  const rowsCutting = (...args: Parameters<typeof cutting>) =>
    resultsView({ plan: cutting(...args), constraints: null, part: reportPart }).setups[0]!.rows
  // The plan cuts a' (a trimmed by a done face) and t (trimmed, its origin unsaid).
  const trimmedPlan = cutting(
    ["A'", 'b', 'T'],
    [
      trimmedFeature({ featureTag: "a'", regionIdxs: [1], fromFeatureTag: 'a' }),
      trimmedFeature({ featureTag: 't', featureType: 'open_pocket', regionIdxs: [2] }),
    ],
  )

  it('labels a trimmed row by its origin, else its type, and marks it trimmed', () => {
    const [only] = resultsView({ plan: trimmedPlan, constraints: null, part: reportPart }).setups
    expect(
      only!.rows.map(({ tag, label, type, trimmed }) => ({ tag, label, type, trimmed })),
    ).toEqual([
      { tag: "A'", label: 'Feature a (custom)', type: 'pocket', trimmed: true },
      { tag: 'b', label: 'Feature b', type: 'pocket', trimmed: undefined },
      { tag: 'T', label: 'Open pocket (custom)', type: 'open_pocket', trimmed: true },
    ])
  })

  it('reads a trimmed tag the report lists as the report’s feature, in its row and its faces', () => {
    const clash = [trimmedFeature({ featureTag: 'B', featureType: 'wall', regionIdxs: [2] })]
    expect(rowsCutting(['b'], clash)).toEqual([
      // Its direction is the plan's for the tag: no report features are given here.
      {
        tag: 'b',
        label: 'Feature b',
        type: 'pocket',
        tool: 'End mill',
        mark: false,
        direction: up,
      },
    ])
    const features = planFeaturesOf(
      [{ tag: 'b', featureType: 'pocket', regionIdxs: [1, 2] }],
      cutting(['b'], clash),
    )
    expect(features).toEqual([
      { tag: 'b', featureType: 'pocket', regionIdxs: [1, 2], fromFeatureTag: null },
    ])
    const regions = [1, 2, 3].map((idx) => ({ idx, area: 1 }))
    const { faces } = classifyFaces({ regions, features, machined: new Set(['b']) })
    expect(faces.machined.map((face) => face.region)).toEqual([1, 2])
  })

  it('takes its origin’s bore where the trimming kept its type, and none where it did not', () => {
    const [kept, changed] = rowsCutting(
      ["h'", 'h2'],
      [
        trimmedFeature({ featureTag: "h'", featureType: 'blind_hole', fromFeatureTag: 'h' }),
        trimmedFeature({ featureTag: 'h2', featureType: 'pocket', fromFeatureTag: 'h' }),
      ],
    )
    expect(kept).toMatchObject({ type: 'blind_hole', trimmed: true, bore })
    expect(changed).toMatchObject({ type: 'pocket', trimmed: true })
    expect(changed).not.toHaveProperty('bore')
  })

  it('assigns its trimmed rows from the plan where they were planned, as the others', () => {
    let count = 0
    const { setups } = resultsView({ plan: trimmedPlan, constraints: null, part: reportPart })
    const stated = planFromResults(setups, () => `id-${(count += 1)}`, DEFAULTS, {
      setups: [],
      own: DEFAULTS,
    })
    expect(stated.map((each) => each.features)).toEqual([[tag("A'"), tag('b'), tag('T')]])
  })

  it('labels and marks a trimmed tag only the unmachined list names', () => {
    const left = plan({
      setups: [{ idx: 0, direction: up, unmachined: ["X'"], actions: [] }],
      trimmedFeatures: [
        trimmedFeature({
          featureTag: "x'",
          featureType: 'boss',
          regionIdxs: [3],
          fromFeatureTag: 'a',
        }),
      ],
    })
    const [only] = resultsView({ plan: left, constraints: null, part: reportPart }).setups
    expect(only!.notMachined).toEqual([
      { tag: "X'", label: 'Feature a (custom)', type: 'boss', trimmed: true },
    ])
    expect(only!.rows).toEqual([
      {
        tag: "X'",
        label: 'Feature a (custom)',
        type: 'boss',
        trimmed: true,
        tool: null,
        mark: 'notMachined',
        direction: up,
      },
    ])
  })

  it('reads a plan without trimmed features as before', () => {
    const { setups, setupPlan } = plan()
    const views = planView({ setups, setupPlan, trimmedFeatures: [] }, part)
    // A plan read without the field at all lays out the same.
    expect(planView({ setups, setupPlan }, part)).toEqual(views)
    expect(views.flatMap(rowsOf).some((row) => 'trimmed' in row)).toBe(false)
    expect(resultsView({ plan: plan(), constraints: null, part }).setups[0]!.rows[0]).toEqual({
      tag: 'a',
      label: 'Feature a',
      type: 'pocket',
      tool: 'Face mill, End mill',
      mark: false,
    })
  })
})

describe('a stated setup the planner split', () => {
  const split = statedAs(
    plan({
      setups: [
        {
          idx: 0,
          direction: up,
          unmachined: ['a'],
          actions: [{ idx: 0, toolName: 'Drill', featureTags: ['b'] }],
        },
        {
          idx: 1,
          direction: up,
          unmachined: [],
          actions: [{ idx: 0, toolName: 'End mill', featureTags: ['a'] }],
        },
      ],
      setupPlan: {
        setups: [
          { orientations: [{ direction: up, features: ['a', 'b'] }] },
          { orientations: [{ direction: up, features: ['a'] }] },
        ],
      },
    }),
    0,
    0,
  )

  it('shows a feature cut in one part as cut, though the other lists it not machined', () => {
    const { tree } = resultsView({
      plan: split,
      constraints: holding(setup3('s', up, ['a'])),
      part,
    })
    expect(tree[0]!.rows.map(({ tag, mark, tool }) => ({ tag, mark, tool }))).toEqual([
      { tag: 'a', mark: false, tool: 'End mill' },
      { tag: 'b', mark: false, tool: 'Drill' },
    ])
  })
})

describe('setupOf', () => {
  it('finds the setup that machines a feature, in any case, and none for one nothing cuts', () => {
    const { setups } = resultsView({ plan: plan(), constraints: null, part })
    expect(setupOf(setups, 'E')?.idx).toBe(1)
    expect(setupOf(setups, 'c')?.idx).toBe(0)
    expect(setupOf(setups, 'd')).toBeNull()
    expect(setupOf(setups, 'zz')).toBeNull()
  })
})

describe('resultsView of several groups', () => {
  // Two groups cut from the same way: the first held in a vise, the second on another machine and a
  // vacuum table.
  const constraints = {
    setups: [
      setup3('f1', up, [], { name: 'Top' }),
      setup3('f2', up, [], {
        name: 'Top again',
        workholding: 'vacuumTable',
        machineProfileId: 'm2',
      }),
    ],
  }
  const stated = (statedSetup: number | undefined, idx: number, direction = up) => ({
    idx,
    direction,
    unmachined: [],
    actions: [],
    ...(statedSetup === undefined ? {} : { statedSetup }),
  })

  it('names each setup by the stated setup it came from', () => {
    const { setups, leftOut, tree } = resultsView({
      plan: plan({ setups: [stated(0, 0), stated(1, 1)] }),
      constraints,
      part,
    })
    expect(setups.map((each) => [each.idx, each.name, each.fromSetup])).toEqual([
      [0, 'Top', 'f1'],
      [1, 'Top again', 'f2'],
    ])
    expect(leftOut).toEqual([])
    expect(tree.map((each) => [each.id, each.idx])).toEqual([
      ['f1', 0],
      ['f2', 1],
    ])
  })

  it('reads a setup with no stated setup as Toolpath’s own, and leaves out a stated setup it has not', () => {
    const { setups, leftOut, tree } = resultsView({
      plan: plan({ setups: [stated(1, 0), stated(undefined, 1, side)] }),
      constraints,
      part,
    })
    expect(setups.map((each) => [each.name, each.fromSetup])).toEqual([
      ['Top again', 'f2'],
      ['Setup 2', null],
    ])
    expect(leftOut).toEqual([{ id: 'f1', name: 'Top' }])
    expect(tree.map((each) => [each.name, each.added ?? false])).toEqual([
      ['Top', false],
      ['Top again', false],
      ['Setup 2', true],
    ])
  })

  it('reads a plan made before `statedSetup` by direction, as it read then', () => {
    const old = plan({ setups: [stated(undefined, 0), stated(undefined, 1, side)] })
    const { setups, leftOut, tree } = resultsView({ plan: old, constraints, part })
    // Up: the first group's setup; the side, held by no setup, Toolpath's own.
    expect(setups.map((each) => [each.name, each.fromSetup])).toEqual([
      ['Top', 'f1'],
      ['Setup 2', null],
    ])
    expect(leftOut).toEqual([{ id: 'f2', name: 'Top again' }])
    expect(tree.map((each) => [each.name, each.added ?? false])).toEqual([
      ['Top', false],
      ['Top again', false],
      ['Setup 2', true],
    ])
  })

  it('reads a stated setup Toolpath split in two as that setup’s, both setups', () => {
    const { setups } = resultsView({
      plan: plan({ setups: [stated(0, 0), stated(0, 1)] }),
      constraints,
      part,
    })
    expect(setups.map((each) => each.fromSetup)).toEqual(['f1', 'f1'])
  })

  it('carries what each setup was planned with from the plan, none where it says none', () => {
    const held = plan({
      setups: [
        { ...stated(0, 0), workholding: 'syntheticVise', machineName: 'Haas' },
        { ...stated(1, 1), workholding: 'vacuumTable', machineName: null },
      ],
    })
    expect(
      resultsView({ plan: held, constraints, part }).setups.map((each) => [
        each.statedSetup,
        each.workholding,
        each.machineName,
      ]),
    ).toEqual([
      [0, 'syntheticVise', 'Haas'],
      [1, 'vacuumTable', null],
    ])
    const [first] = resultsView({ plan: plan(), constraints: null, part }).setups
    expect(first).not.toHaveProperty('statedSetup')
    expect(first).not.toHaveProperty('workholding')
    expect(first).not.toHaveProperty('machineName')
  })
})
