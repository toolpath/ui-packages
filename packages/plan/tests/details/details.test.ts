import { describe, expect, it, vi } from 'vitest'

import type { EnginePlan } from '../../src/results/plan'
import {
  planDetails,
  type PartAnalysis,
  type PlanDetailsInputs,
  type PlanDetailsPart,
} from '../../src/details/details'
import { frameIdOf, type Constraints } from '../../src/draft/constraints'
import { trimmedFeature } from '../trimmed-feature'
import { setup3, tag, tilting } from '../draft/build'

const up = { x: 0, y: 0, z: 1 }
const side = { x: 1, y: 0, z: 0 }

const part = (): PlanDetailsPart => ({
  directionIndex: (direction) => (direction.z === 1 ? 0 : -1),
  featureLabel: (tag) => `Pocket ${tag}`,
  feature: vi.fn((tag: string) => ({ type: 'pocket', label: `Pocket ${tag}`, direction: up })),
})

/** One setup, Top, facing up, with `a` assigned in it, and face 3 done under kernel k1. */
const constraints: Constraints = {
  mayAddSetups: false,
  setups: [setup3('s1', up, ['a'], { name: 'Top' })],
  done: [3],
  doneKernel: 'k1',
}

/** Toolpath's plan: one setup facing up, planned from Top's, cutting `a`. */
const plan: EnginePlan = {
  planId: 'plan-1',
  jobId: null,
  level: 'toolpathed',
  kernelVersion: 'k1',
  issues: [],
  setups: [
    {
      idx: 0,
      direction: up,
      statedSetup: 0,
      unmachined: [],
      actions: [{ idx: 0, toolName: 'Flat', featureTags: ['a'] }],
    },
  ],
  setupPlan: null,
  trimmedFeatures: [],
}

/** Face 1 is `a`'s, face 2 is `b`'s, face 3 is no feature's. Read by kernel k1, facing up. */
const analysis: PartAnalysis = {
  regions: [
    { idx: 1, area: 30 },
    { idx: 2, area: 20 },
    { idx: 3, area: 10 },
  ],
  features: [
    { tag: 'a', featureType: 'pocket', regionIdxs: [1] },
    { tag: 'b', featureType: 'pocket', regionIdxs: [2] },
  ],
  kernelVersion: 'k1',
  directions: { analyzed: [up], discovered: [up, side], pending: false },
}

const inputs = (overrides: Partial<PlanDetailsInputs> = {}): PlanDetailsInputs => ({
  draft: { ...constraints, kernelVersion: 'k1' },
  saved: { ...constraints, changed: false },
  plan,
  part: part(),
  analysis,
  planIsOfSaved: true,
  ...overrides,
})

const regions = (faces: ReadonlyArray<{ region: number }> | undefined) =>
  faces?.map((face) => face.region)

describe('planDetails: the constraints', () => {
  it('lays out the draft, and reads each face as assigned, done or open', () => {
    const { constraints } = planDetails(inputs())
    expect(constraints.setups.map((setup) => setup.name)).toEqual(['Top'])
    expect(constraints.views.map((view) => view.id)).toEqual(['s1'])
    expect(regions(constraints.coverage?.faces.assigned)).toEqual([1])
    expect(regions(constraints.coverage?.faces.open)).toEqual([2])
    expect(constraints.done).toEqual([3])
    expect(constraints.counts).toEqual({ assigned: 1, done: 1, open: 1 })
  })

  it('gives the features assigned, by tag in lower case, in every setup', () => {
    const nested = {
      ...constraints,
      setups: [tilting('s1', up, ['A', tag('b', side)])],
      kernelVersion: 'k1',
    }
    expect([...planDetails(inputs({ draft: nested })).constraints.assigned]).toEqual(['a', 'b'])
    expect(planDetails(inputs({ draft: null })).constraints.assigned.size).toBe(0)
  })

  it('lets go of faces done under another kernel', () => {
    const { constraints } = planDetails(inputs({ analysis: { ...analysis, kernelVersion: 'k2' } }))
    expect(constraints.done).toEqual([])
    expect(constraints.counts.done).toBe(0)
  })

  it('checks an assignment whose feature the part does not have', () => {
    const unknown = { ...part(), feature: () => null }
    expect(planDetails(inputs({ part: unknown })).constraints.checks).toContainEqual(
      expect.objectContaining({ severity: 'blocking' }),
    )
  })

  it('says nothing of an assignment’s feature before the analysis is read', () => {
    const unknown = { ...part(), feature: () => null }
    expect(planDetails(inputs({ part: unknown, analysis: null })).constraints.checks).toEqual([])
  })
})

describe('planDetails: the results', () => {
  it('names a setup by its group while the plan is of the constraints as applied', () => {
    expect(planDetails(inputs()).results.setups.map((setup) => setup.name)).toEqual(['Top'])
    expect(
      planDetails(inputs({ planIsOfSaved: false })).results.setups.map((setup) => setup.name),
    ).toEqual(['Setup 1'])
  })

  it('reads each face as machined, done or not machined, and gathers the not machined', () => {
    const { results } = planDetails(inputs())
    expect(regions(results.coverage?.faces.machined)).toEqual([1])
    expect(regions(results.coverage?.faces.notMachined)).toEqual([2])
    expect(results.notMachined.map((group) => group.tag)).toEqual(['b'])
    expect(results.counts).toEqual({ machined: 1, atShape: 0, done: 1, notMachined: 1 })
    expect(results.planCounts).toEqual({ setups: 1, orientations: 1 })
  })

  it('reads the faces the stock body leaves at shape as at shape, never not machined', () => {
    const { results } = planDetails(inputs({ materialFree: [2] }))
    expect(regions(results.coverage?.faces.atShape)).toEqual([2])
    expect(regions(results.coverage?.faces.notMachined)).toEqual([])
    expect(results.counts).toEqual({ machined: 1, atShape: 1, done: 1, notMachined: 0 })
    expect(
      planDetails(inputs({ materialFree: [2] })).faces({ tab: 'results', openId: null }).faces,
    ).toContainEqual({ region: 2, kind: 'atShape' })
  })

  it('gives every feature the plan’s actions cut, by tag in lower case', () => {
    const cuts = {
      ...plan,
      setups: [
        plan.setups[0]!,
        {
          idx: 1,
          direction: side,
          unmachined: [],
          actions: [{ idx: 0, toolName: 'Drill', featureTags: ['C', 'a'] }],
        },
      ],
    }
    expect([...planDetails(inputs({ plan: cuts })).results.machined]).toEqual(['a', 'c'])
    expect(planDetails(inputs({ plan: null })).results.machined.size).toBe(0)
  })

  it('is all clear when the plan machines every face of constraints that have not changed', () => {
    const whole = {
      ...analysis,
      regions: [analysis.regions[0]!],
      features: [analysis.features[0]!],
    }
    const { results } = planDetails(inputs({ analysis: whole }))
    expect(results.changed).toBe(false)
    expect(results.allClear).toBe(true)
  })

  it('checks the setups of the constraints the plan is of, not a setup added since', () => {
    const added = setup3('s2', side, [], { name: 'Side' })
    const draft = {
      ...constraints,
      setups: [...constraints.setups, added],
      kernelVersion: 'k1',
    }
    const { results } = planDetails(inputs({ draft }))
    expect(results.confirm).not.toContainEqual(
      expect.objectContaining({ show: { kind: 'setup', id: 's2' } }),
    )
  })

  it('says the constraints changed since the results, and so is not all clear', () => {
    const { results } = planDetails(inputs({ saved: { ...constraints, changed: true } }))
    expect(results.changed).toBe(true)
    expect(results.allClear).toBe(false)
  })
})

describe('planDetails: the confirm checklist', () => {
  /** Only face 1, `a`'s: the plan machines every face of it. */
  const whole: PartAnalysis = {
    ...analysis,
    regions: [analysis.regions[0]!],
    features: [analysis.features[0]!],
    directions: { analyzed: [up, side], discovered: [up, side], pending: false },
  }
  const emptySetups = (id: string, count = 1) => ({
    kind: 'emptySetups',
    severity: 'warning',
    count,
    show: { kind: 'setup', id },
  })
  /** Top, cutting `a`, and Side, which nothing is assigned in and the plan has no setup for. */
  const withSide: Constraints = {
    ...constraints,
    setups: [...constraints.setups, setup3('s2', side, [], { name: 'Side' })],
  }
  const of = (stated: Constraints, overrides: Partial<PlanDetailsInputs> = {}) =>
    planDetails(
      inputs({
        draft: { ...stated, kernelVersion: 'k1' },
        saved: { ...stated, changed: false },
        analysis: whole,
        ...overrides,
      }),
    ).results

  it('is all clear where every setup of the constraints is machined', () => {
    const results = of(constraints)
    expect(results.confirm).toEqual([
      { kind: 'allMachined', severity: 'ok' },
      { kind: 'allCut', severity: 'ok' },
    ])
    expect(results.allClear).toBe(true)
  })

  it('warns of a setup the plan machines nothing in', () => {
    const results = of(withSide)
    expect(results.confirm).toContainEqual(emptySetups('s2'))
    expect(results.confirm).not.toContainEqual(
      expect.objectContaining({ show: emptySetups('s1').show }),
    )
    expect(results.allClear).toBe(false)
  })

  it('reads a 3+2 setup as machined where the plan machines something in it', () => {
    const tilted: Constraints = {
      mayAddSetups: false,
      setups: [tilting('s1', up, [tag('a', side)], { name: 'Top' })],
      done: [],
      doneKernel: null,
    }
    const fromSide = {
      ...part(),
      feature: () => ({ type: 'pocket', label: 'Pocket', direction: side }),
    }
    const sidePlan: EnginePlan = {
      ...plan,
      setups: [{ ...plan.setups[0]!, direction: side }],
    }
    const results = of(tilted, { plan: sidePlan, part: fromSide })
    expect(results.setups.map((setup) => setup.fromSetup)).toEqual(['s1'])
    expect(results.confirm).not.toContainEqual(expect.objectContaining({ kind: 'emptySetups' }))
    expect(results.allClear).toBe(true)
  })

  it('reads a setup whose planned setup has no rows as machining nothing', () => {
    const idle: EnginePlan = { ...plan, setups: [{ ...plan.setups[0]!, actions: [] }] }
    const results = of(constraints, { plan: idle })
    expect(results.setups.map((setup) => [setup.fromSetup, setup.rows.length])).toEqual([['s1', 0]])
    expect(results.confirm).toContainEqual(emptySetups('s1'))
    expect(results.allClear).toBe(false)
  })

  it('checks no setup where the plan is not of the constraints as applied', () => {
    const results = of(withSide, { planIsOfSaved: false })
    expect(results.confirm).not.toContainEqual(expect.objectContaining({ kind: 'emptySetups' }))
    expect(results.allClear).toBe(true)
  })

  it('says nothing of what is machined before the analysis is read', () => {
    const results = of(constraints, { analysis: null })
    expect(results.confirm).toEqual([{ kind: 'allCut', severity: 'ok' }])
    expect(results.allClear).toBe(true)
  })

  it('warns where Toolpath planned with another kernel than the assignments name', () => {
    const results = of(constraints, { plan: { ...plan, kernelVersion: 'k2' } })
    expect(results.confirm).toContainEqual({ kind: 'kernelMoved', severity: 'warning' })
    expect(results.allClear).toBe(false)
  })
})

describe('planDetails: trimmed features', () => {
  // The plan cuts `a` and `t`, trimmed from `b`, which holds b's face 2. `u`, trimmed too, holds
  // face 3, and no pass cuts it. The draft assigns `a` and `t`, not `u`.
  const trimmedPlan: EnginePlan = {
    ...plan,
    setups: [
      { ...plan.setups[0]!, actions: [{ idx: 0, toolName: 'Flat', featureTags: ['a', 't'] }] },
    ],
    trimmedFeatures: [
      trimmedFeature({ featureTag: 't', regionIdxs: [2], fromFeatureTag: 'b' }),
      trimmedFeature({ featureTag: 'u', regionIdxs: [3] }),
    ],
  }
  const assigning: Constraints = {
    mayAddSetups: false,
    setups: [setup3('s1', up, ['a', 't'], { name: 'Top' })],
    done: [],
    doneKernel: null,
  }
  const details = () =>
    planDetails(
      inputs({
        draft: { ...assigning, kernelVersion: 'k1' },
        saved: { ...assigning, changed: false },
        plan: trimmedPlan,
      }),
    )

  it('lists an assigned trimmed feature as the plan names it', () => {
    expect(details().constraints.setups[0]?.orientations[0]?.features).toEqual([
      { tag: 'a', label: 'Pocket a', type: undefined },
      { tag: 't', label: 'Pocket b (custom)', type: 'pocket', trimmed: true },
    ])
  })

  it('reads an assigned trimmed feature’s faces as assigned, and an unassigned one’s as no one’s', () => {
    const { constraints } = details()
    expect(regions(constraints.coverage?.faces.assigned)).toEqual([1, 2])
    expect(regions(constraints.coverage?.faces.open)).toEqual([3])
    expect(constraints.coverage?.faces.open[0]?.owners).toEqual([])
    expect(constraints.counts).toEqual({ assigned: 2, done: 0, open: 1 })
  })

  it('lists every trimmed feature among the results’ features, and only the assigned in the constraints’', () => {
    const { constraints, results } = details()
    expect(results.features.map(({ tag, trimmed }) => ({ tag, trimmed }))).toEqual([
      { tag: 'a', trimmed: undefined },
      { tag: 'b', trimmed: undefined },
      { tag: 't', trimmed: true },
      { tag: 'u', trimmed: true },
    ])
    expect(constraints.features.map((feature) => feature.tag)).toEqual(['a', 'b', 't'])
    expect(constraints.features[2]).toMatchObject({ fromFeatureTag: 'b', regionIdxs: [2] })
  })

  it('says nothing of the plan in its results while they are not current, the constraints reading it still', () => {
    const read = inputs({
      draft: { ...assigning, kernelVersion: 'k1' },
      saved: { ...assigning, changed: false },
      plan: trimmedPlan,
    })
    const { constraints, results, find, faces } = planDetails({ ...read, resultsCurrent: false })
    // The constraints keep the trimmed feature the plan named.
    expect(constraints.features.map((feature) => feature.tag)).toEqual(['a', 'b', 't'])
    // The results are as with no plan read: no setup, nothing machined, nothing found in one.
    expect(results).toEqual(planDetails({ ...read, plan: null, planIsOfSaved: false }).results)
    expect(results.setups).toEqual([])
    expect(results.coverage?.faces.machined ?? []).toEqual([])
    expect(find.resultSetup('a')).toBeNull()
    expect(faces({ tab: 'results', openId: null })).toEqual(
      planDetails({ ...read, plan: null, planIsOfSaved: false }).faces({
        tab: 'results',
        openId: null,
      }),
    )
    // Current, as when not said.
    expect(planDetails({ ...read, resultsCurrent: true }).results).toEqual(
      planDetails(read).results,
    )
  })

  it('reads the faces a trimmed feature the plan cuts owns as machined, and one it does not as not', () => {
    const { results } = details()
    expect(regions(results.coverage?.faces.machined)).toEqual([1, 2])
    expect(regions(results.coverage?.faces.notMachined)).toEqual([3])
    expect(results.notMachined.map((group) => group.tag)).toEqual(['u'])
    expect(results.counts).toEqual({ machined: 2, atShape: 0, done: 0, notMachined: 1 })
  })
})

describe('planDetails: before anything is read', () => {
  it('shows nothing, and classifies no face', () => {
    const details = planDetails(
      inputs({ draft: null, saved: null, plan: null, analysis: null, planIsOfSaved: false }),
    )
    expect(details.constraints.setups).toEqual([])
    expect(details.constraints.coverage).toBeNull()
    expect(details.constraints.features).toEqual([])
    expect(details.results.features).toEqual([])
    expect(details.constraints.checks).toEqual([])
    expect(details.results.setups).toEqual([])
    expect(details.results.coverage).toBeNull()
    expect(details.results.changed).toBe(false)
    expect(details.find.assignmentOf('a')).toBeNull()
    expect(details.faces({ tab: 'results', openId: null })).toEqual({ faces: [], shared: [] })
  })
})

describe('planDetails: find', () => {
  const { find } = planDetails(inputs())
  const turned: Constraints = {
    ...constraints,
    setups: [tilting('s1', up, [tag('a', side)], { name: 'Top' })],
  }
  const tilts = planDetails(
    inputs({ draft: { ...turned, kernelVersion: 'k1' }, maxTiltOf: () => 90 }),
  ).find
  const sideFrame = frameIdOf('s1', side)

  it('looks up a setup or frame, its path and an assignment', () => {
    expect(find.locate('s1')?.setup?.name).toBe('Top')
    expect(find.path('s1')).toBe('Top')
    expect(find.assignmentOf('A')).toEqual({ setupId: 's1', tag: 'a', direction: up })
    expect(tilts.locate(sideFrame)?.frame?.name).toBe('Frame 1')
    expect(tilts.path(sideFrame)).toBe('Top › Frame 1')
    expect(tilts.assignmentOf('a')).toEqual({ setupId: 's1', tag: 'a', direction: side })
  })

  it('finds where an assignment from a direction goes, or null where assigning adds a setup', () => {
    expect(find.assignTarget(up)).toBe('s1')
    expect(find.assignTarget(side)).toBeNull()
    // A 3+2 setup reaches the side with its machine's tilt.
    expect(tilts.assignTarget(side)).toBe('s1')
  })

  it('says which frame, setup or setup of the plan holds a feature', () => {
    expect(find.holds('s1', 'a')).toBe(true)
    expect(find.holds('s1', 'b')).toBe(false)
    expect(find.holds(0, 'a')).toBe(true)
    expect(find.resultSetup('A')?.idx).toBe(0)
    expect(tilts.holds(sideFrame, 'a')).toBe(true)
    expect(tilts.holds('s1', 'a')).toBe(true)
  })
})

describe('planDetails: faces', () => {
  const details = planDetails(inputs())

  it('shows the constraints: assignments in their group’s direction, done faces done', () => {
    const { faces } = details.faces({ tab: 'constraints', openId: null })
    expect(faces).toContainEqual(
      expect.objectContaining({ region: 1, kind: 'direction', direction: up }),
    )
    expect(faces).toContainEqual({ region: 3, kind: 'done' })
  })

  it('shows the results: what nothing machines, unless the app shows something else there', () => {
    const notMachined = { region: 2, kind: 'notMachined' }
    expect(details.faces({ tab: 'results', openId: null }).faces).toContainEqual(notMachined)
    expect(
      details.faces({ tab: 'results', openId: null, uncovered: false }).faces,
    ).not.toContainEqual(notMachined)
  })
})

describe('planDetails: work done', () => {
  it('works a part out only when it is read, and only once', () => {
    const checked = part()
    const details = planDetails(inputs({ part: checked }))
    expect(details.constraints.setups).toHaveLength(1)
    expect(checked.feature).not.toHaveBeenCalled()
    const checks = details.constraints.checks
    const calls = vi.mocked(checked.feature).mock.calls.length
    expect(calls).toBeGreaterThan(0)
    expect(details.constraints.checks).toBe(checks)
    expect(checked.feature).toHaveBeenCalledTimes(calls)
  })

  it('gives the same value each time a part is read', () => {
    const details = planDetails(inputs())
    expect(details.results.planCounts).toBe(details.results.planCounts)
    expect(details.results.counts).toBe(details.results.counts)
    expect(details.constraints.counts).toBe(details.constraints.counts)
  })
})
