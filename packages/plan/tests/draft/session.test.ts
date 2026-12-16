import { describe, expect, it } from 'vitest'
import type { Constraints, DraftAction } from '../../src'
import { rulesOf, setup3 } from './build'
import {
  canRedo,
  canUndo,
  UNDO_LIMIT,
  hasEdits,
  nextSession,
  startSession,
  type PlanSession,
  type SessionEvent,
  type SessionRules,
} from '../../src/draft/session'

const up = { x: 0, y: 0, z: 1 }
const down = { x: 0, y: 0, z: -1 }

/** An app's draft: the constraints, and a field of its own held with them. */
interface Draft extends Constraints {
  machine: string | null
  stock: number | null
}

const applied: Draft = {
  mayAddSetups: false,
  setups: [],
  done: [],
  doneKernel: null,
  machine: null,
  stock: null,
}

const rules: SessionRules<Draft> = { ...rulesOf(), regionsOf: () => [1, 2] }

const setup = (id: string, features: Array<string> = []) =>
  setup3(id, id === 'bottom' ? down : up, features)

/** A setup added held in `direction`. */
const addSetup = (direction: typeof up, id: string): DraftAction => ({
  kind: 'addSetup',
  direction,
  id,
})

/** Every event in turn, from a session on `saved`. */
const run = (
  events: ReadonlyArray<SessionEvent<Draft>>,
  saved: Draft = applied,
  with_: SessionRules<Draft> = rules,
): PlanSession<Draft> =>
  events.reduce((now, event) => nextSession(now, event, with_), startSession(saved))

const addTop: SessionEvent<Draft> = {
  type: 'action',
  action: addSetup(up, 'top'),
}
const addBottom: SessionEvent<Draft> = {
  type: 'action',
  action: addSetup(down, 'bottom'),
}
const machine = (id: string | null, coalesce?: string): SessionEvent<Draft> => ({
  type: 'editFields',
  change: () => ({ machine: id }),
  coalesce,
})
const stock = (size: number | null, coalesce?: string): SessionEvent<Draft> => ({
  type: 'editFields',
  change: () => ({ stock: size }),
  coalesce,
})
const ids = (session: PlanSession<Draft>) => session.draft.setups.map((setup) => setup.id)

describe('nextSession', () => {
  it('starts on the draft as applied, or on edits kept from before a reload', () => {
    expect(hasEdits(startSession(applied))).toBe(false)
    const kept = startSession(applied, { draft: { ...applied, machine: 'mill' } })
    expect(hasEdits(kept)).toBe(true)
    // Kept edits are edits, but there is nothing to undo.
    expect(canUndo(kept)).toBe(false)
  })

  it('builds each edit on the one before, one step each, and saves none', () => {
    const session = run([addTop, addBottom])
    expect(ids(session)).toEqual(['top', 'bottom'])
    expect(session.past.map((draft) => draft.setups.length)).toEqual([0, 1])
    expect(session.saved).toBe(applied)
    expect(hasEdits(session)).toBe(true)
  })

  it('walks back and forth with Undo and Redo, and a new edit drops what Redo had', () => {
    const back = run([addTop, addBottom, { type: 'undo' }])
    expect(ids(back)).toEqual(['top'])
    expect(canRedo(back)).toBe(true)
    expect(ids(nextSession(back, { type: 'redo' }, rules))).toEqual(['top', 'bottom'])
    const other = nextSession(back, machine('mill'), rules)
    expect(canRedo(other)).toBe(false)
    expect(ids(other)).toEqual(['top'])
  })

  it('answers the same session where an event changes nothing', () => {
    const start = startSession(applied)
    expect(nextSession(start, { type: 'undo' }, rules)).toBe(start)
    expect(nextSession(start, { type: 'redo' }, rules)).toBe(start)
    expect(nextSession(start, { type: 'discard' }, rules)).toBe(start)
    expect(nextSession(start, machine(null), rules)).toBe(start)
    expect(nextSession(start, { type: 'nothing' } as unknown as SessionEvent<Draft>, rules)).toBe(
      start,
    )
  })

  it('says why an action was refused, and changes no draft', () => {
    const twice = run([addTop, { type: 'action', action: addSetup(up, 'again') }])
    expect(twice.refused?.kind).toBe('directionTaken')
    expect(ids(twice)).toEqual(['top'])
    expect(twice.past).toHaveLength(1)
    // The next event clears it.
    expect(nextSession(twice, { type: 'undo' }, rules).refused).toBeNull()
  })

  it('keeps the last action’s facts until the next event', () => {
    const session = run([
      addTop,
      { type: 'action', action: { kind: 'setMayAddSetups', mayAddSetups: true } },
    ])
    expect(session.facts).toMatchObject({ replaced: [], unmarked: [], added: false })
    expect(nextSession(session, machine('mill'), rules).facts).toBeNull()
  })

  it('puts the plan back as applied on Discard: one step, which Undo takes back', () => {
    const discarded = run([addTop, addBottom, machine('mill'), { type: 'discard' }])
    expect(discarded.draft).toBe(applied)
    expect(hasEdits(discarded)).toBe(false)
    expect(canRedo(discarded)).toBe(false)
    const undone = nextSession(discarded, { type: 'undo' }, rules)
    expect(ids(undone)).toEqual(['top', 'bottom'])
    expect(undone.draft.machine).toBe('mill')
  })

  it('holds the app’s own fields with the constraints, one history for both', () => {
    const session = run([machine('mill'), addTop, { type: 'undo' }])
    expect(ids(session)).toEqual([])
    expect(session.draft.machine).toBe('mill')
    expect(run([machine('mill'), addTop, { type: 'undo' }, { type: 'undo' }]).draft).toBe(applied)
  })

  describe('a run of edits joined as one step', () => {
    it('joins edits with the same key, and the next run is a step of its own', () => {
      const joined = run([machine('mill'), stock(60, 'stock-1'), stock(70, 'stock-1')])
      expect(joined.draft.stock).toBe(70)
      const undone = nextSession(joined, { type: 'undo' }, rules)
      expect(undone.draft).toMatchObject({ machine: 'mill', stock: null })
      const next = [
        { type: 'redo' as const },
        stock(80, 'stock-2'),
        { type: 'undo' as const },
      ].reduce((now, event: SessionEvent<Draft>) => nextSession(now, event, rules), undone)
      expect(next.draft.stock).toBe(70)
    })

    it('takes the step off where a run goes back to where it started', () => {
      const back = run([stock(60, 'stock-1'), stock(null, 'stock-1')])
      expect(hasEdits(back)).toBe(false)
      expect(canUndo(back)).toBe(false)
      expect(canUndo(nextSession(back, stock(70, 'stock-1'), rules))).toBe(true)
    })

    it('ends at any other edit, Undo or Redo', () => {
      const broken = run([stock(60, 'stock-1'), addTop, stock(70, 'stock-1')])
      expect(broken.past).toHaveLength(3)
      const undone = run([stock(60, 'stock-1'), { type: 'undo' }, stock(70, 'stock-1')])
      expect(undone.past).toHaveLength(1)
      const redone = run([
        stock(60, 'stock-1'),
        addTop,
        { type: 'undo' },
        { type: 'redo' },
        stock(70, 'stock-1'),
      ])
      expect(redone.past).toHaveLength(3)
    })

    it('starts again after an Apply, though the editor stays open', () => {
      const first = run([stock(60, 'stock-1')])
      const sent = nextSession(first, { type: 'saved', sent: first.draft }, rules)
      const after = nextSession(sent, stock(70, 'stock-1'), rules)
      expect(nextSession(after, { type: 'undo' }, rules).draft.stock).toBe(60)
    })
  })

  it('keeps no more than UNDO_LIMIT steps by default', () => {
    const events = Array.from({ length: UNDO_LIMIT + 5 }, (_, n) => stock(n + 1))
    const session = run(events)
    expect(session.past).toHaveLength(UNDO_LIMIT)
    expect(session.past[0]?.stock).toBe(5)
  })

  it('keeps no more steps than the app’s undoLimit, and none with 0', () => {
    const events = [stock(1), stock(2), stock(3)]
    expect(run(events, applied, { ...rules, undoLimit: 2 }).past.map((d) => d.stock)).toEqual([
      1, 2,
    ])
    expect(run(events, applied, { ...rules, undoLimit: 0 }).past).toEqual([])
  })

  it('takes Apply as the plan applied, keeping an edit made while it saved', () => {
    const sending = run([addTop])
    const sent = sending.draft
    const meanwhile = nextSession(sending, machine('mill'), rules)
    const done = nextSession(meanwhile, { type: 'saved', sent }, rules)
    expect(done.saved).toBe(sent)
    expect(done.draft.machine).toBe('mill')
    expect(hasEdits(done)).toBe(true)
    expect(hasEdits(nextSession(sending, { type: 'saved', sent }, rules))).toBe(false)
  })

  describe('the plan read again', () => {
    const elsewhere: Draft = { ...applied, done: [5], doneKernel: 'k1', machine: 'lathe' }

    it('follows it where there are no edits', () => {
      const session = run([{ type: 'reloaded', saved: elsewhere }])
      expect(session.draft).toBe(elsewhere)
      expect(hasEdits(session)).toBe(false)
    })

    it('keeps the edits, and takes the fields not edited here from it', () => {
      const session = run([addTop, stock(60), { type: 'reloaded', saved: elsewhere }])
      expect(ids(session)).toEqual(['top'])
      expect(session.draft).toMatchObject({ stock: 60, machine: 'lathe', done: [] })
      expect(session.saved).toBe(elsewhere)
      expect(canUndo(session)).toBe(true)
    })

    it('keeps a field edited here, though the plan read has another', () => {
      const session = run([machine('mill'), { type: 'reloaded', saved: elsewhere }])
      expect(session.draft.machine).toBe('mill')
    })

    it('rebases as the app says, where it says', () => {
      const keepAll: SessionRules<Draft> = { ...rules, rebase: (edited) => edited }
      const session = run([stock(60), { type: 'reloaded', saved: elsewhere }], applied, keepAll)
      expect(session.draft.machine).toBeNull()
    })
  })

  it('counts a reorder of a setup’s features as an edit, but not the same setup with its keys reordered', () => {
    const saved: Draft = { ...applied, setups: [setup('top', ['a', 'b'])] }
    const { features: _features, ...rest } = setup('top')
    const rebuilt = (features: Array<{ tag: string }>) => ({
      ...saved,
      setups: [{ features, ...rest }],
    })
    expect(hasEdits(startSession(saved, { draft: rebuilt([{ tag: 'a' }, { tag: 'b' }]) }))).toBe(
      false,
    )
    expect(hasEdits(startSession(saved, { draft: rebuilt([{ tag: 'b' }, { tag: 'a' }]) }))).toBe(
      true,
    )
  })

  it('changes no constraints through an edit: those take an action', () => {
    const sneaky: SessionEvent<Draft> = {
      type: 'editFields',
      change: (draft) => ({
        ...draft,
        setups: [setup('top')],
        done: [1],
        machine: 'mill',
      }),
    }
    const session = run([sneaky])
    expect(session.draft).toEqual({ ...applied, machine: 'mill' })
    expect(
      run([{ type: 'editFields', change: (draft) => ({ ...draft, setups: [setup('top')] }) }]).past,
    ).toHaveLength(0)
  })

  it('says what the last action did beyond the draft, until the next event', () => {
    const done: Draft = {
      ...applied,
      setups: [setup('top', ['f1'])],
      done: [1, 2],
      doneKernel: 'k1',
    }
    const session = run([{ type: 'action', action: { kind: 'unmarkDone', regions: [1] } }], done)
    expect(session.facts).toMatchObject({ unmarked: [1] })
    expect(nextSession(session, { type: 'undo' }, rules).facts).toBeNull()
  })

  it('compares drafts as the app says, where it says', () => {
    const machineBlind: SessionRules<Draft> = {
      ...rules,
      isSame: (a, b) => a.setups.length === b.setups.length,
    }
    const session = run([machine('mill')], applied, machineBlind)
    expect(session.past).toHaveLength(0)
    expect(hasEdits(session, machineBlind)).toBe(false)
  })

  it('carries out a plan action as applyDraftAction does', () => {
    const session = run([
      addTop,
      {
        type: 'action',
        action: {
          kind: 'assignFrom',
          tag: 'f1',
          direction: up,
          id: 'ns',
        },
      },
    ])
    expect(session.draft.setups[0]?.features).toEqual([{ tag: 'f1' }])
  })

  describe('a plan that can’t be changed', () => {
    const locked: SessionRules<Draft> = { ...rules, locked: true }

    it('takes no edit, Undo, Redo or Discard, and says Undo and Redo can’t', () => {
      const edited = run([addTop, addBottom, { type: 'undo' }])
      for (const event of [
        addTop,
        machine('mill'),
        { type: 'undo' },
        { type: 'redo' },
        { type: 'discard' },
      ] as const) {
        expect(nextSession(edited, event, locked)).toBe(edited)
      }
      expect(canUndo(edited)).toBe(true)
      expect(canUndo(edited, locked)).toBe(false)
      expect(canRedo(edited, locked)).toBe(false)
    })

    it('still takes the plan as applied, read again', () => {
      const elsewhere = { ...applied, machine: 'lathe' }
      const session = nextSession(
        startSession(applied),
        { type: 'reloaded', saved: elsewhere },
        locked,
      )
      expect(session.draft).toBe(elsewhere)
    })
  })

  describe('save versions', () => {
    it('takes no plan read older than the one applied: a read answered after an Apply moved on', () => {
      const start = startSession(applied, { version: 5 })
      const editing = nextSession(start, addTop, rules)
      const sent = editing.draft
      const done = nextSession(editing, { type: 'saved', sent, version: 6 }, rules)
      expect(done.version).toBe(6)
      const late = { ...applied, done: [9], doneKernel: 'k1' }
      const after = nextSession(done, { type: 'reloaded', saved: late, version: 5 }, rules)
      expect(after.saved).toBe(sent)
      expect(hasEdits(after)).toBe(false)
      const newer = nextSession(done, { type: 'reloaded', saved: late, version: 7 }, rules)
      expect(newer.saved).toBe(late)
      expect(newer.version).toBe(7)
    })

    it('takes no Apply older than the one applied: a save answered after a later one landed', () => {
      const start = startSession(applied, { version: 5 })
      const first = nextSession(start, addTop, rules)
      const second = nextSession(first, addBottom, rules)
      const landed = nextSession(second, { type: 'saved', sent: second.draft, version: 7 }, rules)
      const late = nextSession(landed, { type: 'saved', sent: first.draft, version: 6 }, rules)
      expect(late.saved).toBe(second.draft)
      expect(late.version).toBe(7)
      expect(hasEdits(late)).toBe(false)
    })

    it('takes every read where the app counts no versions', () => {
      const late = { ...applied, machine: 'lathe' }
      expect(run([{ type: 'reloaded', saved: late }]).version).toBeNull()
      expect(run([{ type: 'reloaded', saved: late }]).saved).toBe(late)
    })
  })
})
