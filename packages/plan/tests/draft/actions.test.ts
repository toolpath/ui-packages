import { describe, expect, it } from 'vitest'
import { planChecks, type CheckContext } from '../../src/check/checks'
import {
  actionsFor,
  applyDraftAction,
  DRAFT_ACTION_KINDS,
  type ActionTarget,
  type DraftAction,
  type DraftActionKind,
  type DraftFacts,
  type DraftResult,
} from '../../src/draft/actions'
import { markDoneEdit, takeBackDone } from '../../src/draft/done'
import {
  chooseReading,
  toggleAssignment,
  assignEdit,
  unmarkAssigned,
  withAssignment,
} from '../../src/draft/assign'
import {
  addFeatures,
  assignedIn,
  currentFor,
  frameIdOf,
  framesOf,
  locate,
  outOfReach,
  MAX_FEATURES,
  MAX_FUSION_LIBRARIES,
  MAX_SETUP_GROUPS,
  MAX_SETUPS,
  planFromResults,
  removeFromPlan,
  setupGroupsOf,
  setupsFromPlan,
  unassignFeature,
  type Constraints,
  type DraftFeature,
  type DraftSetup,
  type FrameRef,
  type PlannedSetup,
  type PlanRules,
  type Workholding,
} from '../../src/draft/constraints'
import type { PlanDirection } from '../../src/results/plan'
import {
  DEFAULTS,
  M1,
  MILLING,
  TILTING,
  down,
  front,
  own,
  rulesOf,
  setup3,
  setupIn,
  side,
  tag,
  tagsIn,
  tilting,
  up,
} from './build'

// Three groups: Top (a vise, assigned 'p'), Holes (a vacuum table, also from up, assigned 'h') and
// Bottom (a vise again, assigned 'q').
const setups: Array<DraftSetup> = [
  setup3('top', up, ['p'], { name: 'Top' }),
  setup3('holes', up, ['h'], { name: 'Holes', workholding: 'vacuumTable' }),
  setup3('bottom', down, ['q'], { name: 'Bottom' }),
]

/** A plan made from no setups, on the defaults' machine and crib. */
const NONE = { setups: [], own: M1 }

const regions: Record<string, Array<number>> = { p: [1, 2], h: [3], q: [4], x: [1, 2, 5], s: [6] }
/** Machine m1 tilts 90°. */
const rules: PlanRules = rulesOf(regions, TILTING)

/** A draft with something of its own beside the constraints, which every action keeps. */
const draft = {
  mayAddSetups: false,
  setups,
  done: [] as Array<number>,
  doneKernel: null,
  inputs: 'kept',
}
type Draft = Constraints & { inputs: string }

const apply = (action: DraftAction, from: Draft = draft, saved: Constraints = draft) =>
  applyDraftAction(from, action, rules, saved)

const NO_FACTS: DraftFacts = { replaced: [], unmarked: [], unassigned: [], added: false }

const made = <T extends Constraints>(result: DraftResult<T>): T => {
  if ('refused' in result) {
    throw new Error(`refused: ${result.refused.kind}`)
  }
  return result.draft
}

const refused = (result: DraftResult<Constraints>) => ('refused' in result ? result.refused : null)

const with_ = (...setups: Array<DraftSetup>): Draft => ({ ...draft, setups })
const ids_ = (from: Constraints) => from.setups.map((setup) => setup.id)
const m2 = { machineProfileId: 'm2' }
/** A direction this many degrees from +Z, toward +X. */
const fromZ = (degrees: number): PlanDirection => {
  const angle = (degrees * Math.PI) / 180
  return { x: Math.sin(angle), y: 0, z: Math.cos(angle) }
}

/** Sample actions of a kind for a target, with new ids: what a page might send. */
const samplesOf = (
  kind: DraftActionKind,
  target: ActionTarget,
  from: Draft,
): Array<DraftAction> => {
  const at = 'id' in target ? locate(from.setups, target.id) : undefined
  const id = at?.setup.id ?? 'top'
  const feature = 'feature' in target ? target : { feature: 'x', direction: up }
  const home = assignedIn(from.setups, feature.feature)
  switch (kind) {
    case 'addSetup':
      return [{ kind, direction: front, id: 'ns' }]
    case 'rename':
      return [{ kind, id, name: 'Renamed' }]
    case 'remove':
      return [{ kind, ids: 'part' in target ? ids_(from) : 'id' in target ? [target.id] : [] }]
    case 'move':
      return [{ kind, id, index: 1 }]
    case 'moveWithin':
      return [
        { kind, id, by: 1 },
        { kind, id, by: -1 },
      ]
    case 'setMachine':
      return [{ kind, setupId: id, machineProfileId: 'm9', processes: MILLING }]
    case 'setToolCrib':
      return [{ kind, setupId: id, toolCrib: [] }]
    case 'setMayAddSetups':
      return [{ kind, mayAddSetups: !from.mayAddSetups }]
    case 'setWorkholding':
      return (['thinAir', 'syntheticVise'] as const).map((workholding) => ({
        kind,
        setupId: id,
        workholding,
        processes: MILLING,
      }))
    case 'setViseGrip':
      return [{ kind, setupId: id, viseGrip: { min: 4, max: 12 } }]
    case 'setProcess':
      return (['3axis', '3+2'] as const).map((process) => ({
        kind,
        setupId: id,
        process,
        processes: MILLING,
      }))
    case 'setDirection':
      return [front, down].map((direction) => ({ kind, setupId: id, direction }))
    case 'addFeatures':
      return from.setups.map((setup) => ({
        kind,
        setupId: 'feature' in target ? setup.id : id,
        features: [tag(feature.feature, feature.direction)],
      }))
    case 'moveFeatures': {
      const places = at?.frame
        ? at.frame.features.map((each) => ({
            setupId: at.setup.id,
            feature: 'tag' in each ? { tag: each.tag } : { custom: 0 },
          }))
        : [{ setupId: home ?? '', feature: { tag: feature.feature } }]
      return from.setups.map((setup) => ({ kind, features: places, setupId: setup.id }))
    }
    case 'assignInto':
      return from.setups.map((setup) => ({
        kind,
        tag: feature.feature,
        direction: feature.direction,
        setupId: setup.id,
      }))
    case 'assignFrom':
      return [{ kind, tag: feature.feature, direction: feature.direction, id: 'ns' }]
    case 'unassign':
      return [{ kind, tag: feature.feature }]
    case 'markDone':
    case 'unmarkDone':
      return [{ kind, regions: 'faces' in target ? target.faces : [] }]
    // Offered by the page after a click, a drop, or where Toolpath's plan is there to start from.
    case 'joinSetup':
    case 'addFrame':
    case 'setFrameDirection':
    case 'chooseAssignReading':
    case 'chooseDoneReading':
    case 'fromPlan':
    // Region plans: offered by the page's region tools, not by actionsFor.
    case 'assignRegions':
    case 'editFeature':
    case 'unassignCustom':
    case 'openRegions':
    case 'adopt':
    case 'ignoreRegions':
    case 'trimmedAsOwn':
      return []
    case 'setThreads':
      return [{ kind, holes: [[3]], threading: null }]
  }
}

describe('setups', () => {
  it('adds a setup at its place, as the setup above it is, and keeps the rest of the draft', () => {
    const added = made(apply({ kind: 'addSetup', direction: side, id: 'ns', index: 2 }))
    expect(added.inputs).toBe('kept')
    expect(ids_(added)).toEqual(['top', 'holes', 'ns', 'bottom'])
    expect(setupIn(added, 'ns')).toEqual(
      setup3('ns', side, [], { name: 'Setup 1', workholding: 'vacuumTable' }),
    )
    // Last where no place is given, as the last setup is.
    const last = made(apply({ kind: 'addSetup', direction: side, id: 'ns' }))
    expect(ids_(last).at(-1)).toBe('ns')
    expect(setupIn(last, 'ns').workholding).toBe('syntheticVise')
  })

  it('copies the machine, crib, workholding and process of the setup above it', () => {
    const lib2 = [{ kind: 'explicit' as const, id: 'lib2' }]
    const above = with_(
      tilting('t', up, [], { machineProfileId: 'm2', toolCrib: lib2, workholding: 'thinAir' }),
    )
    const added = made(apply({ kind: 'addSetup', direction: down, id: 'ns', index: 1 }, above))
    expect(setupIn(added, 'ns')).toMatchObject({
      machineProfileId: 'm2',
      toolCrib: lib2,
      workholding: 'thinAir',
      process: '3+2',
      direction: down,
      features: [],
    })
    expect(setupGroupsOf(added.setups)).toHaveLength(1)
  })

  it('never copies the vise grip of the setup above it', () => {
    const gripped = with_(setup3('top', up, [], { viseGrip: { min: 4, max: 12 } }))
    const added = made(apply({ kind: 'addSetup', direction: down, id: 'ns' }, gripped))
    expect(setupIn(added, 'ns')).not.toHaveProperty('viseGrip')
    expect(setupGroupsOf(added.setups)).toHaveLength(2)
  })

  it('states a vise setup’s grip; refuses one off a vise, or not 0 < min <= max', () => {
    const grip = (setupId: string, viseGrip: { min: number; max: number }) =>
      apply({ kind: 'setViseGrip', setupId, viseGrip })
    expect(setupIn(made(grip('top', { min: 2, max: 2 })), 'top').viseGrip).toEqual({
      min: 2,
      max: 2,
    })
    expect(refused(grip('holes', { min: 2, max: 8 }))).toEqual({ kind: 'notAnAction' })
    for (const bad of [
      { min: 0, max: 8 },
      { min: -1, max: 8 },
      { min: 9, max: 8 },
      { min: Number.NaN, max: 8 },
      { min: 2, max: Number.POSITIVE_INFINITY },
    ]) {
      expect(refused(grip('top', bad))).toEqual({ kind: 'notAnAction' })
    }
    expect(refused(grip('gone', { min: 2, max: 8 }))).toEqual({ kind: 'gone' })
  })

  it('lets a setup’s grip go where it is held other than in a vise', () => {
    const gripped = with_(setup3('top', up, [], { viseGrip: { min: 4, max: 12 } }))
    const held = (workholding: Workholding) =>
      setupIn(
        made(
          apply(
            { kind: 'setWorkholding', setupId: 'top', workholding, processes: MILLING },
            gripped,
          ),
        ),
        'top',
      )
    expect(held('syntheticVise').viseGrip).toEqual({ min: 4, max: 12 })
    expect(held('thinAir')).not.toHaveProperty('viseGrip')
    expect(held('vacuumTable')).not.toHaveProperty('viseGrip')
  })

  it('makes a setup added first as the defaults say, on an empty draft or at the top', () => {
    const rules3 = rulesOf(regions, {
      defaults: { ...DEFAULTS, machineProfileId: 'm7', process: '3+2' },
    })
    const first = (from: Draft) =>
      made(
        applyDraftAction(from, { kind: 'addSetup', direction: side, id: 'ns', index: 0 }, rules3),
      )
    expect(first(with_()).setups).toEqual([
      tilting('ns', side, [], { name: 'Setup 1', machineProfileId: 'm7' }),
    ])
    expect(setupIn(first(draft), 'ns')).toMatchObject({ machineProfileId: 'm7', process: '3+2' })
    expect(ids_(first(draft))[0]).toBe('ns')
  })

  it('refuses an id taken, and a place that is not a whole one', () => {
    expect(refused(apply({ kind: 'addSetup', direction: side, id: 'top' }))).toEqual({
      kind: 'idTaken',
    })
    expect(refused(apply({ kind: 'addSetup', direction: side, id: 'ns', index: 0.5 }))).toEqual({
      kind: 'notWholeMove',
    })
  })

  it('refuses a setup held in a direction its group holds already, naming that setup', () => {
    expect(refused(apply({ kind: 'addSetup', direction: down, id: 'ns' }))).toEqual({
      kind: 'directionTaken',
      setup: { id: 'bottom', name: 'Bottom' },
    })
  })

  it('refuses a setup past the most a plan holds', () => {
    const full = with_(
      ...Array.from({ length: MAX_SETUPS }, (_, i) => setup3(`s${i}`, { x: i + 1, y: 0, z: 0 })),
    )
    expect(refused(apply({ kind: 'addSetup', direction: up, id: 'ns' }, full))).toEqual({
      kind: 'tooManySetups',
      max: MAX_SETUPS,
    })
  })

  it('renames a setup, keeping the name where the new one is blank; a frame has no name to set', () => {
    const renamed = made(apply({ kind: 'rename', id: 'holes', name: '  Bores  ' }))
    expect(setupIn(renamed, 'holes').name).toBe('Bores')
    expect(made(apply({ kind: 'rename', id: 'top', name: ' ' }))).toEqual(draft)
    expect(refused(apply({ kind: 'rename', id: 'gone', name: 'X' }))).toEqual({ kind: 'gone' })
    const turned = with_(tilting('t', up, [tag('a', side)]))
    expect(refused(apply({ kind: 'rename', id: frameIdOf('t', side), name: 'X' }, turned))).toEqual(
      { kind: 'gone' },
    )
  })

  it('removes setups with what they state, and frames with their features', () => {
    const turned = with_(tilting('t', up, ['a', tag('b', side), tag('c', side)]), setup3('b', down))
    const removed = made(apply({ kind: 'remove', ids: [frameIdOf('t', side)] }, turned))
    expect(removed.setups[0]!.features).toEqual([tag('a')])
    expect(made(apply({ kind: 'remove', ids: ['t', 'gone'] }, turned)).setups).toEqual([
      setup3('b', down),
    ])
    expect(made(apply({ kind: 'remove', ids: ids_(draft) })).setups).toEqual([])
  })

  it('takes a frame away with its last feature, the frames after it renumbered', () => {
    const turned = with_(tilting('t', up, ['a', tag('b', side), tag('c', front)]))
    const names = (from: Constraints) =>
      framesOf(from.setups[0]!).map((frame) => [frame.name, frame.direction])
    expect(names(turned)).toEqual([
      ['Frame 1', up],
      ['Frame 2', side],
      ['Frame 3', front],
    ])
    const left = made(apply({ kind: 'unassign', tag: 'b' }, turned))
    expect(names(left)).toEqual([
      ['Frame 1', up],
      ['Frame 2', front],
    ])
  })

  it('refuses a removal joining two runs that hold one direction', () => {
    // Taking out Holes (a vacuum table) joins Top and a vise setup after it held up.
    const joined = with_(
      setup3('top', up, [], { name: 'Top' }),
      setup3('holes', side, [], { workholding: 'vacuumTable' }),
      setup3('again', up, [], { name: 'Again' }),
    )
    expect(refused(apply({ kind: 'remove', ids: ['holes'] }, joined))).toEqual({
      kind: 'directionsJoined',
      setup: { id: 'top', name: 'Top' },
      other: { id: 'again', name: 'Again' },
    })
  })

  it('moves a setup among the setups', () => {
    expect(ids_(made(apply({ kind: 'move', id: 'bottom', index: 0 })))).toEqual([
      'bottom',
      'top',
      'holes',
    ])
    expect(ids_(made(apply({ kind: 'moveWithin', id: 'top', by: 5 })))).toEqual([
      'holes',
      'bottom',
      'top',
    ])
    expect(refused(apply({ kind: 'move', id: 'top', index: 0.5 }))).toEqual({
      kind: 'notWholeMove',
    })
    expect(refused(apply({ kind: 'moveWithin', id: 'top', by: 0.5 }))).toEqual({
      kind: 'notWholeMove',
    })
    expect(refused(apply({ kind: 'move', id: 'gone', index: 0 }))).toEqual({ kind: 'gone' })
  })

  it('refuses a setup moved where its run holds its direction already', () => {
    // Holes moved last is held alike with none beside it: a run of its own.
    expect(refused(apply({ kind: 'move', id: 'holes', index: 2 }))).toBeNull()
    const vises = with_(
      setup3('top', up, [], { name: 'Top' }),
      setup3('s', side, [], { workholding: 'thinAir' }),
      setup3('up2', up),
    )
    expect(refused(apply({ kind: 'move', id: 'up2', index: 1 }, vises))).toEqual({
      kind: 'directionTaken',
      setup: { id: 'top', name: 'Top' },
    })
  })
})

describe('groups joined by an edit', () => {
  // Top on m1, then Other on m2 held the same way, alike: two groups, so up twice is fine.
  const two = with_(
    setup3('top', up, [], { name: 'Top' }),
    setup3('other', up, [], { name: 'Other', ...m2 }),
  )
  const taken = { kind: 'directionTaken', setup: { id: 'top', name: 'Top' } }
  const machine = (setupId: string, machineProfileId: string): DraftAction => ({
    kind: 'setMachine',
    setupId,
    machineProfileId,
    processes: MILLING,
  })

  it('refuses a machine that joins a group holding the setup’s direction already', () => {
    expect(refused(apply(machine('other', 'm1'), two))).toEqual(taken)
    expect(setupGroupsOf(made(apply(machine('other', 'm3'), two)).setups)).toHaveLength(2)
  })

  it('refuses a crib that joins one, the same libraries in the same order', () => {
    const lib2 = { kind: 'explicit' as const, id: 'lib2' }
    const cribs = with_(
      setup3('top', up, [], { name: 'Top', toolCrib: [M1.toolCrib[0]!, lib2] }),
      setup3('other', up, [], { name: 'Other', toolCrib: [lib2] }),
    )
    const crib = (toolCrib: DraftSetup['toolCrib']) =>
      refused(apply({ kind: 'setToolCrib', setupId: 'other', toolCrib }, cribs))
    expect(crib([lib2, M1.toolCrib[0]!])).toBeNull()
    expect(crib([M1.toolCrib[0]!, lib2])).toEqual(taken)
  })

  it('refuses a crib listing a library twice', () => {
    expect(
      refused(
        apply({ kind: 'setToolCrib', setupId: 'top', toolCrib: [...M1.toolCrib, ...M1.toolCrib] }),
      ),
    ).toEqual({ kind: 'notAnAction' })
  })

  it('refuses a workholding that joins two groups holding one direction', () => {
    expect(
      setupIn(
        made(
          apply({
            kind: 'setWorkholding',
            setupId: 'bottom',
            workholding: 'thinAir',
            processes: MILLING,
          }),
        ),
        'bottom',
      ).workholding,
    ).toBe('thinAir')
    expect(
      refused(
        apply({
          kind: 'setWorkholding',
          setupId: 'holes',
          workholding: 'syntheticVise',
          processes: MILLING,
        }),
      ),
    ).toEqual(taken)
  })

  it('takes setups of another grip for another group, and refuses a grip joining one', () => {
    const grip = { min: 4, max: 12 }
    const gripped = with_(
      setup3('top', up, [], { name: 'Top' }),
      setup3('other', up, [], { name: 'Other', viseGrip: grip }),
    )
    expect(setupGroupsOf(gripped.setups)).toHaveLength(2)
    expect(
      refused(apply({ kind: 'setViseGrip', setupId: 'top', viseGrip: { ...grip } }, gripped)),
    ).toEqual({ kind: 'directionTaken', setup: { id: 'other', name: 'Other' } })
    // The default's grip stated joins Top, which states none: held up twice in one group.
    expect(
      refused(
        apply({ kind: 'setViseGrip', setupId: 'other', viseGrip: { min: 3, max: 10 } }, gripped),
      ),
    ).toEqual({ kind: 'directionTaken', setup: { id: 'top', name: 'Top' } })
    expect(
      refused(
        apply({ kind: 'setViseGrip', setupId: 'other', viseGrip: { min: 3, max: 5 } }, gripped),
      ),
    ).toBeNull()
  })

  // A, B, then A again: three groups. Taking B away, or moving the second A to the first, joins them.
  const aba = with_(
    setup3('top', up, [], { name: 'Top' }),
    setup3('side', side, [], { name: 'Side', ...m2 }),
    setup3('again', up, [], { name: 'Again' }),
  )

  it('refuses a setup moved into a group holding its direction already', () => {
    expect(setupGroupsOf(aba.setups)).toHaveLength(3)
    expect(refused(apply({ kind: 'move', id: 'again', index: 1 }, aba))).toEqual(taken)
    expect(refused(apply({ kind: 'moveWithin', id: 'side', by: -1 }, aba))).toEqual({
      kind: 'directionsJoined',
      setup: { id: 'top', name: 'Top' },
      other: { id: 'again', name: 'Again' },
    })
  })

  it('refuses a removal that joins two groups holding one direction', () => {
    expect(refused(apply({ kind: 'remove', ids: ['side'] }, aba))).toEqual({
      kind: 'directionsJoined',
      setup: { id: 'top', name: 'Top' },
      other: { id: 'again', name: 'Again' },
    })
  })

  it('counts only a setup’s own direction once a group, not the directions it tilts to', () => {
    const tilts = with_(tilting('t', up, [tag('a', side)]))
    expect(refused(apply({ kind: 'addSetup', direction: side, id: 'ns' }, tilts))).toBeNull()
  })
})

describe('the Engine’s limits', () => {
  it('refuses an edit making a seventeenth group', () => {
    // Sixteen setups held by turns in a vise and on a vacuum table: sixteen groups.
    const turns = (count: number) =>
      Array.from({ length: count }, (_, i) =>
        setup3(`s${i}`, { x: 1, y: i, z: 0 }, [], {
          workholding: i % 2 ? 'vacuumTable' : 'syntheticVise',
        }),
      )
    const groups16 = with_(...turns(MAX_SETUP_GROUPS))
    expect(setupGroupsOf(groups16.setups)).toHaveLength(MAX_SETUP_GROUPS)
    const tooManyGroups = { kind: 'tooManyGroups', max: MAX_SETUP_GROUPS }
    // Added first, as the defaults say (a vise), before s0, also in a vise: in its group.
    expect(
      refused(apply({ kind: 'addSetup', direction: down, id: 'ns', index: 0 }, groups16)),
    ).toBeNull()
    // Added after s0, as s0 is: in its group.
    expect(
      refused(apply({ kind: 'addSetup', direction: down, id: 'ns', index: 1 }, groups16)),
    ).toBeNull()
    // Fifteen groups, the last of three setups: another machine in the middle splits it in three.
    const groups15 = with_(
      ...turns(14),
      ...['a', 'b', 'c'].map((id, i) => setup3(id, { x: -1, y: i, z: 0 })),
    )
    expect(setupGroupsOf(groups15.setups)).toHaveLength(15)
    const machine = (setupId: string) =>
      refused(
        apply(
          {
            kind: 'setMachine',
            setupId,
            machineProfileId: 'm9',
            processes: MILLING,
          },
          groups15,
        ),
      )
    expect(machine('b')).toEqual(tooManyGroups)
    expect(machine('c')).toBeNull()
    const holding = (setupId: string) =>
      refused(
        apply(
          { kind: 'setWorkholding', setupId, workholding: 'thinAir', processes: MILLING },
          groups15,
        ),
      )
    expect(holding('b')).toEqual(tooManyGroups)
  })

  it('refuses a crib that takes the setups past sixteen Fusion libraries in all', () => {
    const fusion = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) => ({ kind: 'explicit' as const, id: `f${from + i}` }))
    const half = MAX_FUSION_LIBRARIES / 2
    const two = with_(
      setup3('top', up, [], { toolCrib: fusion(0, half) }),
      setup3('bottom', down, [], { toolCrib: fusion(half, half) }),
    )
    const crib = (toolCrib: DraftSetup['toolCrib']) =>
      refused(apply({ kind: 'setToolCrib', setupId: 'bottom', toolCrib }, two))
    expect(crib(fusion(0, half + 1))).toBeNull()
    expect(crib(fusion(half, half + 1))).toEqual({
      kind: 'tooManyFusionLibraries',
      max: MAX_FUSION_LIBRARIES,
    })
  })

  it('refuses a crib past sixteen libraries, and a setup past 5000 features', () => {
    const crib = Array.from({ length: 17 }, (_, i) => ({ kind: 'explicit' as const, id: `l${i}` }))
    expect(refused(apply({ kind: 'setToolCrib', setupId: 'top', toolCrib: crib }))).toEqual({
      kind: 'tooManyLibraries',
      max: 16,
    })
    const crowded = with_(
      setup3(
        'top',
        up,
        Array.from({ length: MAX_FEATURES }, (_, i) => `f${i}`),
      ),
      setup3('bottom', down),
    )
    expect(
      refused(apply({ kind: 'assignInto', tag: 'x', direction: up, setupId: 'top' }, crowded)),
    ).toEqual({
      kind: 'tooManyFeatures',
      max: MAX_FEATURES,
    })
  })
})

describe('machines and processes', () => {
  // Turned: 3+2 on m1 (90°), holding 'a' from its own way and 'b' from the side.
  const tilted = with_(
    setup3('top', up, [], { name: 'Top' }),
    tilting('turned', down, ['a', tag('b', side)], { name: 'Turned' }),
  )
  const turned = { id: 'turned', name: 'Turned' }
  const setMachine = (
    setupId: string,
    processes = MILLING,
    machineProfileId = 'm1',
  ): DraftAction => ({
    kind: 'setMachine',
    setupId,
    machineProfileId,
    processes,
  })
  /** Machine m1 tilts 90°, m45 45° and any other none, as the rules say. */
  const tilts = { ...rules, maxTiltOf: (id: string) => (id === 'm1' ? 90 : id === 'm45' ? 45 : 0) }

  it('sets a setup’s machine, refused where the machine lacks the setup’s process', () => {
    expect(setupIn(made(apply(setMachine('top', ['3axis'], 'm9'))), 'top').machineProfileId).toBe(
      'm9',
    )
    expect(refused(apply(setMachine('turned', ['3axis']), tilted))).toEqual({
      kind: 'machineLacksProcess',
      process: '3+2',
    })
    expect(refused(apply(setMachine('gone', []), tilted))).toEqual({ kind: 'gone' })
  })

  it('refuses a machine whose tilt, as the rules give it, no longer reaches the setup’s features', () => {
    expect(refused(applyDraftAction(tilted, setMachine('turned', MILLING, 'm45'), tilts))).toEqual({
      kind: 'beyondTilt',
      setup: turned,
      direction: side,
    })
    expect(
      setupIn(made(applyDraftAction(tilted, setMachine('turned', MILLING, 'm1'), tilts)), 'turned'),
    ).toMatchObject({ machineProfileId: 'm1' })
  })

  it('clears a setup’s machine, refused where that leaves its features beyond any tilt', () => {
    const clear = (from: Draft) =>
      apply(
        {
          kind: 'setMachine',
          setupId: 'turned',
          machineProfileId: '',
          processes: [],
        },
        from,
      )
    expect(refused(clear(tilted))).toMatchObject({ kind: 'beyondTilt' })
    const own = with_(tilting('turned', down, ['a']))
    expect(setupIn(made(clear(own)), 'turned')).toMatchObject({
      machineProfileId: '',
      process: '3+2',
    })
  })

  it('sets a setup’s crib, and whether Toolpath may add setups after the plan’s', () => {
    const crib = [
      { kind: 'explicit' as const, id: 'l1' },
      { kind: 'implicit' as const, id: 'l2' },
    ]
    expect(
      setupIn(made(apply({ kind: 'setToolCrib', setupId: 'bottom', toolCrib: crib })), 'bottom')
        .toolCrib,
    ).toEqual(crib)
    expect(
      refused(
        apply({
          kind: 'setToolCrib',
          setupId: 'bottom',
          toolCrib: [{ kind: 'x', id: '' }] as never,
        }),
      ),
    ).toEqual({ kind: 'notAnAction' })
    const adding = made(apply({ kind: 'setMayAddSetups', mayAddSetups: true }))
    expect(adding).toEqual({ ...draft, mayAddSetups: true })
    expect(
      refused(apply({ kind: 'setMayAddSetups', mayAddSetups: 'yes' } as unknown as DraftAction)),
    ).toEqual({
      kind: 'notAnAction',
    })
  })

  it('sets a setup’s process to one its machine runs', () => {
    expect(
      refused(apply({ kind: 'setProcess', setupId: 'top', process: '3+2', processes: ['3axis'] })),
    ).toEqual({ kind: 'processNotOnMachine', process: '3+2' })
    const made32 = made(
      apply({ kind: 'setProcess', setupId: 'top', process: '3+2', processes: MILLING }),
    )
    // Its features' direction, its own, is its one frame.
    expect(setupIn(made32, 'top')).toEqual({
      ...setupIn(draft, 'top'),
      process: '3+2',
      frames: [up],
    })
    expect(
      refused(
        apply({
          kind: 'setProcess',
          setupId: 'top',
          process: '3+1',
          processes: ['3+1'],
        } as unknown as DraftAction),
      ),
    ).toEqual({ kind: 'notAnAction' })
  })

  it('refuses 3 axis while a feature is cut from another direction, and keeps those from its own', () => {
    const to3 = (from: Draft) =>
      apply({ kind: 'setProcess', setupId: 'turned', process: '3axis', processes: MILLING }, from)
    expect(refused(to3(tilted))).toEqual({ kind: 'tiltedFeatures', setup: turned })
    const ownAway = with_(
      tilting('turned', down, [own({ regions: [6], preparationId: 'a1' }, side)], {
        name: 'Turned',
      }),
    )
    expect(refused(to3(ownAway))).toEqual({ kind: 'tiltedFeatures', setup: turned })
    const along = with_(tilting('turned', down, ['a']))
    expect(setupIn(made(to3(along)), 'turned')).toEqual(setup3('turned', down, ['a']))
  })

  it('refuses 3+2 on a vacuum table, and a vacuum table under tilted features', () => {
    expect(
      refused(apply({ kind: 'setProcess', setupId: 'holes', process: '3+2', processes: MILLING })),
    ).toEqual({ kind: 'tiltOnVacuumTable', setup: { id: 'holes', name: 'Holes' } })
    expect(
      refused(
        apply(
          {
            kind: 'setWorkholding',
            setupId: 'turned',
            workholding: 'vacuumTable',
            processes: MILLING,
          },
          tilted,
        ),
      ),
    ).toEqual({ kind: 'tiltedFeatures', setup: turned })
    // With none tilted, the vacuum table makes it 3 axis.
    const along = with_(tilting('turned', down, ['a']))
    expect(
      setupIn(
        made(
          apply(
            {
              kind: 'setWorkholding',
              setupId: 'turned',
              workholding: 'vacuumTable',
              processes: MILLING,
            },
            along,
          ),
        ),
        'turned',
      ),
    ).toEqual(setup3('turned', down, ['a'], { workholding: 'vacuumTable' }))
  })

  it('refuses a vacuum table that would make a setup 3 axis on a machine running 3+2 alone', () => {
    const along = with_(tilting('turned', down, ['a'], { name: 'Turned' }))
    expect(
      refused(
        apply(
          {
            kind: 'setWorkholding',
            setupId: 'turned',
            workholding: 'vacuumTable',
            processes: ['3+2'],
          },
          along,
        ),
      ),
    ).toEqual({ kind: 'machineLacksProcess', process: '3axis' })
    // With no machine chosen, no process is refused.
    const none = with_(tilting('turned', down, ['a'], { machineProfileId: '' }))
    expect(
      refused(
        apply(
          {
            kind: 'setWorkholding',
            setupId: 'turned',
            workholding: 'vacuumTable',
            processes: ['3+2'],
          },
          none,
        ),
      ),
    ).toBeNull()
  })

  it('turns a 3 axis setup’s features with it', () => {
    const turned3 = made(apply({ kind: 'setDirection', setupId: 'top', direction: side }))
    expect(setupIn(turned3, 'top')).toEqual(setup3('top', side, ['p'], { name: 'Top' }))
    const vises = with_(setup3('top', up, [], { name: 'Top' }), setup3('bottom', down))
    expect(
      refused(apply({ kind: 'setDirection', setupId: 'bottom', direction: up }, vises)),
    ).toEqual({ kind: 'directionTaken', setup: { id: 'top', name: 'Top' } })
  })

  it('keeps a 3+2 setup’s features where they are cut from, refused where they fall out of reach', () => {
    const near = made(apply({ kind: 'setDirection', setupId: 'turned', direction: front }, tilted))
    expect(setupIn(near, 'turned').features).toEqual([tag('a', down), tag('b', side)])
    expect(
      refused(apply({ kind: 'setDirection', setupId: 'turned', direction: up }, tilted)),
    ).toEqual({ kind: 'beyondTilt', setup: turned, direction: down })
    const back = made(apply({ kind: 'setDirection', setupId: 'turned', direction: down }, near))
    expect(setupIn(back, 'turned').features).toEqual([tag('a'), tag('b', side)])
  })
})

describe('features from a direction', () => {
  // T: 3+2 on m1 (90°) held up; F: 3+2 on m2 (no tilt) held to the front.
  const turned = with_(
    tilting('t', up, ['a'], { name: 'T' }),
    tilting('f', front, [], { name: 'F', ...m2 }),
  )
  const t = { id: 't', name: 'T' }

  it('adds several features at once, each from its direction', () => {
    const added = made(
      apply(
        {
          kind: 'addFeatures',
          setupId: 't',
          features: [tag('p', side), tag('q', up), tag('r', fromZ(90))],
        },
        turned,
      ),
    )
    expect(setupIn(added, 't').features).toEqual([
      tag('a'),
      tag('p', side),
      tag('q'),
      tag('r', fromZ(90)),
    ])
  })

  it('moves a feature in, taking over what it overlaps elsewhere — or keeping both with share', () => {
    // 'x' covers p's faces and more: Top holds p, T takes x (and r from Top, moved).
    const held = with_(
      setup3('top', up, ['p', 'r'], { name: 'Top' }),
      tilting('t', up, [], { name: 'T' }),
    )
    const add = (share?: boolean) =>
      made(
        apply(
          {
            kind: 'addFeatures',
            setupId: 't',
            features: [tag('x', side), tag('r', side)],
            ...(share === undefined ? {} : { share }),
          },
          held,
        ),
      )
    expect(tagsIn(add(), 'top')).toEqual([])
    expect(tagsIn(add(false), 'top')).toEqual([])
    expect(tagsIn(add(true), 'top')).toEqual(['p'])
    expect(tagsIn(add(true), 't')).toEqual(['x', 'r'])
  })

  describe('taking over faces, as a 3 axis setup does', () => {
    const regionsIn = { p: [1, 2], q: [2, 3], five: [5, 6], whole: [5] }
    const taking = { ...rulesOf(regionsIn, TILTING), preparationId: 'b1' }
    const ownOf = (...regions: Array<number>) => ({ regions, preparationId: 'b1' })
    const add = (
      from: Draft,
      features: ReadonlyArray<DraftFeature>,
      share = false,
      setupId = 't',
    ) => applyDraftAction(from, { kind: 'addFeatures', setupId, features, share }, taking, from)

    it('leaves another setup what is left of a feature it overlaps, named as replaced', () => {
      const held = with_(setup3('top', up, ['p']), tilting('t', up))
      const taken = add(held, [tag('q', side)])
      expect(setupIn(made(taken), 'top').features).toEqual([own(ownOf(1))])
      expect(setupIn(made(taken), 't').features).toEqual([tag('q', side)])
      expect(taken).toMatchObject({ facts: { replaced: ['p'] } })
      expect(setupIn(made(add(held, [tag('q', side)], true)), 'top').features).toEqual([tag('p')])
    })

    it('takes the faces of a feature of the setup’s own from tags and own features alike', () => {
      const held = with_(
        setup3('top', up, ['five']),
        setup3('under', down, ['whole', own(ownOf(5, 7))]),
        tilting('t', up),
      )
      const taken = add(held, [own(ownOf(5), side)])
      expect(setupIn(made(taken), 'top').features).toEqual([own(ownOf(6))])
      expect(setupIn(made(taken), 'under').features).toEqual([own(ownOf(7))])
      expect(setupIn(made(taken), 't').features).toEqual([own(ownOf(5), side)])
      expect(taken).toMatchObject({ facts: { replaced: ['five', 'whole'] } })
    })

    it('takes them from the setup’s other frames too, a frame it empties for its own kept in place', () => {
      const held = with_(tilting('t', up, ['p', tag('q', side), tag('five', front)]))
      const taken = made(add(held, [tag('p', side)]))
      expect(setupIn(taken, 't').features).toEqual([
        own(ownOf(3), side),
        tag('five', front),
        tag('p', side),
      ])
      const swapped = made(add(held, [own(ownOf(2, 3), side)]))
      expect(framesOf(setupIn(swapped, 't')).map((frame) => frame.direction)).toEqual([
        up,
        side,
        front,
      ])
    })

    it('never trims a tag where no analysis numbers the regions', () => {
      const held = with_(setup3('top', up, ['p']), tilting('t', up))
      const result = applyDraftAction(
        held,
        { kind: 'addFeatures', setupId: 't', features: [tag('q', side)] },
        rulesOf(regionsIn, TILTING),
        held,
      )
      expect(setupIn(made(result), 'top').features).toEqual([tag('p')])
    })

    it('no longer ignores the faces of an own feature added', () => {
      const held = { ...with_(tilting('t', up)), done: [5], doneKernel: 'k1' }
      for (const share of [false, true]) {
        const added = add(held, [own(ownOf(5), side)], share)
        expect(setupIn(made(added), 't').features).toEqual([own(ownOf(5), side)])
        expect(made(added)).toMatchObject({ done: [], doneKernel: null })
        expect(added).toMatchObject({ facts: { unmarked: [5] } })
      }
    })

    it('keeps another frame’s own feature whole with share, but not one cut the same way', () => {
      const held = with_(tilting('t', up, [own(ownOf(1, 2)), own(ownOf(3, 4), side)]))
      expect(setupIn(made(add(held, [tag('q', side)], true)), 't').features).toEqual([
        own(ownOf(1, 2)),
        own(ownOf(4), side),
        tag('q', side),
      ])
    })
  })

  it('refuses a feature beyond the machine’s tilt, exactly at it allowed', () => {
    const at = (degrees: number) =>
      refused(
        apply({ kind: 'addFeatures', setupId: 't', features: [tag('p', fromZ(degrees))] }, turned),
      )
    expect(at(90)).toBeNull()
    expect(at(91)).toEqual({ kind: 'beyondTilt', setup: t, direction: fromZ(91) })
    expect(
      refused(apply({ kind: 'addFeatures', setupId: 't', features: [tag('p', down)] }, turned)),
    ).toEqual({ kind: 'beyondTilt', setup: t, direction: down })
    expect(
      refused(apply({ kind: 'addFeatures', setupId: 'f', features: [tag('p', side)] }, turned)),
    ).toEqual({ kind: 'beyondTilt', setup: { id: 'f', name: 'F' }, direction: side })
    expect(
      refused(apply({ kind: 'addFeatures', setupId: 'gone', features: [tag('p')] }, turned)),
    ).toEqual({ kind: 'gone' })
  })

  it('assigns as any assignment does: those covered let go, faces unmarked', () => {
    const done = { ...draft, done: [5, 6], doneKernel: 'k1' }
    const result = apply(
      { kind: 'addFeatures', setupId: 'holes', features: [tag('x'), tag('s')] },
      done,
    )
    const added = addFeatures(done.setups, 'holes', [tag('x'), tag('s')])
    if (!Array.isArray(added)) {
      throw new Error('expected features added')
    }
    expect(result).toEqual({
      draft: { ...done, ...withAssignment(done, ['x', 's'], added, rules).intent },
      facts: { ...NO_FACTS, replaced: ['p'], unmarked: [5, 6] },
    })
  })

  it('moves features between setups keeping their directions, refused where the target does not reach', () => {
    const two = with_(
      tilting('t', up, ['a', tag('b', side)], { name: 'T' }),
      tilting('u', fromZ(30), [], { name: 'U', workholding: 'thinAir' }),
      setup3('s', front, [], { name: 'S', workholding: 'thinAir' }),
    )
    const moved = made(
      apply(
        {
          kind: 'moveFeatures',
          features: [
            { setupId: 't', feature: { tag: 'b' } },
            { setupId: 't', feature: { tag: 'a' } },
          ],
          setupId: 'u',
        },
        two,
      ),
    )
    expect(setupIn(moved, 't').features).toEqual([])
    expect(setupIn(moved, 'u').features).toEqual([tag('b', side), tag('a', up)])
    expect(
      refused(
        apply(
          {
            kind: 'moveFeatures',
            features: [{ setupId: 't', feature: { tag: 'b' } }],
            setupId: 's',
          },
          two,
        ),
      ),
    ).toEqual({ kind: 'beyondTilt', setup: { id: 's', name: 'S' }, direction: side })
    expect(
      refused(
        apply(
          {
            kind: 'moveFeatures',
            features: [{ setupId: 't', feature: { tag: 'zz' } }],
            setupId: 'u',
          },
          two,
        ),
      ),
    ).toEqual({ kind: 'gone' })
  })

  it('moves a feature named twice once: a tag in another case, or one of its own', () => {
    const both = with_(
      setup3('s', up, ['a', own({ regions: [9], preparationId: '0' })], { name: 'S' }),
      setup3('u', up, [], { name: 'U', machineProfileId: 'm2' }),
    )
    const moved = made(
      apply(
        {
          kind: 'moveFeatures',
          features: [
            { setupId: 's', feature: { tag: 'a' } },
            { setupId: 's', feature: { tag: 'A' } },
            { setupId: 's', feature: { custom: 1 } },
            { setupId: 's', feature: { custom: 1 } },
          ],
          setupId: 'u',
        },
        both,
      ),
    )
    expect(setupIn(moved, 'u').features).toEqual([
      tag('a'),
      own({ regions: [9], preparationId: '0' }),
    ])
    expect(setupIn(moved, 's').features).toEqual([])
  })

  it('assigns from a direction into a setup held along it before one reaching it by tilt', () => {
    const both = with_(
      tilting('t', up, [], { name: 'T' }),
      setup3('v', side, [], { name: 'V', machineProfileId: 'm2' }),
    )
    const result = made(apply({ kind: 'assignFrom', tag: 's', direction: side, id: 'ns' }, both))
    expect(setupIn(result, 'v').features).toEqual([tag('s')])
    expect(setupIn(result, 't').features).toEqual([])
  })

  it('assigns from a direction into the first setup reaching it, tilting', () => {
    const result = made(apply({ kind: 'assignFrom', tag: 's', direction: side, id: 'ns' }, turned))
    expect(setupIn(result, 't').features).toEqual([tag('a'), tag('s', side)])
  })

  it('lets a draft keep what was out of reach before an edit, refusing each feature it puts out', () => {
    const far = with_(
      tilting('t', up, [tag('a', down)], { name: 'T' }),
      tilting('u', side, [], { name: 'U', machineProfileId: 'm2' }),
    )
    const beyond = { kind: 'beyondTilt', setup: { id: 't', name: 'T' }, direction: down }
    expect(refused(apply({ kind: 'rename', id: 't', name: 'Top' }, far))).toBeNull()
    // Another feature out of reach there already is no leave for a new one.
    expect(
      refused(apply({ kind: 'addFeatures', setupId: 't', features: [tag('b', down)] }, far)),
    ).toEqual(beyond)
    expect(
      refused(apply({ kind: 'assignInto', setupId: 't', tag: 'b', direction: down }, far)),
    ).toEqual(beyond)
    const elsewhere = with_(
      tilting('t', up, [tag('a', down)], { name: 'T' }),
      setup3('u', down, ['b'], { name: 'U' }),
    )
    expect(
      refused(
        apply(
          {
            kind: 'moveFeatures',
            features: [{ setupId: 'u', feature: { tag: 'b' } }],
            setupId: 't',
          },
          elsewhere,
        ),
      ),
    ).toEqual(beyond)
    // An edit to another feature of the setup leaves the one out of reach as it was.
    expect(
      refused(apply({ kind: 'addFeatures', setupId: 't', features: [tag('c', side)] }, far)),
    ).toBeNull()
    expect(
      refused(apply({ kind: 'addFeatures', setupId: 't', features: [tag('b', fromZ(120))] }, far)),
    ).toEqual({ kind: 'beyondTilt', setup: { id: 't', name: 'T' }, direction: fromZ(120) })
  })
})

describe('a setup made frames of a 3+2 setup', () => {
  // T: 3+2 on m1 (90°) held up; U: 3+2 on m1 held to the side, two frames; S: 3 axis held to the
  // front on m2.
  const three = with_(
    tilting('t', up, ['a'], { name: 'T' }),
    tilting('u', side, ['b', tag('c', fromZ(60)), own({ regions: [9], preparationId: '0' })], {
      name: 'U',
      workholding: 'thinAir',
    }),
    setup3('s', front, ['d', tag('e', up)], { name: 'S', ...m2 }),
  )
  const join = (id: string, setupId: string, from: Draft = three) =>
    apply({ kind: 'joinSetup', id, setupId }, from)

  it('moves every feature in, each from the direction it is cut from, and takes the setup out', () => {
    const joined = made(join('s', 't'))
    expect(ids_(joined)).toEqual(['t', 'u'])
    expect(setupIn(joined, 't').features).toEqual([tag('a'), tag('d', front), tag('e')])
    expect(framesOf(setupIn(joined, 't')).map((frame) => frame.direction)).toEqual([up, front])
  })

  it('brings every frame of a 3+2 setup', () => {
    const joined = made(join('u', 't'))
    expect(ids_(joined)).toEqual(['t', 's'])
    expect(setupIn(joined, 't').features).toEqual([
      tag('a'),
      tag('b', side),
      tag('c', fromZ(60)),
      own({ regions: [9], preparationId: '0' }, side),
    ])
    expect(framesOf(setupIn(joined, 't'))).toHaveLength(3)
  })

  it('refuses a direction beyond the target’s tilt, changing nothing', () => {
    const far = with_(tilting('t', up, [], { name: 'T' }), setup3('b', down, ['d'], { name: 'B' }))
    expect(refused(join('b', 't', far))).toEqual({
      kind: 'beyondTilt',
      setup: { id: 't', name: 'T' },
      direction: down,
    })
    // A 3+2 setup on a machine that tilts none reaches only its own direction.
    expect(
      refused(
        join('t', 'u', with_(...three.setups.slice(0, 2).map((each) => ({ ...each, ...m2 })))),
      ),
    ).toEqual({
      kind: 'beyondTilt',
      setup: { id: 'u', name: 'U' },
      direction: up,
    })
  })

  it('refuses a setup onto itself, onto one not 3+2, one gone or one stating nothing', () => {
    expect(refused(join('t', 't'))).toEqual({ kind: 'notAnAction' })
    expect(refused(join('t', 's'))).toEqual({ kind: 'notAnAction' })
    expect(refused(join('gone', 't'))).toEqual({ kind: 'gone' })
    // A setup stating nothing would only be taken out: nothing is deleted by a drop.
    const empty = with_(
      tilting('t', up, ['a'], { name: 'T' }),
      setup3('e', down, [], { name: 'E' }),
    )
    expect(refused(join('e', 't', empty))).toEqual({ kind: 'notAnAction' })
  })
})

describe('stored frames', () => {
  // T: 3+2 on m1 (90°) held up, stating 'a' from +Z; S: 3 axis held to the front.
  const framedDraft = with_(
    tilting('t', up, ['a'], { name: 'T' }),
    setup3('s', front, ['d'], { name: 'S', ...m2 }),
  )
  const framesIn = (from: Constraints) => setupIn(from, 't').frames

  it('adds an empty frame after the others; refused off a 3+2 setup, at a frame it has, or beyond the tilt', () => {
    const added = made(apply({ kind: 'addFrame', setupId: 't', direction: side }, framedDraft))
    expect(framesIn(added)).toEqual([up, side])
    expect(framesOf(setupIn(added, 't'))[1]).toMatchObject({ name: 'Frame 2', features: [] })
    expect(
      refused(apply({ kind: 'addFrame', setupId: 's', direction: side }, framedDraft)),
    ).toEqual({ kind: 'notAnAction' })
    expect(refused(apply({ kind: 'addFrame', setupId: 't', direction: up }, framedDraft))).toEqual({
      kind: 'notAnAction',
    })
    expect(
      refused(apply({ kind: 'addFrame', setupId: 't', direction: fromZ(100) }, framedDraft)),
    ).toEqual({ kind: 'beyondTilt', setup: { id: 't', name: 'T' }, direction: fromZ(100) })
    expect(
      refused(apply({ kind: 'addFrame', setupId: 'gone', direction: side }, framedDraft)),
    ).toEqual({ kind: 'gone' })
  })

  it('reads a direction picked within 0.1° of a frame, or of its own direction, as that one; any other made unit length', () => {
    const near = { x: 1e-4, y: 0, z: 1 }
    expect(
      refused(apply({ kind: 'addFrame', setupId: 't', direction: near }, framedDraft)),
    ).toEqual({ kind: 'notAnAction' })
    // Its own direction, with no frame there: the frame takes it exactly.
    const bare = with_(tilting('t', up, [tag('a', side)], { name: 'T' }))
    expect(
      framesIn(made(apply({ kind: 'addFrame', setupId: 't', direction: near }, bare))),
    ).toEqual([side, up])
    const long = made(
      apply({ kind: 'addFrame', setupId: 't', direction: { x: 0, y: 3, z: 0 } }, framedDraft),
    )
    expect(framesIn(long)).toEqual([up, front])
    // Turned to a hair off another frame: that one.
    expect(
      refused(
        apply(
          { kind: 'setFrameDirection', setupId: 't', from: front, to: { x: 1e-4, y: 0, z: 1 } },
          long,
        ),
      ),
    ).toEqual({ kind: 'notAnAction' })
  })

  it('keeps a 3+2 setup stored without frames consistent through every edit, reading them from its features', () => {
    const { frames: _frames, ...unframed } = tilting('t', up, ['a', tag('b', side)], { name: 'T' })
    const stored = with_(unframed)
    expect(framesIn(made(apply({ kind: 'rename', id: 't', name: 'Top' }, stored)))).toEqual([
      up,
      side,
    ])
    expect(
      framesIn(
        made(apply({ kind: 'addFeatures', setupId: 't', features: [tag('c', front)] }, stored)),
      ),
    ).toEqual([up, side, front])
    expect(framesIn(made(apply({ kind: 'unassign', tag: 'b' }, stored)))).toEqual([up])
    expect(
      framesIn(made(apply({ kind: 'addFrame', setupId: 't', direction: front }, stored))),
    ).toEqual([up, side, front])
    expect(framesIn(made(apply({ kind: 'remove', ids: [frameIdOf('t', side)] }, stored)))).toEqual([
      up,
    ])
  })

  it('turns an empty frame in its place; refused where it holds features, at a frame it has, or beyond the tilt', () => {
    const added = made(apply({ kind: 'addFrame', setupId: 't', direction: side }, framedDraft))
    const turn = (from: PlanDirection, to: PlanDirection) =>
      apply({ kind: 'setFrameDirection', setupId: 't', from, to }, added)
    expect(framesIn(made(turn(side, front)))).toEqual([up, front])
    expect(refused(turn(up, front))).toEqual({ kind: 'notAnAction' })
    expect(refused(turn(side, up))).toEqual({ kind: 'notAnAction' })
    expect(refused(turn(side, down))).toEqual({
      kind: 'beyondTilt',
      setup: { id: 't', name: 'T' },
      direction: down,
    })
    expect(refused(turn(front, side))).toEqual({ kind: 'gone' })
  })

  it('adds a frame for each new direction a feature comes from, and takes one away with its last feature', () => {
    const added = made(
      apply({ kind: 'addFeatures', setupId: 't', features: [tag('p', side)] }, framedDraft),
    )
    expect(framesIn(added)).toEqual([up, side])
    expect(framesIn(made(apply({ kind: 'unassign', tag: 'p' }, added)))).toEqual([up])
  })

  it('keeps a frame added empty through other edits, until a feature it gains leaves it; Delete takes it', () => {
    const empty = made(apply({ kind: 'addFrame', setupId: 't', direction: side }, framedDraft))
    expect(framesIn(made(apply({ kind: 'rename', id: 't', name: 'Top' }, empty)))).toEqual([
      up,
      side,
    ])
    expect(framesIn(made(apply({ kind: 'remove', ids: [frameIdOf('t', side)] }, empty)))).toEqual([
      up,
    ])
    const held = made(
      apply({ kind: 'addFeatures', setupId: 't', features: [tag('p', side)] }, empty),
    )
    expect(framesIn(made(apply({ kind: 'unassign', tag: 'p' }, held)))).toEqual([up])
  })

  it('drops its frames as it turns 3 axis, and a joined setup brings its directions', () => {
    const empty = made(apply({ kind: 'addFrame', setupId: 't', direction: side }, framedDraft))
    const to3 = made(
      apply({ kind: 'setProcess', setupId: 't', process: '3axis', processes: MILLING }, empty),
    )
    expect(setupIn(to3, 't')).not.toHaveProperty('frames')
    const joined = made(apply({ kind: 'joinSetup', id: 's', setupId: 't' }, empty))
    expect(framesIn(joined)).toEqual([up, side, front])
  })

  it('refuses a machine that no longer reaches an empty frame, which a send never reads', () => {
    const empty = made(apply({ kind: 'addFrame', setupId: 't', direction: side }, framedDraft))
    expect(
      refused(
        apply(
          { kind: 'setMachine', setupId: 't', machineProfileId: 'm2', processes: MILLING },
          empty,
        ),
      ),
    ).toEqual({ kind: 'beyondTilt', setup: { id: 't', name: 'T' }, direction: side })
    // Sent with a tilt that no longer reaches it, the empty frame is not what is sent.
    expect(outOfReach(empty.setups, () => 0)).toEqual([])
  })
})

describe('starting from Toolpath’s plan', () => {
  const vacuum = { machineProfileId: 'm2', toolCrib: [{ kind: 'explicit' as const, id: 'lib2' }] }
  // The plan was made from Top on m2 and Bottom on m1: two groups.
  const madeFrom = {
    setups: [setup3('top', up, [], vacuum), setup3('bottom', down)],
    own: M1,
  }
  const planned: Array<PlannedSetup> = [
    { orientations: [{ direction: up }], statedSetup: 0 },
    { orientations: [{ direction: down }], statedSetup: 1 },
  ]

  it('puts each setup on the machine and crib of the setup it came from, keeping whether Toolpath may add setups', () => {
    for (const mayAddSetups of [true, false]) {
      const empty = { ...with_(), mayAddSetups }
      const started = made(
        apply({ kind: 'fromPlan', planned, assignments: false, idSeed: 'a', madeFrom }, empty),
      )
      expect(started.mayAddSetups).toBe(mayAddSetups)
      expect(
        started.setups.map(({ id, machineProfileId, toolCrib }) => ({
          id,
          machineProfileId,
          toolCrib,
        })),
      ).toEqual([
        { id: 'a-0', ...vacuum },
        { id: 'a-1', ...M1 },
      ])
    }
  })

  it('states a 3+2 setup of the plan with its features from the directions planned', () => {
    const turnedPlan: Array<PlannedSetup> = [
      {
        orientations: [
          { direction: up, features: [{ tag: 'p' }] },
          { direction: side, features: [{ tag: 's' }] },
        ],
      },
    ]
    const started = made(
      apply(
        { kind: 'fromPlan', planned: turnedPlan, assignments: true, idSeed: 'a', madeFrom: NONE },
        with_(),
      ),
    )
    expect(started.setups).toEqual([tilting('a-0', up, ['p', tag('s', side)], { name: 'Setup 1' })])
  })

  it('refuses groups of the plan that come to be one where that passes over a setup of it', () => {
    // Planned from Top and Again, both on m1, nothing from Side between them on m2.
    const aba = {
      setups: [setup3('top', up), setup3('side', side, [], vacuum), setup3('again', up)],
      own: M1,
    }
    const joined: Array<PlannedSetup> = [
      { orientations: [{ direction: up, features: [{ tag: 'a1' }] }], statedSetup: 0 },
      { orientations: [{ direction: up, features: [{ tag: 'b1' }] }], statedSetup: 2 },
    ]
    const fromPlan = (planned: Array<PlannedSetup>, assignments = true): DraftAction => ({
      kind: 'fromPlan',
      planned,
      assignments,
      idSeed: 'a',
      madeFrom: aba,
    })
    expect(refused(apply(fromPlan(joined), with_()))).toEqual({
      kind: 'directionsJoined',
      setup: { id: 'a-0', name: 'Setup 1' },
      other: { id: 'a-1', name: 'Setup 2' },
    })
    expect(refused(apply(fromPlan(joined, false), with_()))).toMatchObject({
      kind: 'directionsJoined',
    })
    // Joined with no direction twice, the groups are one.
    const apart: Array<PlannedSetup> = [
      { orientations: [{ direction: up }], statedSetup: 0 },
      { orientations: [{ direction: down }], statedSetup: 2 },
    ]
    const started = made(apply(fromPlan(apart), with_()))
    expect(setupGroupsOf(started.setups)).toHaveLength(1)
  })

  it('refuses a draft holding setups, and no setups it was made from', () => {
    expect(
      refused(apply({ kind: 'fromPlan', planned, assignments: false, idSeed: 'a', madeFrom })),
    ).toEqual({
      kind: 'notEmpty',
    })
    expect(
      refused(
        apply(
          { kind: 'fromPlan', planned, assignments: false, idSeed: 'a' } as unknown as DraftAction,
          with_(),
        ),
      ),
    ).toEqual({ kind: 'notAnAction' })
  })
})

describe('actionsFor', () => {
  const rulesFor = { ...rules, preparationId: 'a1' }
  // T: a 3+2 setup of its own group held up, stating 'a' from up and 'b' from the side; U, in its
  // group, held to the front.
  const turned = with_(
    ...setups,
    tilting('t', up, ['a', tag('b', side)], { workholding: 'thinAir' }),
    tilting('u', front, [], { workholding: 'thinAir' }),
  )

  it('offers a setup and a frame what fits its level', () => {
    expect(actionsFor(draft, { id: 'top' }, rules)).toEqual([
      'rename',
      'remove',
      'move',
      'moveWithin',
      'setMachine',
      'setToolCrib',
      'setWorkholding',
      'setViseGrip',
      'setProcess',
      'setDirection',
      'addFeatures',
    ])
    // A vise grip only where it is held in a vise.
    expect(actionsFor(draft, { id: 'holes' }, rules)).not.toContain('setViseGrip')
    expect(actionsFor(turned, { id: frameIdOf('t', side) }, rules)).toEqual([
      'remove',
      'moveFeatures',
    ])
    expect(actionsFor(with_(tilting('t', up, ['a'])), { id: frameIdOf('t', up) }, rules)).toEqual([
      'remove',
    ])
    expect(actionsFor(draft, { id: 'gone' }, rules)).toEqual([])
  })

  it('offers a feature what fits its assignment: elsewhere its way, from its way, or let go', () => {
    expect(actionsFor(draft, { feature: 'p', direction: up }, rules)).toEqual([
      'addFeatures',
      'moveFeatures',
      'assignInto',
      'unassign',
    ])
    expect(actionsFor(draft, { feature: 's', direction: side }, rules)).toEqual(['assignFrom'])
    expect(actionsFor(draft, { feature: 'x', direction: up }, rules)).toEqual([
      'addFeatures',
      'assignInto',
      'assignFrom',
    ])
    // A tilting setup reaches the side, with its machine's tilt only.
    expect(actionsFor(turned, { feature: 's', direction: side }, rules)).toEqual([
      'addFeatures',
      'assignInto',
      'assignFrom',
    ])
    expect(actionsFor(turned, { feature: 's', direction: side }, rulesOf(regions))).toEqual([
      'assignFrom',
    ])
  })

  it('offers faces mark done or unmark, as they stand', () => {
    const done = { ...draft, done: [3], doneKernel: 'k1' }
    expect(actionsFor(draft, { faces: [3] }, rules)).toEqual(['markDone'])
    expect(actionsFor(done, { faces: [3, 4] }, rules)).toEqual(['markDone', 'unmarkDone'])
  })

  it('offers the part a setup, Remove all while there are setups, whether Toolpath adds, and threads by region', () => {
    expect(actionsFor(draft, { part: true }, rulesFor)).toEqual([
      'addSetup',
      'remove',
      'setMayAddSetups',
      'setThreads',
    ])
    expect(actionsFor(with_(), { part: true }, rules)).toEqual(['addSetup', 'setMayAddSetups'])
  })

  it('offers only what applyDraftAction carries out', () => {
    const targets: Array<[Draft, ActionTarget]> = [
      [draft, { part: true }],
      [turned, { id: 'top' }],
      [with_(...setups, tilting('t', up, ['a'], { workholding: 'thinAir' })), { id: 't' }],
      [turned, { id: frameIdOf('t', up) }],
      [turned, { id: frameIdOf('t', side) }],
      [draft, { feature: 'p', direction: up }],
      [draft, { feature: 'x', direction: up }],
      [draft, { feature: 's', direction: side }],
      [turned, { feature: 's', direction: side }],
      [{ ...draft, done: [3], doneKernel: 'k1' }, { faces: [3, 4] }],
    ]
    const offered = new Set<DraftActionKind>()
    for (const [from, target] of targets) {
      for (const kind of actionsFor(from, target, rulesFor)) {
        const changes = samplesOf(kind, target, from).some((action) => {
          const result = applyDraftAction(from, action, rulesFor)
          return !('refused' in result) && JSON.stringify(result.draft) !== JSON.stringify(from)
        })
        expect(changes, `${kind} on ${JSON.stringify(target)}`).toBe(true)
        offered.add(kind)
      }
    }
    expect(DRAFT_ACTION_KINDS.filter((kind) => !offered.has(kind))).toEqual([
      'joinSetup',
      'addFrame',
      'setFrameDirection',
      'chooseAssignReading',
      'chooseDoneReading',
      'fromPlan',
      'assignRegions',
      'editFeature',
      'unassignCustom',
      'openRegions',
      'adopt',
      'ignoreRegions',
      'trimmedAsOwn',
    ])
  })
})

describe('applyDraftAction on features', () => {
  it('assigns as the demo assigns: covered assignments let go, faces unmarked', () => {
    const done = { ...draft, done: [5], doneKernel: 'k1' }
    const result = apply({ kind: 'assignInto', tag: 'x', direction: up, setupId: 'top' }, done)
    const expected = assignEdit(done, 'x', { setupId: 'top', direction: up }, rules)
    if ('refused' in expected) {
      throw new Error('expected an assignment')
    }
    expect(result).toEqual({
      draft: { ...done, ...expected.intent },
      facts: { ...NO_FACTS, replaced: ['p'], unmarked: [5] },
    })
  })

  it('refuses an assignment into a setup that does not reach its direction, naming it', () => {
    expect(
      refused(apply({ kind: 'assignInto', tag: 's', direction: side, setupId: 'holes' })),
    ).toEqual({
      kind: 'beyondTilt',
      setup: { id: 'holes', name: 'Holes' },
      direction: side,
    })
    expect(
      refused(apply({ kind: 'assignInto', tag: 's', direction: side, setupId: 'gone' })),
    ).toEqual({
      kind: 'gone',
    })
  })

  it('assigns from a direction no setup reaches into a new setup', () => {
    const result = apply({ kind: 'assignFrom', tag: 's', direction: side, id: 'ns' })
    expect(result).toMatchObject({ facts: { added: true } })
    expect(made(result).setups.at(-1)).toMatchObject({ id: 'ns', features: [tag('s')] })
    expect(refused(apply({ kind: 'assignFrom', tag: 's', direction: side, id: 'top' }))).toEqual({
      kind: 'idTaken',
    })
  })

  it('unassigns wherever the feature is assigned, and changes nothing for one assigned nowhere', () => {
    expect(made(apply({ kind: 'unassign', tag: 'q' })).setups).toEqual(
      unassignFeature(draft.setups, 'bottom', 'q'),
    )
    expect(apply({ kind: 'unassign', tag: 'nowhere' })).toEqual({ draft, facts: NO_FACTS })
  })

  it('marks done faces as Mark done does, letting go of the assignments they cover, and unmarks them', () => {
    const result = apply({ kind: 'markDone', regions: [3] })
    const done = made(result)
    expect(done).toEqual({ ...draft, ...markDoneEdit(draft, [3], rules).intent })
    expect(result).toMatchObject({ facts: { unassigned: [{ tag: 'h', setupId: 'holes' }] } })
    expect(made(apply({ kind: 'unmarkDone', regions: [3] }, done)).done).toEqual([])
  })

  it('removes assigned features as ✕ on assignments does', () => {
    const out = [{ tag: 'h', setupId: 'holes' }]
    expect(made(apply({ kind: 'remove', ids: [], features: out })).setups).toEqual(
      removeFromPlan(draft.setups, { features: out, ids: [] }),
    )
  })

  it('refuses what is not an action instead of throwing', () => {
    const not = { refused: { kind: 'notAnAction' } }
    expect(apply({ kind: 'teleport' } as unknown as DraftAction)).toEqual(not)
    expect(apply({ kind: 'toString' } as unknown as DraftAction)).toEqual(not)
    expect(apply(null as unknown as DraftAction)).toEqual(not)
    expect(apply({ kind: 'markDone' } as unknown as DraftAction)).toEqual(not)
    expect(apply({ kind: 'remove' } as unknown as DraftAction)).toEqual(not)
    expect(apply({ kind: 'addFeatures', setupId: 'top' } as unknown as DraftAction)).toEqual(not)
    expect(apply({ kind: 'moveFeatures', setupId: 'top' } as unknown as DraftAction)).toEqual(not)
    expect(
      apply({
        kind: 'setWorkholding',
        setupId: 'top',
        workholding: 'clamp',
      } as unknown as DraftAction),
    ).toEqual(not)
  })
})

/*
  Each action makes the edit Toolpath's quoting app makes for the same click, with the same result.
*/
describe('the app’s clicks, as actions', () => {
  /** The app’s `pin`: `assignEdit`, a refusal leaving the plan as it was. */
  const appAssign = (plan: Constraints, tag: string, at: Parameters<typeof assignEdit>[2]) => {
    const now = assignEdit(plan, tag, at, rules)
    return 'refused' in now ? plan : now.intent
  }

  /** The app's click on the part in an open frame. */
  const appFrameClick = (plan: Constraints, tag: string, frame: FrameRef) => {
    const inFrame = assignedIn(plan.setups, tag) === frame.setupId
    return toggleAssignment(plan, { tag, direction: frame.direction, inFrame }, frame, rules).intent
  }

  it('assigns in an open frame, and takes out what is assigned there, as a click does', () => {
    const done = { ...draft, done: [5], doneKernel: 'k1' }
    for (const [tag, setupId] of [
      ['x', 'holes'],
      ['h', 'holes'],
      ['p', 'top'],
    ] as const) {
      expect(made(apply({ kind: 'assignInto', tag, direction: up, setupId }, done))).toEqual({
        ...done,
        ...appFrameClick(done, tag, { setupId, direction: up }),
      })
    }
    const again = apply({ kind: 'assignInto', tag: 'h', direction: up, setupId: 'holes' })
    expect(assignedIn(made(again).setups, 'h')).toBeNull()
  })

  it('takes an assignment out of a setup that is held another way since', () => {
    const turned = made(apply({ kind: 'setDirection', setupId: 'holes', direction: side }))
    const result = apply({ kind: 'assignInto', tag: 'h', direction: up, setupId: 'holes' }, turned)
    expect(made(result)).toEqual({
      ...turned,
      ...appAssign(turned, 'h', { setupId: 'holes', direction: up }),
    })
    expect(assignedIn(made(result).setups, 'h')).toBeNull()
  })

  it('assigns from a direction, or lets go of an assignment made that way, as the Feature section does', () => {
    const done = { ...draft, done: [6], doneKernel: 'k1' }
    for (const [tag, direction] of [
      ['q', down],
      ['s', side],
      ['x', up],
    ] as const) {
      expect(made(apply({ kind: 'assignFrom', tag, direction, id: 'ns' }, done))).toEqual({
        ...done,
        ...appAssign(done, tag, { direction, id: 'ns' }),
      })
    }
    const again = apply({ kind: 'assignFrom', tag: 'q', direction: down, id: 'ns' })
    expect(again).toMatchObject({ facts: { added: false } })
    expect(assignedIn(made(again).setups, 'q')).toBeNull()
    expect(apply({ kind: 'assignFrom', tag: 's', direction: side, id: 'ns' }, done)).toMatchObject({
      facts: { added: true, unmarked: [6] },
    })
  })

  /** The app's pick among an assignment click's readings. */
  const appChooseAssign = (
    plan: Constraints,
    saved: Constraints,
    tag: string,
    target: 'assign' | 'add' | 'takeOut',
    reading: string,
    frame: FrameRef,
  ) => {
    const assigned = assignedIn(plan.setups, tag) === frame.setupId
    const clicked =
      target !== 'add' && assigned === (target === 'takeOut')
        ? toggleAssignment(
            plan,
            { tag, direction: frame.direction, inFrame: assigned },
            frame,
            rules,
          ).intent
        : plan
    return chooseReading(clicked, saved, { tag, target }, reading, frame, rules).intent
  }
  const holesUp = { setupId: 'holes', direction: up }

  it('means another reading of an assignment click, its click standing or undone', () => {
    const clicked = made(apply({ kind: 'assignInto', tag: 'x', direction: up, setupId: 'holes' }))
    const pick = {
      kind: 'chooseAssignReading',
      tag: 'x',
      target: 'assign',
      reading: 'p',
      ...holesUp,
    } as const
    for (const plan of [clicked, draft]) {
      expect(made(apply(pick, plan))).toEqual({
        ...plan,
        ...appChooseAssign(plan, draft, 'x', 'assign', 'p', holesUp),
      })
    }
  })

  it('changes nothing where the setup of an assignment click is gone, as the app does', () => {
    const pick = {
      kind: 'chooseAssignReading',
      tag: 'x',
      target: 'assign',
      reading: 'p',
      setupId: 'gone',
      direction: up,
    } as const
    expect(apply(pick)).toEqual({ draft, facts: NO_FACTS })
  })

  it('means another reading of a click that took a feature out, or beside one left in', () => {
    const out = made(apply({ kind: 'assignInto', tag: 'h', direction: up, setupId: 'holes' }))
    for (const reading of ['x', 'h']) {
      const pick = {
        kind: 'chooseAssignReading',
        tag: 'h',
        target: 'takeOut',
        reading,
        ...holesUp,
      } as const
      for (const plan of [out, draft]) {
        expect(made(apply(pick, plan))).toEqual({
          ...plan,
          ...appChooseAssign(plan, draft, 'h', 'takeOut', reading, holesUp),
        })
      }
    }
    const assignedX = made(apply({ kind: 'assignInto', tag: 'x', direction: up, setupId: 'holes' }))
    for (const reading of ['x', 'h']) {
      const pick = {
        kind: 'chooseAssignReading',
        tag: 'x',
        target: 'add',
        reading,
        ...holesUp,
      } as const
      expect(made(apply(pick, assignedX))).toEqual({
        ...assignedX,
        ...appChooseAssign(assignedX, draft, 'x', 'add', reading, holesUp),
      })
    }
  })

  /** The app's pick among a Mark done click's readings. */
  const appChooseDone = (
    plan: Constraints,
    saved: Constraints,
    tag: string,
    click: { tag: string | null; regions: Array<number> },
  ) => {
    const stands = (each: Constraints) => {
      const done = new Set(currentFor(each.done, each.doneKernel, rules.kernel))
      return click.regions.every((region) => done.has(region))
    }
    if (tag === click.tag && stands(plan)) {
      return plan
    }
    const back = stands(plan) ? takeBackDone(plan, saved, click.regions, rules) : plan
    return markDoneEdit(back, rules.regionsOf(tag), rules).intent
  }

  it('means another reading of a Mark done click, its click standing or undone', () => {
    const click = { tag: 'x', regions: [1, 2, 5] }
    const clicked = made(apply({ kind: 'markDone', regions: click.regions }))
    const unstamped = { ...clicked, doneKernel: null }
    const savedMarkingDone = { ...draft, done: [1], doneKernel: 'k1' }
    for (const tag of ['p', 'x']) {
      for (const plan of [clicked, unstamped, draft]) {
        for (const saved of [draft, savedMarkingDone]) {
          const result = apply({ kind: 'chooseDoneReading', tag, click }, plan, saved)
          expect(made(result)).toEqual({ ...plan, ...appChooseDone(plan, saved, tag, click) })
        }
      }
    }
    expect(made(apply({ kind: 'chooseDoneReading', tag: 'x', click }, clicked))).toBe(clicked)
    expect(apply({ kind: 'chooseDoneReading', tag: 'p', click }, draft)).toMatchObject({
      facts: { unassigned: [{ tag: 'p', setupId: 'top' }] },
    })
  })

  it('needs the plan as applied for a pick among readings', () => {
    const pick = {
      kind: 'chooseDoneReading',
      tag: 'p',
      click: { tag: null, regions: [1] },
    } as const
    expect(applyDraftAction(draft, pick, rules)).toEqual({ refused: { kind: 'needsSaved' } })
  })

  const planned: Array<PlannedSetup> = [
    { orientations: [{ direction: up, features: [{ tag: 'p' }] }], rows: [{ tag: 'p' }] },
    { orientations: [{ direction: down }], rows: [{ tag: 'q' }] },
  ]
  /** The ids the action makes. */
  const newIds = (seed: string) => {
    let count = 0
    return () => `${seed}-${count++}`
  }

  it('starts from Toolpath’s plan as Auto setups and Auto plan do, made with the defaults', () => {
    const empty = { ...draft, setups: [], done: [1, 4, 9], doneKernel: 'k1' }
    const bare = apply(
      { kind: 'fromPlan', planned, assignments: false, idSeed: 'a', madeFrom: NONE },
      empty,
    )
    expect(made(bare)).toEqual({
      ...empty,
      setups: setupsFromPlan(planned, newIds('a'), DEFAULTS, NONE),
    })
    const assigned = apply(
      { kind: 'fromPlan', planned, assignments: true, idSeed: 'a', madeFrom: NONE },
      empty,
    )
    const stated = planFromResults(planned, newIds('a'), DEFAULTS, NONE)
    expect(made(assigned)).toEqual({
      ...empty,
      ...unmarkAssigned({ ...empty, setups: stated }, ['p', 'q'], rules).intent,
    })
    expect(assigned).toMatchObject({ facts: { unmarked: [1, 4] } })
    expect(
      apply({ kind: 'fromPlan', planned, assignments: true, idSeed: 'a', madeFrom: NONE }),
    ).toEqual({
      refused: { kind: 'notEmpty' },
    })
  })

  it('unmarks nothing for a trimmed feature it assigns: no done face is its own', () => {
    // c' is what marking done face 9 left of a feature; the rules read its faces through
    // `planFeaturesOf`.
    const trimmedRules = rulesOf({ "c'": [7, 8] })
    const empty: Draft = { ...draft, setups: [], done: [9], doneKernel: 'k1' }
    const trimmed: Array<PlannedSetup> = [
      { orientations: [{ direction: up, features: [{ tag: "c'" }] }], rows: [{ tag: "c'" }] },
    ]
    const assigned = applyDraftAction(
      empty,
      { kind: 'fromPlan', planned: trimmed, assignments: true, idSeed: 'a', madeFrom: NONE },
      trimmedRules,
    )
    expect(made(assigned).done).toEqual([9])
    expect(tagsIn(made(assigned), 'a-0')).toEqual(["c'"])
    expect(assigned).toMatchObject({ facts: { unmarked: [] } })
  })

  describe('a feature the plan cut by region', () => {
    const cut = { featureTag: 't1', featureType: 'profile', regionIdxs: [8, 7] }
    const cutRules = rulesOf({ ...regions, t1: [7, 8] }, { preparationId: 'a1' })
    const planned: Array<PlannedSetup> = [
      { orientations: [{ direction: up, features: [{ tag: 't1' }] }], rows: [{ tag: 't1' }] },
    ]
    const empty: Draft = { ...draft, setups: [], done: [7, 9], doneKernel: 'k1' }
    const fromPlan: DraftAction = {
      kind: 'fromPlan',
      planned,
      assignments: true,
      idSeed: 'a',
      madeFrom: NONE,
      trimmed: [cut],
    }
    const firstFeatures = (from: Constraints) => from.setups[0]?.features

    it('is stated as its setup’s own, its regions and type as cut, in the one edit', () => {
      const result = made(applyDraftAction(empty, fromPlan, cutRules))
      expect(result.done).toEqual([9])
      expect(firstFeatures(result)).toEqual([
        own({ regions: [7, 8], preparationId: 'a1', featureType: 'profile' }),
      ])
    })

    describe('with the checklist’s checks, as the page sends it', () => {
      // The app knows a trimmed tag through the plan's trimmed features; this one reads as cut from
      // -Z. -Z and +Z are analyzed; +X was detected but not analyzed.
      const checks: CheckContext = {
        directions: { analyzed: [up, down], discovered: [up, down, side], pending: false },
        feature: (tag) =>
          tag === 't1' ? { type: 'profile', label: 'Profile', direction: down } : null,
        kernelVersion: null,
      }

      it('checks the plan as stated: a trimmed cut is its setup’s own, so only the unknown tag goes', () => {
        const withGhost: Array<PlannedSetup> = [
          {
            orientations: [{ direction: up, features: [{ tag: 't1' }, { tag: 'ghost' }] }],
            rows: [{ tag: 't1' }, { tag: 'ghost' }],
          },
        ]
        const result = made(
          applyDraftAction(empty, { ...fromPlan, planned: withGhost, checks }, cutRules),
        )
        expect(result.done).toEqual([9])
        expect(firstFeatures(result)).toEqual([
          own({ regions: [7, 8], preparationId: 'a1', featureType: 'profile' }),
        ])
        expect(planChecks({ ...result, kernelVersion: null }, checks)).toEqual([])
      })

      it('keeps the faces of a trimmed cut done when its setup is left out', () => {
        const sideOnly: Array<PlannedSetup> = [
          { orientations: [{ direction: side, features: [{ tag: 't1' }] }], rows: [{ tag: 't1' }] },
        ]
        const result = made(
          applyDraftAction(empty, { ...fromPlan, planned: sideOnly, checks }, cutRules),
        )
        expect(result).toMatchObject({ setups: [], done: [7, 9] })
      })
    })

    it('stays a pin on a part with no preparationId, and is made its setup’s own by `trimmedAsOwn`', () => {
      const pinned = made(
        applyDraftAction(
          empty,
          { kind: 'fromPlan', planned, assignments: true, idSeed: 'a', madeFrom: NONE },
          cutRules,
        ),
      )
      expect(firstFeatures(pinned)).toEqual([tag('t1')])
      const ownMade = made(
        applyDraftAction(pinned, { kind: 'trimmedAsOwn', trimmed: [cut] }, cutRules),
      )
      expect(firstFeatures(ownMade)).toEqual([
        own({ regions: [7, 8], preparationId: 'a1', featureType: 'profile' }),
      ])
      const noPrep = { ...cutRules, preparationId: null }
      expect(
        made(applyDraftAction(pinned, { kind: 'trimmedAsOwn', trimmed: [cut] }, noPrep)),
      ).toEqual(pinned)
    })
  })

  describe('stating nothing the checklist would block', () => {
    const known: Record<string, { type: string; label: string; direction: PlanDirection }> = {
      p: { type: 'pocket', label: 'Pocket', direction: up },
      q: { type: 'hole', label: 'Hole', direction: down },
    }
    const checks: CheckContext = {
      directions: { analyzed: [up, down], discovered: [up, down, side], pending: false },
      feature: (tag) => known[tag] ?? null,
      kernelVersion: null,
    }
    const empty = { ...draft, setups: [], done: [4], doneKernel: 'k1' }
    const blocking = (from: Constraints) =>
      planChecks({ ...from, kernelVersion: null }, checks).filter(
        (check) => check.severity === 'blocking',
      )
    const autoPlan = (planned: Array<PlannedSetup>, withChecks = true) =>
      apply(
        {
          kind: 'fromPlan',
          planned,
          assignments: true,
          idSeed: 'a',
          madeFrom: NONE,
          ...(withChecks ? { checks } : {}),
        },
        empty,
      )

    it('leaves open a feature the part does not have, or one read from another way', () => {
      const planned: Array<PlannedSetup> = [
        {
          orientations: [{ direction: up, features: [{ tag: 'p' }, { tag: 'g1' }, { tag: 'q' }] }],
          rows: [{ tag: 'p' }, { tag: 'g1' }, { tag: 'q' }],
        },
      ]
      expect(blocking(made(autoPlan(planned, false))).map((check) => check.kind)).toEqual([
        'unknownFeature',
        'otherWay',
      ])
      const result = made(autoPlan(planned))
      expect(tagsIn(result, 'a-0')).toEqual(['p'])
      expect(blocking(result)).toEqual([])
    })

    it('changes nothing of a plan the checklist passes', () => {
      expect(autoPlan(planned)).toEqual(autoPlan(planned, false))
    })

    it('drops the later of two setups a setup left out joins, leaving its features open', () => {
      const upOnly: CheckContext = {
        ...checks,
        directions: { analyzed: [up], discovered: [up, down], pending: false },
        feature: (tag) =>
          tag === 'r' ? { type: 'pocket', label: 'Pocket', direction: up } : (known[tag] ?? null),
      }
      const planned: Array<PlannedSetup> = [
        {
          orientations: [{ direction: up, features: [{ tag: 'p' }] }],
          workholding: 'syntheticVise',
        },
        {
          orientations: [{ direction: down, features: [{ tag: 'q' }] }],
          workholding: 'vacuumTable',
        },
        {
          orientations: [{ direction: up, features: [{ tag: 'r' }] }],
          workholding: 'syntheticVise',
        },
      ]
      const result = made(
        apply(
          {
            kind: 'fromPlan',
            planned,
            assignments: true,
            idSeed: 'a',
            madeFrom: NONE,
            checks: upOnly,
          },
          empty,
        ),
      )
      expect(result.setups.map((setup) => [setup.direction, setup.features])).toEqual([
        [up, [tag('p')]],
      ])
    })

    it('leaves out a setup held in a direction not analyzed, and opens what it held', () => {
      const planned: Array<PlannedSetup> = [
        { orientations: [{ direction: up, features: [{ tag: 'p' }] }], rows: [{ tag: 'p' }] },
        { orientations: [{ direction: side, features: [{ tag: 'q' }] }], rows: [{ tag: 'q' }] },
      ]
      const result = made(autoPlan(planned))
      expect(result.setups.map((setup) => setup.direction)).toEqual([up])
      expect(blocking(result)).toEqual([])
    })

    it('opens a tilt not analyzed, keeping the setup', () => {
      const planned: Array<PlannedSetup> = [
        {
          orientations: [
            { direction: up, features: [{ tag: 'p' }] },
            { direction: side, features: [{ tag: 's' }] },
          ],
        },
      ]
      const result = made(autoPlan(planned))
      expect(result.setups).toEqual([tilting('a-0', up, ['p'], { name: 'Setup 1' })])
    })
  })
})

describe('features Toolpath plans no pass for', () => {
  // 's' is assigned nowhere and 'p' is assigned in Top; Toolpath plans no pass for either.
  const noPass = new Set(['s', 'p'])
  const strict: PlanRules = { ...rules, unplannable: (tag) => noPass.has(tag) }
  const applyStrict = (action: DraftAction, from: Draft = draft) =>
    applyDraftAction(from, action, strict, draft)
  const NO_TOOL = { kind: 'noTool' }

  it('refuses every way of assigning one anew', () => {
    const assignments: Array<DraftAction> = [
      { kind: 'assignInto', tag: 's', direction: up, setupId: 'holes' },
      { kind: 'assignFrom', tag: 's', direction: up, id: 'ns' },
      { kind: 'assignFrom', tag: 's', direction: side, id: 'ns' },
      { kind: 'addFeatures', setupId: 'holes', features: [tag('s')] },
    ]
    for (const assignment of assignments) {
      expect(applyStrict(assignment)).toEqual({ refused: NO_TOOL })
      expect('draft' in apply(assignment)).toBe(true)
    }
  })

  it('refuses a pick among a click’s readings that assigns one', () => {
    const clicked = made(apply({ kind: 'assignInto', tag: 'x', direction: up, setupId: 'holes' }))
    const pick = {
      kind: 'chooseAssignReading',
      tag: 'x',
      target: 'assign',
      reading: 's',
      setupId: 'holes',
      direction: up,
    } as const
    expect(applyStrict(pick, clicked)).toEqual({ refused: NO_TOOL })
  })

  it('lets one assigned already be taken out, let go or moved', () => {
    const takenOut = made(
      applyStrict({ kind: 'assignInto', tag: 'p', direction: up, setupId: 'top' }),
    )
    expect(assignedIn(takenOut.setups, 'p')).toBeNull()
    expect(assignedIn(made(applyStrict({ kind: 'unassign', tag: 'p' })).setups, 'p')).toBeNull()
    const moved = made(
      applyStrict({
        kind: 'moveFeatures',
        features: [{ setupId: 'top', feature: { tag: 'p' } }],
        setupId: 'holes',
      }),
    )
    expect(assignedIn(moved.setups, 'p')).toBe('holes')
  })

  it('offers no assignment of one assigned nowhere, and the rest as before', () => {
    expect(actionsFor(draft, { feature: 's', direction: up }, strict)).toEqual([])
    const assigned = { feature: 'p', direction: up }
    expect(actionsFor(draft, assigned, strict)).toEqual(actionsFor(draft, assigned, rules))
  })
})
