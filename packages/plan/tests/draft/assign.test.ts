import { describe, expect, it } from 'vitest'
import {
  tagsOf,
  unassignFeature,
  type Constraints,
  type DraftSetup,
} from '../../src/draft/constraints'
import {
  chooseReading,
  toggleAssignment,
  assignEdit,
  takeBack,
  replacedBy,
  unmarkAssigned,
  withAssignment,
  type AssignContext,
} from '../../src/draft/assign'
import { down, rulesOf, setup3, side, tag, tilting, up } from './build'

/** Top and Bottom, with these features assigned in each. */
const two = (top: Array<string>, bottom: Array<string>): Array<DraftSetup> => [
  setup3('top', up, top, { name: 'Top' }),
  setup3('bottom', down, bottom, { name: 'Bottom' }),
]
/** Each setup's tags, in order. */
const featuresOf = (setups: ReadonlyArray<DraftSetup>) => setups.map(tagsOf)

// 'p' is assigned in Top; 'q' in Bottom.
const setups = two(['p'], ['q'])

describe('replacedBy', () => {
  // 'x' reads p's faces and more from another way; 'w' shares only one of q's faces.
  const regions: Record<string, Array<number>> = { p: [1, 2], q: [3, 4], x: [1, 2, 5], w: [4, 6] }
  const regionsOf = (tag: string) => regions[tag] ?? []

  it('names the assignments whose every face the new assignment covers, wherever they are', () => {
    expect(replacedBy(setups, 'x', regionsOf)).toEqual([{ setupId: 'top', tag: 'p' }])
  })

  it('keeps an assignment it only overlaps, and never names the feature itself', () => {
    expect(replacedBy(setups, 'w', regionsOf)).toEqual([])
    expect(replacedBy(setups, 'p', regionsOf)).toEqual([])
  })
})

describe('assignEdit', () => {
  const top = (features: Array<string> = []) => [setup3('top', up, features)]
  const context: AssignContext = rulesOf({ a: [1, 2], b: [1, 2, 3], c: [3, 4] })
  const id = 'n'

  it('assigns into the setup held its way, its done faces no longer done', () => {
    expect(
      assignEdit(
        { mayAddSetups: false, setups: top(), done: [1, 7], doneKernel: 'k1' },
        'a',
        { direction: up, id },
        context,
      ),
    ).toEqual({
      intent: { mayAddSetups: false, setups: top(['a']), done: [7], doneKernel: 'k1' },
      setupId: 'top',
      added: false,
      unassigned: false,
      replaced: [],
      unmarked: [1],
    })
  })

  it('adds a setup for a direction none reaches', () => {
    const result = assignEdit(
      { mayAddSetups: false, setups: top(), done: [], doneKernel: null },
      'a',
      { direction: side, id },
      context,
    )
    expect(result).toMatchObject({ setupId: 'n', added: true, unassigned: false, replaced: [] })
    expect('intent' in result && featuresOf(result.intent.setups)).toEqual([[], ['a']])
  })

  it('replaces the assignments it covers, keeps one it only overlaps, and unassigns an assignment assigned again', () => {
    const plan = { mayAddSetups: false, setups: top(['a', 'c']), done: [], doneKernel: null }
    expect(assignEdit(plan, 'b', { setupId: 'top', direction: up }, context)).toEqual({
      intent: { mayAddSetups: false, setups: top(['c', 'b']), done: [], doneKernel: null },
      setupId: 'top',
      added: false,
      unassigned: false,
      replaced: ['a'],
      unmarked: [],
    })
    expect(assignEdit(plan, 'a', { setupId: 'top', direction: up }, context)).toEqual({
      intent: { mayAddSetups: false, setups: top(['c']), done: [], doneKernel: null },
      setupId: 'top',
      added: false,
      unassigned: true,
      replaced: [],
      unmarked: [],
    })
  })
})

describe('withAssignment', () => {
  it('assigns several at once, none replacing another added with it', () => {
    const plan = {
      mayAddSetups: false,
      setups: [setup3('top', up, ['a'])],
      done: [],
      doneKernel: null,
    }
    const added = [setup3('top', up, ['a', 'b', 'c'])]
    const rules = rulesOf({ a: [1], b: [1, 2], c: [1, 2, 3] })
    expect(withAssignment(plan, ['b', 'c'], added, rules)).toMatchObject({
      intent: { setups: [setup3('top', up, ['b', 'c'])] },
      replaced: ['a'],
    })
  })

  it('ends features added as assignEdit does: covered assignments replaced, its faces unmarked', () => {
    const plan = {
      mayAddSetups: false,
      setups: [setup3('top', up, ['a'])],
      done: [1, 7],
      doneKernel: 'k1',
    }
    const dropped = [setup3('top', up, ['a', 'b'])]
    expect(withAssignment(plan, ['b'], dropped, rulesOf({ a: [1, 2], b: [1, 2, 3] }))).toEqual({
      intent: {
        mayAddSetups: false,
        setups: [setup3('top', up, ['b'])],
        done: [7],
        doneKernel: 'k1',
      },
      replaced: ['a'],
      unmarked: [1],
    })
  })
})

describe('unmarkAssigned', () => {
  const context = rulesOf({ a: [1, 2], b: [2, 3] })

  it('lets go every done face of the features assigned, and names them', () => {
    expect(
      unmarkAssigned(
        { mayAddSetups: false, setups, done: [2, 3, 9], doneKernel: 'k1' },
        ['a', 'b'],
        context,
      ),
    ).toEqual({
      intent: { mayAddSetups: false, setups, done: [9], doneKernel: 'k1' },
      unmarked: [2, 3],
    })
  })

  it('leaves the plan as it is where none of their faces is done', () => {
    const plan = { mayAddSetups: false, setups, done: [9], doneKernel: 'k1' }
    expect(unmarkAssigned(plan, ['a'], context)).toEqual({ intent: plan, unmarked: [] })
  })
})

describe('chooseReading of a reading from another direction', () => {
  it('states the reading picked in a frame from the direction it is read from', () => {
    const plan: Constraints = {
      mayAddSetups: false,
      setups: [tilting('t', up, ['p'])],
      done: [],
      doneKernel: null,
    }
    const context = rulesOf({ p: [1], s: [1] }, { directionOf: (tag) => (tag === 's' ? side : up) })
    const chosen = chooseReading(
      plan,
      plan,
      { tag: 'p', target: 'add' },
      's',
      { setupId: 't', direction: up },
      context,
    )
    expect(chosen.intent.setups[0]!.features).toEqual([tag('s', side)])
  })
})

describe('toggleAssignment and chooseReading', () => {
  const context = rulesOf({ p: [1, 2], q: [3, 4], r: [1] })
  const saved: Constraints = { mayAddSetups: false, setups, done: [], doneKernel: null }
  const top = { setupId: 'top', direction: up }
  const click = (plan: typeof saved, tag: string, inFrame = false) =>
    toggleAssignment(plan, { tag, direction: up, inFrame }, top, context)

  it('assigns what is not in the frame, and unassigns what is', () => {
    const { intent, unmarked } = click(saved, 'r')
    expect(unmarked).toEqual([])
    expect(featuresOf(intent.setups)[0]).toEqual(['p', 'r'])
    expect(click(intent, 'r', true)).toEqual({ intent: saved, unmarked: [] })
  })

  it('chooses on an assignment’s line: itself changes nothing; another is assigned in its place', () => {
    // q, assigned in Bottom as saved, is clicked here: assigned in Top.
    const { intent } = click(saved, 'q')
    const assigned = { tag: 'q', target: 'assign' as const }
    expect(chooseReading(intent, saved, assigned, 'q', top, context)).toEqual({
      intent,
      chosen: ['q'],
    })
    // Another chosen in its place: q goes as a click takes it out — unassigned, in no setup.
    const swapped = chooseReading(intent, saved, assigned, 'r', top, context)
    expect(featuresOf(swapped.intent.setups)).toEqual([['p', 'r'], []])
    expect(swapped.chosen).toEqual(['r'])
  })

  it('assigns another beside a feature a click left in the frame, as any assignment: replacing what it covers', () => {
    const line = { tag: 'p', target: 'add' as const }
    const added = chooseReading(saved, saved, line, 'r', top, context)
    expect(featuresOf(added.intent.setups)).toEqual([['p', 'r'], ['q']])
    expect(chooseReading(saved, saved, line, 'p', top, context).intent).toBe(saved)
    // r in Top, p chosen: p covers every face of r's, and replaces it.
    const inner = { ...saved, setups: two(['r'], ['q']) }
    const covering = chooseReading(inner, inner, { tag: 'r', target: 'add' }, 'p', top, context)
    expect(featuresOf(covering.intent.setups)).toEqual([['p'], ['q']])
  })

  it('takes another out in place of a feature taken out, putting that one back; never assigns', () => {
    const both = { mayAddSetups: false, setups: two(['p', 'r'], ['q']), done: [], doneKernel: null }
    const out = click(both, 'p', true).intent
    expect(featuresOf(out.setups)[0]).toEqual(['r'])
    const line = { tag: 'p', target: 'takeOut' as const }
    const instead = chooseReading(out, both, line, 'r', top, context)
    expect(featuresOf(instead.intent.setups)).toEqual([['p'], ['q']])
    expect(instead.chosen).toEqual(['r'])
    expect(chooseReading(out, both, line, 'p', top, context).intent).toBe(out)
    expect(featuresOf(chooseReading(out, both, line, 'q', top, context).intent.setups)).toEqual([
      ['p'],
      ['q'],
    ])
  })

  it('names an assignment’s faces no longer done, and puts them back where another is chosen', () => {
    const markingDone = { ...saved, done: [1, 2], doneKernel: 'k1' }
    const { intent, unmarked } = click(markingDone, 'r')
    expect(unmarked).toEqual([1])
    expect(intent.done).toEqual([2])
    // q is chosen in r's place: r's face is done again as saved, and q's faces are not done.
    const swapped = chooseReading(
      intent,
      markingDone,
      { tag: 'r', target: 'assign' },
      'q',
      top,
      context,
    )
    expect(swapped.intent.done).toEqual([1, 2])
    expect(featuresOf(swapped.intent.setups)[0]).toEqual(['p', 'q'])
  })
})

describe('takeBack', () => {
  const context = rulesOf({ p: [1, 2], x: [1, 2, 5], q: [3, 4] })
  const saved = { mayAddSetups: false, setups, done: [5, 7], doneKernel: 'k1' }

  it('puts back an assignment and the assignments it replaced; other edits, and done faces, stand', () => {
    const assigned = assignEdit(saved, 'x', { setupId: 'bottom', direction: down }, context)
    if ('refused' in assigned) {
      throw new Error(assigned.refused.kind)
    }
    // x replaced p in Top; then q was taken out too, and a face done.
    expect(assigned.replaced).toEqual(['p'])
    const later = {
      mayAddSetups: false,
      setups: unassignFeature(assigned.intent.setups, 'bottom', 'q'),
      done: [5, 7, 9],
      doneKernel: 'k1',
    }
    expect(takeBack(later, saved, 'x', context)).toEqual({
      mayAddSetups: false,
      setups: two(['p'], []),
      done: [5, 7, 9],
      doneKernel: 'k1',
    })
  })

  it('puts back the assignments an assignment moved from another setup replaced', () => {
    const before = { ...saved, setups: two(['p'], ['x']) }
    const moved = assignEdit(before, 'x', { setupId: 'top', direction: up }, context)
    if ('refused' in moved) {
      throw new Error(moved.refused.kind)
    }
    expect(moved.replaced).toEqual(['p'])
    expect(takeBack(moved.intent, before, 'x', context).setups).toEqual(two(['p'], ['x']))
  })

  it('puts back only a feature taken out, not the assignments its faces cover', () => {
    const asSaved = { mayAddSetups: false, setups: two(['p'], ['x']), done: [], doneKernel: null }
    const plan = {
      ...asSaved,
      setups: unassignFeature(unassignFeature(asSaved.setups, 'top', 'p'), 'bottom', 'x'),
    }
    expect(featuresOf(takeBack(plan, asSaved, 'x', context).setups)).toEqual([[], ['x']])
  })
})
