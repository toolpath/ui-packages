import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { outOfReach, setupGroupsOf, type DraftPlan } from '../../src/draft/constraints'
import { planSpecOf, type PlanSpecStatement } from '../../src/draft/custom'
import { upgradeDraft } from '../../src/draft/legacy'
import { down, front, M1, side, tag, up } from './build'
import { OLD_DRAFTS, OLD_FEATURES, OLD_PART, type OldDraftName } from './old-drafts'

/**
 * The plan specs the old code (before the fixed hierarchy) built from each old draft, with region 4
 * done, under analysis `a1`, one for each job it was sent in: a setup per frame.
 */
const OLD_SPECS = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'old-plan-specs.json'), 'utf8'),
) as Record<OldDraftName, Array<PlanSpecStatement>>

const upgraded = (name: OldDraftName, part = OLD_PART): DraftPlan => {
  const plan = upgradeDraft(OLD_DRAFTS[name], part)
  if ('invalid' in plan) {
    throw new Error(plan.invalid.kind)
  }
  return plan
}

/** The spec a plan states, as the old drafts were stated: region 4 done. */
const specOf = (plan: DraftPlan) => planSpecOf({ ...plan, done: [4] }, 'a1', OLD_FEATURES).spec

/** Every feature a spec states, each with the direction it is cut from, and what it skips. */
const cuts = (specs: ReadonlyArray<PlanSpecStatement>) => ({
  skipped: specs.at(-1)!.skippedRegions,
  features: specs.flatMap((spec) =>
    (spec.setups ?? []).flatMap((setup) =>
      (setup.features ?? []).map(({ direction, ...feature }) => ({
        ...feature,
        direction: direction ?? setup.direction,
      })),
    ),
  ),
})

describe('upgradeDraft', () => {
  it.each(Object.keys(OLD_DRAFTS) as Array<OldDraftName>)(
    'states every feature of %s from the direction the old draft cut it from',
    (name) => {
      expect(cuts([specOf(upgraded(name))])).toEqual(cuts(OLD_SPECS[name]))
    },
  )

  it('holds every setup in a synthetic vise, as each was sent', () => {
    for (const name of Object.keys(OLD_DRAFTS) as Array<OldDraftName>) {
      expect(new Set(upgraded(name).setups.map((setup) => setup.workholding))).toEqual(
        new Set(['syntheticVise']),
      )
    }
  })

  it('reads one setup as a plan of one 3 axis setup on the part’s machine', () => {
    expect(upgraded('singleSetup')).toEqual({
      mayAddSetups: false,
      setups: [
        {
          id: 'top',
          name: 'Top',
          ...M1,
          workholding: 'syntheticVise',
          process: '3axis',
          direction: up,
          features: [tag('a'), tag('b')],
        },
      ],
    })
  })

  it('merges nested followers into the setup they followed', () => {
    const plan = upgraded('nestedGroups')
    expect(setupGroupsOf(plan.setups)).toHaveLength(1)
    expect(plan.setups.map((setup) => [setup.id, setup.features])).toEqual([
      ['top', [tag('a'), tag('b')]],
      ['bottom', [tag('d')]],
    ])
  })

  it('reads an indexed setup’s tilts as features from their directions, in frame order', () => {
    const [setup] = upgraded('indexedTilts').setups
    expect(setup).toMatchObject({ id: 'top', process: '3+2', direction: up })
    expect(setup!.features).toEqual([tag('a'), tag('b'), tag('c', side), tag('e', front)])
  })

  it('reads a 3+1 setup as 3+2', () => {
    const old = { setups: [{ ...OLD_DRAFTS.indexedTilts.setups[0], process: '3+1' }] }
    const plan = upgradeDraft(old, OLD_PART)
    expect('invalid' in plan ? plan : plan.setups[0]!.process).toBe('3+2')
  })

  it('leaves the machine empty for the app to fill or refuse, where the part has none', () => {
    expect(
      upgraded('singleSetup', { ...OLD_PART, machineProfileId: null as unknown as string })
        .setups[0]!.machineProfileId,
    ).toBe('')
  })

  it('merges followers’ pins and their features of their own into the setup', () => {
    expect(upgraded('followersPinned').setups[0]!.features).toEqual([
      tag('d'),
      tag('f'),
      { custom: { regions: [8, 9], preparationId: 'a1' } },
      { custom: { regions: [10], preparationId: 'a1', featureType: 'face' } },
    ])
  })

  it('lets Toolpath add setups after the last unless the old draft said none', () => {
    const adding = (old: { setups: unknown; additionalDirections?: unknown }) => {
      const plan = upgradeDraft(old, OLD_PART)
      return 'invalid' in plan ? plan : plan.mayAddSetups
    }
    const two = OLD_DRAFTS.indexedTilts.setups
    expect(adding({ setups: two, additionalDirections: [] })).toBe(false)
    expect(adding({ setups: two, additionalDirections: null })).toBe(true)
    expect(adding({ setups: two })).toBe(true)
    expect(adding({ setups: two, additionalDirections: [{ x: 1, y: 0, z: 0 }] })).toBe(true)
  })

  it('states a list of directions Toolpath could add in as any: the new draft says only whether', () => {
    const spec = specOf(upgraded('additionsListed'))
    expect(OLD_SPECS.additionsListed[0]!.additionalDirections).toEqual([side])
    expect(spec.additionalDirections).toBeUndefined()
  })

  it('reads a draft with no setups as a plan of none, and refuses one the old rules could not read', () => {
    expect(upgradeDraft({ setups: [] }, OLD_PART)).toEqual({ mayAddSetups: true, setups: [] })
    expect(upgradeDraft({ setups: 'nope' }, OLD_PART)).toEqual({ invalid: { kind: 'oldDraft' } })
    expect(
      upgradeDraft({ setups: [{ id: 'x', name: 'x', direction: 'up', features: [] }] }, OLD_PART),
    ).toEqual({ invalid: { kind: 'oldDraft' } })
    // What the new rules check is checked as for any draft: here, a feature tag that is not one.
    expect(
      upgradeDraft(
        { setups: [{ id: 'x', name: 'x', direction: { x: 0, y: 0, z: 1 }, features: ['NO'] }] },
        OLD_PART,
      ),
    ).toEqual({ invalid: { kind: 'notFeatures' } })
  })

  it('refuses a folder at the top with no direction: no release saved one', () => {
    const [top] = OLD_DRAFTS.singleSetup.setups
    const { direction: _direction, ...folder } = top!
    for (const setups of [[folder], [top, { ...folder, id: 'holding', groups: [top] }]]) {
      expect(upgradeDraft({ setups }, OLD_PART)).toEqual({ invalid: { kind: 'oldDraft' } })
    }
  })
})

describe('upgradeDraft, with each machine’s tilt', () => {
  const none = { ...OLD_PART, machineProfileId: null as unknown as string }

  it('splits every orientation of an indexed setup on a part with no machine, stating what it did', () => {
    const plan = upgradeDraft(OLD_DRAFTS.indexedTilts, none, () => 90)
    if ('invalid' in plan) {
      throw new Error(plan.invalid.kind)
    }
    expect(plan.setups.map(({ id, process, direction }) => ({ id, process, direction }))).toEqual([
      { id: 'top', process: '3axis', direction: up },
      { id: 'tilt', process: '3axis', direction: side },
      { id: 'tilt2', process: '3axis', direction: front },
      { id: 'bottom', process: '3axis', direction: down },
    ])
    expect(cuts([specOf(plan)])).toEqual(cuts(OLD_SPECS.indexedTilts))
    expect(outOfReach(plan.setups, () => 90)).toEqual([])
  })

  it('keeps every orientation tilted where the machine reaches it', () => {
    const plan = upgraded('indexedTilts')
    const tilting = upgradeDraft(OLD_DRAFTS.indexedTilts, OLD_PART, () => 90)
    expect(tilting).toEqual(plan)
  })

  it('trims a part’s crib as it was sent: each library once, the first sixteen', () => {
    const toolCrib = [
      ...Array.from({ length: 17 }, (_, at) => ({ kind: 'implicit' as const, id: `l${at}` })),
    ]
    const plan = upgradeDraft(OLD_DRAFTS.singleSetup, {
      ...OLD_PART,
      toolCrib: [toolCrib[0]!, ...toolCrib],
    })
    expect('invalid' in plan ? plan : plan.setups[0]!.toolCrib).toEqual(toolCrib.slice(0, 16))
  })
})

describe('upgradeDraft, splitting what a setup does not tilt to', () => {
  const at = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180
    return { x: Math.sin(angle), y: 0, z: Math.cos(angle) }
  }
  /** An orientation as stored in an indexed setup: a folder with a direction of its own. */
  const oriented = (
    id: string,
    direction: typeof up,
    features: Array<string>,
    custom?: Array<object>,
  ) => ({ id, name: id, direction, features, groups: [], ...(custom ? { custom } : {}) })
  /** An indexed setup as stored, held `up`. */
  const indexed = (features: Array<string>, groups: Array<object>) => ({
    id: 's',
    name: 'S',
    direction: up,
    process: '3+2',
    features,
    groups,
  })
  const read = (
    setups: Array<object>,
    tilt?: number,
    machineProfileId: string | null = OLD_PART.machineProfileId,
  ) => {
    const plan = upgradeDraft(
      { setups, additionalDirections: [] },
      { ...OLD_PART, machineProfileId },
      tilt === undefined ? undefined : () => tilt,
    )
    if ('invalid' in plan) {
      throw new Error(plan.invalid.kind)
    }
    if (tilt !== undefined) {
      expect(outOfReach(plan.setups, () => tilt)).toEqual([])
    }
    return plan.setups
  }
  const brief = (setups: DraftPlan['setups']) =>
    setups.map(({ id, process, direction, features }) => ({ id, process, direction, features }))
  const custom = { regions: [3], preparationId: 'a1' }
  const tilts = [oriented('f45', at(45), ['b']), oriented('f135', at(135), ['c'])]

  it('splits an orientation past the machine’s tilt into a 3 axis setup, keeping one within it', () => {
    expect(brief(read([indexed(['a'], tilts)], 90))).toEqual([
      { id: 's', process: '3+2', direction: up, features: [tag('a'), tag('b', at(45))] },
      { id: 'f135', process: '3axis', direction: at(135), features: [tag('c')] },
    ])
  })

  it('makes a setup on a machine tilting none 3 axis, every other orientation its own setup', () => {
    const split = read([indexed(['a'], tilts)], 0)
    expect(split.map(({ id, process }) => [id, process])).toEqual([
      ['s', '3axis'],
      ['f45', '3axis'],
      ['f135', '3axis'],
    ])
    expect(read([indexed(['a'], tilts)], 90, null).map(({ id }) => id)).toEqual([
      's',
      'f45',
      'f135',
    ])
  })

  it('moves each orientation’s features onto its setup in frame order, from its direction', () => {
    const [setup] = read([
      indexed([], [oriented('f0', side, ['a'], [custom]), oriented('f2', front, [])]),
    ])
    expect(setup).toEqual({
      id: 's',
      name: 'S',
      ...M1,
      workholding: 'syntheticVise',
      process: '3+2',
      direction: up,
      features: [tag('a', side), { custom, direction: side }],
      frames: [side],
    })
  })

  it('never fails on an orientation beyond a machine’s tilt it is not given: the reach is found later', () => {
    const tilted = { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2 }
    const setups = read([indexed([], [oriented('f0', tilted, ['a'])])])
    expect(setups[0]!.features).toEqual([tag('a', tilted)])
    expect(outOfReach(setups, () => 90).map(({ direction }) => direction)).toEqual([tilted])
  })

  it('splits the orientation opposite a setup out, whatever its machine tilts', () => {
    const draft = [
      indexed(['a'], [oriented('f1', down, ['f'], [custom]), oriented('f2', side, ['c'])]),
    ]
    const expected = [
      { id: 's', process: '3+2', direction: up, features: [tag('a'), tag('c', side)] },
      { id: 'f1', process: '3axis', direction: down, features: [tag('f'), { custom }] },
    ]
    expect(brief(read(draft))).toEqual(expected)
    expect(brief(read(draft, 180))).toEqual(expected)
  })

  it('keeps its id and name on the first split where the setup has nothing of its own', () => {
    const setups = read(
      [indexed([], [oriented('f0', side, ['c']), oriented('f1', front, ['e'])])],
      90,
      null,
    )
    expect(setups).toMatchObject([
      { id: 's', name: 'S', process: '3axis', direction: side, features: [tag('c')] },
      { id: 'f1', process: '3axis', direction: front, features: [tag('e')] },
    ])
    expect(setups).toHaveLength(2)
  })
})
