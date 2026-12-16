import { describe, expect, it } from 'vitest'
import {
  applyDraftAction,
  customBySetup,
  customFeaturesOf,
  planSpecOf,
  parseDraftPlan,
  refusalClauses,
  staleCustomOf,
  type Constraints,
  type CustomFeature,
  type DraftAction,
  type PlanRules,
} from '../../src'
import { draftOf, own, rulesOf, setup3, setupIn } from './build'

const up = { x: 0, y: 0, z: 1 }
const side = { x: 1, y: 0, z: 0 }
const regions: Record<string, Array<number>> = {
  pocket: [6, 7],
  face: [0, 1],
  slot: [12, 13],
  wall: [12],
}
const rules: PlanRules = rulesOf(regions, { preparationId: 'p1' })
/** Top and Side, each with these features, then its own. */
const two = (
  top: Array<string>,
  sideFeatures: Array<string>,
  custom: { top?: Array<CustomFeature>; side?: Array<CustomFeature> } = {},
): Constraints =>
  draftOf([
    setup3('top', up, [...top, ...(custom.top ?? []).map((each) => own(each))], { name: 'Top' }),
    setup3('side', side, [...sideFeatures, ...(custom.side ?? []).map((each) => own(each))], {
      name: 'Side',
    }),
  ])
const draft = two(['face', 'pocket', 'wall'], ['slot'])
/** The first spec a draft states: its one job's. */
const specOf = (
  d: Pick<Constraints, 'setups' | 'mayAddSetups' | 'done' | 'threads'>,
  prep: string,
  features: Parameters<typeof planSpecOf>[2],
) => planSpecOf(d, prep, features)
const made = (result: ReturnType<typeof applyDraftAction>) => {
  if ('refused' in result) throw new Error(result.refused.kind)
  return result.draft
}
/** A setup's tags, and its own features (none: undefined), in order. */
const group = (d: Constraints, id: string) => {
  const { features } = setupIn(d, id)
  const custom = features.flatMap((each) => ('custom' in each ? [each.custom] : []))
  return {
    features: features.flatMap((each) => ('tag' in each ? [each.tag] : [])),
    custom: custom.length > 0 ? custom : undefined,
  }
}

describe('region plans', () => {
  it('assigns regions as a feature of the group’s own, leaving what’s left of a feature they cut as its own too', () => {
    const next = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [7, 10], share: false },
        rules,
      ),
    )
    expect(group(next, 'top').features).toEqual(['face', 'wall'])
    expect(group(next, 'top').custom).toEqual([
      { regions: [6], preparationId: 'p1' },
      { regions: [7, 10], preparationId: 'p1' },
    ])
  })

  it('takes regions over from another frame, or keeps them there too', () => {
    const over = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [13], share: false },
        rules,
      ),
    )
    expect(group(over, 'side').features).toEqual([])
    expect(group(over, 'side').custom).toEqual([{ regions: [12], preparationId: 'p1' }])
    const both = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [13], share: true },
        rules,
      ),
    )
    expect(group(both, 'side').features).toEqual(['slot'])
  })

  it('edits an assigned feature into one of the group’s own, and lets it go with no regions', () => {
    const edited = made(
      applyDraftAction(
        draft,
        { kind: 'editFeature', setupId: 'top', feature: { tag: 'pocket' }, regions: [6] },
        rules,
      ),
    )
    expect(group(edited, 'top').features).toEqual(['face', 'wall'])
    expect(group(edited, 'top').custom).toEqual([{ regions: [6], preparationId: 'p1' }])
    const gone = made(
      applyDraftAction(
        edited,
        { kind: 'editFeature', setupId: 'top', feature: { custom: 2 }, regions: [] },
        rules,
      ),
    )
    expect(group(gone, 'top').custom).toBeUndefined()
  })

  it('refuses to adopt a feature Toolpath plans no pass for, as any pin of one', () => {
    const unpinned = two(['face'], ['slot'])
    const result = applyDraftAction(
      unpinned,
      { kind: 'adopt', setupId: 'top', direction: up, pin: ['pocket'], takeOut: [], share: false },
      { ...rules, unplannable: (tag) => tag === 'pocket' },
    )
    expect(result).toEqual({ refused: { kind: 'noTool' } })
  })

  it('moves an edited feature into another setup with `into` (D-18), regions taken out left open', () => {
    // Top again, on a vacuum table: another run, facing up as Top does.
    const again: Constraints = draftOf([
      setup3('top', up, ['pocket'], { name: 'Top' }),
      setup3('again', up, ['face'], { name: 'Again', workholding: 'vacuumTable' }),
      setup3('side', side, ['slot'], { name: 'Side' }),
    ])
    const moved = made(
      applyDraftAction(
        again,
        {
          kind: 'editFeature',
          setupId: 'top',
          feature: { tag: 'pocket' },
          regions: [6, 1],
          into: 'again',
        },
        rules,
      ),
    )
    expect(group(moved, 'top').features).toEqual([])
    expect(group(moved, 'top').custom).toBeUndefined()
    // Region 1 left the face, which stays in Again as what's left of it; the edit joins it there.
    expect(group(moved, 'again').features).toEqual([])
    expect(group(moved, 'again').custom).toEqual([
      { regions: [0], preparationId: 'p1' },
      { regions: [1, 6], preparationId: 'p1' },
    ])
    // A setup that does not reach its direction isn't a place to move to, and one gone isn't either.
    const into = (to: string) =>
      applyDraftAction(
        again,
        { kind: 'editFeature', setupId: 'top', feature: { tag: 'pocket' }, regions: [6], into: to },
        rules,
      )
    expect(into('side')).toEqual({
      refused: { kind: 'beyondTilt', setup: { id: 'side', name: 'Side' }, direction: up },
    })
    expect(into('gone')).toEqual({ refused: { kind: 'gone' } })
  })

  it('never trims an assigned feature with no preparationId: it goes only where every region is taken', () => {
    const noprep = { ...rules, preparationId: null }
    const pinned = made(
      applyDraftAction(
        draft,
        {
          kind: 'adopt',
          setupId: 'side',
          direction: side,
          pin: ['wall'],
          takeOut: [],
          share: false,
        },
        noprep,
      ),
    )
    // The wall moved whole to Side; the slot it half covers stays whole beside it.
    expect(group(pinned, 'top').features).toEqual(['face', 'pocket'])
    expect(group(pinned, 'side').features).toEqual(['slot', 'wall'])
    const ignored = made(
      applyDraftAction(pinned, { kind: 'ignoreRegions', ignore: [6], unignore: [] }, noprep),
    )
    expect(group(ignored, 'top').features).toEqual(['face', 'pocket'])
    const opened = made(applyDraftAction(pinned, { kind: 'openRegions', regions: [12] }, noprep))
    expect(group(opened, 'side').features).toEqual(['slot'])
    for (const each of [pinned, ignored, opened]) {
      expect(customFeaturesOf(each.setups)).toEqual([])
    }
    // Nor makes a feature of regions there, which no analysis numbers.
    const notByRegion = { refused: { kind: 'notByRegion' } }
    expect(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [7], share: false },
        noprep,
      ),
    ).toEqual(notByRegion)
    expect(
      applyDraftAction(
        draft,
        { kind: 'editFeature', setupId: 'top', feature: { tag: 'pocket' }, regions: [6] },
        noprep,
      ),
    ).toEqual(notByRegion)
  })

  it('frees regions from every feature and from done, and done takes them out of the group’s own', () => {
    const own = made(
      applyDraftAction(
        draft,
        {
          kind: 'assignRegions',
          setupId: 'side',
          direction: side,
          regions: [10, 11],
          share: false,
        },
        rules,
      ),
    )
    const done = made(applyDraftAction(own, { kind: 'markDone', regions: [10] }, rules))
    expect(group(done, 'side').custom).toEqual([{ regions: [11], preparationId: 'p1' }])
    const freed = made(applyDraftAction(done, { kind: 'openRegions', regions: [10, 11, 0] }, rules))
    expect(freed.done).toEqual([])
    expect(group(freed, 'side').custom).toBeUndefined()
    expect(group(freed, 'top').features).toEqual(['pocket', 'wall'])
    expect(group(freed, 'top').custom).toEqual([{ regions: [1], preparationId: 'p1' }])
  })

  it('lists the group’s own features under keys of their own', () => {
    const own = made(
      applyDraftAction(
        draft,
        {
          kind: 'assignRegions',
          setupId: 'side',
          direction: side,
          regions: [10, 11],
          share: false,
        },
        rules,
      ),
    )
    expect(customFeaturesOf(own.setups)).toEqual([
      { key: 'custom:side:1', setupId: 'side', index: 1, direction: side, regions: [10, 11] },
    ])
  })

  it('states one setup per setup: assigned features typed, its own exclusive unless shared, done skipped', () => {
    const features = [
      { featureTag: 'face', regionIdxs: [0, 1], featureType: 'face', machiningDirection: up },
      { featureTag: 'pocket', regionIdxs: [6, 7], featureType: 'pocket', machiningDirection: up },
      { featureTag: 'wall', regionIdxs: [12], featureType: 'wall', machiningDirection: up },
      {
        featureTag: 'slot',
        regionIdxs: [12, 13],
        featureType: 'open_pocket',
        machiningDirection: side,
      },
      {
        featureTag: 'hole',
        regionIdxs: [10, 11],
        featureType: 'blind_hole',
        machiningDirection: up,
      },
    ]
    const own = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [10, 11], share: false },
        rules,
      ),
    )
    const done = made(applyDraftAction(own, { kind: 'markDone', regions: [2] }, rules))
    expect(specOf(done, 'prep', features).spec).toEqual({
      preparationId: 'prep',
      skippedRegions: [2],
      setups: [
        {
          direction: up,
          workholding: 'syntheticVise',
          exclusiveRegions: [10, 11],
          features: [
            { regions: [0, 1], featureType: 'face' },
            { regions: [6, 7], featureType: 'pocket' },
            { regions: [12], featureType: 'wall' },
            { regions: [10, 11], featureType: 'blind_hole' },
          ],
        },
        {
          direction: side,
          workholding: 'syntheticVise',
          features: [{ regions: [12, 13], featureType: 'open_pocket' }],
        },
      ],
      additionalDirections: [],
    })
  })

  it('adopts features into a setup in one step, taking over or keeping their regions in both', () => {
    const over = made(
      applyDraftAction(
        draft,
        {
          kind: 'adopt',
          setupId: 'side',
          direction: side,
          pin: ['pocket'],
          takeOut: [{ tag: 'slot' }],
          share: false,
        },
        rules,
      ),
    )
    expect(group(over, 'side').features).toEqual(['pocket'])
    expect(group(over, 'top').features).toEqual(['face', 'wall'])
    const both = made(
      applyDraftAction(
        draft,
        {
          kind: 'adopt',
          setupId: 'side',
          direction: side,
          pin: ['pocket'],
          takeOut: [],
          share: true,
        },
        rules,
      ),
    )
    // The pocket is stated once: it leaves Top. The slot, sharing none of its regions, stays.
    expect(group(both, 'side').features).toEqual(['slot', 'pocket'])
    expect(group(both, 'top').features).toEqual(['face', 'wall'])
  })

  it('adopts out of the setup’s other features, and un-ignores what it pins', () => {
    const ignored = { ...draft, done: [6, 9], doneKernel: 'k1' }
    const next = made(
      applyDraftAction(
        ignored,
        {
          kind: 'adopt',
          setupId: 'side',
          direction: side,
          pin: ['wall'],
          takeOut: [],
          share: true,
        },
        rules,
      ),
    )
    // The wall is the slot's region 12: the slot keeps what's left, as a feature of Side's own.
    expect(group(next, 'side').features).toEqual(['wall'])
    expect(group(next, 'side').custom).toEqual([{ regions: [13], preparationId: 'p1' }])
    expect(next.done).toEqual([6, 9])
    const pinned = made(
      applyDraftAction(
        ignored,
        {
          kind: 'adopt',
          setupId: 'side',
          direction: side,
          pin: ['pocket'],
          takeOut: [],
          share: false,
        },
        rules,
      ),
    )
    expect(pinned.done).toEqual([9])
  })

  it('ignores and un-ignores regions in one step, an ignored region leaving every feature', () => {
    const ignored = { ...draft, done: [20], doneKernel: 'k1' }
    const next = made(
      applyDraftAction(ignored, { kind: 'ignoreRegions', ignore: [7], unignore: [20] }, rules),
    )
    expect(next.done).toEqual([7])
    expect(group(next, 'top').features).toEqual(['face', 'wall'])
    expect(group(next, 'top').custom).toEqual([{ regions: [6], preparationId: 'p1' }])
    const none = made(
      applyDraftAction(next, { kind: 'ignoreRegions', ignore: [], unignore: [7] }, rules),
    )
    expect(none).toMatchObject({ done: [], doneKernel: null })
  })

  it('stamps a folder’s own features with the analysis that numbered them, and finds stale ones', () => {
    const made1 = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'side', direction: side, regions: [20], share: false },
        rules,
      ),
    )
    expect(group(made1, 'side').custom).toEqual([{ regions: [20], preparationId: 'p1' }])
    expect(staleCustomOf(made1.setups, 'p1')).toEqual([])
    expect(staleCustomOf(made1.setups, 'p2')).toEqual([{ setupId: 'side', index: 1 }])
    expect(staleCustomOf(made1.setups, null)).toEqual([])
    expect(customBySetup(made1.setups)).toEqual([
      { direction: side, features: [own({ regions: [20], preparationId: 'p1' })] },
    ])
  })

  it('refuses to edit a feature made on another analysis, which can only be let go', () => {
    const made1 = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'side', direction: side, regions: [20], share: false },
        rules,
      ),
    )
    const reanalyzed = { ...rules, preparationId: 'p2' }
    const edit = (regions: Array<number>, into?: string) =>
      applyDraftAction(
        made1,
        { kind: 'editFeature', setupId: 'side', feature: { custom: 1 }, regions, into },
        reanalyzed,
      )
    expect(edit([20, 21])).toEqual({ refused: { kind: 'staleFeature' } })
    // Unchanged, it still can't be moved under the new analysis's stamp.
    expect(edit([20], 'side')).toEqual({ refused: { kind: 'staleFeature' } })
    const gone = made(
      applyDraftAction(made1, { kind: 'unassignCustom', setupId: 'side', index: 1 }, reanalyzed),
    )
    expect(group(gone, 'side').custom).toBeUndefined()
  })

  it('refuses to let go of one of a group’s own features that isn’t there', () => {
    const made1 = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'side', direction: side, regions: [20], share: false },
        rules,
      ),
    )
    const unassign = (setupId: string, index: number) =>
      applyDraftAction(made1, { kind: 'unassignCustom', setupId, index }, rules)
    expect(unassign('gone', 0)).toEqual({ refused: { kind: 'gone' } })
    // Its place 0 is the slot, a feature of the part's: not one of its own.
    expect(unassign('side', 0)).toEqual({ refused: { kind: 'notAnAction' } })
    expect(unassign('side', 2)).toEqual({ refused: { kind: 'notAnAction' } })
    expect(unassign('side', 0.5)).toEqual({ refused: { kind: 'notAnAction' } })
  })

  it('refuses to adopt a feature read from a direction the setup does not reach, or into a setup gone', () => {
    const directions: Record<string, typeof up> = { pocket: up, slot: side }
    const way = { ...rules, directionOf: (tag: string) => directions[tag] }
    const adopt = (setupId: string, pin: Array<string>) =>
      applyDraftAction(
        draft,
        {
          kind: 'adopt',
          setupId,
          direction: setupId === 'top' ? up : side,
          pin,
          takeOut: [],
          share: false,
        },
        way,
      )
    expect(adopt('side', ['pocket'])).toEqual({
      refused: { kind: 'beyondTilt', setup: { id: 'side', name: 'Side' }, direction: up },
    })
    expect(adopt('gone', ['pocket'])).toEqual({ refused: { kind: 'gone' } })
    expect(adopt('top', ['pocket', 'slot'])).toEqual({
      refused: { kind: 'beyondTilt', setup: { id: 'top', name: 'Top' }, direction: side },
    })
    // Its own way, or a feature whose way the rules don't say, is adopted.
    expect(group(made(adopt('side', ['slot', 'wall'])), 'side').features).toEqual(['slot', 'wall'])
  })

  it('refuses a region action whose feature is not a feature, instead of throwing', () => {
    const not = { refused: { kind: 'notAnAction' } }
    for (const feature of [null, 'pocket', 7, {}, { tag: 7 }, { custom: 'x' }]) {
      expect(
        applyDraftAction(
          draft,
          { kind: 'editFeature', setupId: 'top', feature, regions: [6] } as unknown as DraftAction,
          rules,
        ),
      ).toEqual(not)
      expect(
        applyDraftAction(
          draft,
          {
            kind: 'adopt',
            setupId: 'top',
            direction: up,
            pin: [],
            takeOut: [feature],
            share: false,
          } as unknown as DraftAction,
          rules,
        ),
      ).toEqual(not)
    }
    expect(
      applyDraftAction(
        draft,
        {
          kind: 'adopt',
          setupId: 'top',
          direction: up,
          pin: [7],
          takeOut: [],
          share: false,
        } as unknown as DraftAction,
        rules,
      ),
    ).toEqual(not)
  })

  it('frees regions out of one folder’s features only, what’s left of a pin staying its own', () => {
    const both = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'side', direction: side, regions: [6], share: true },
        rules,
      ),
    )
    const freed = made(
      applyDraftAction(
        both,
        { kind: 'openRegions', regions: [6], frame: { setupId: 'top', direction: up } },
        rules,
      ),
    )
    expect(group(freed, 'top').features).toEqual(['face', 'wall'])
    expect(group(freed, 'top').custom).toEqual([{ regions: [7], preparationId: 'p1' }])
    expect(group(freed, 'side').custom).toEqual([{ regions: [6], preparationId: 'p1' }])
  })

  it('keeps a setup’s own regions exclusive to it only while no other setup states them', () => {
    const features = [
      {
        featureTag: 'slot',
        regionIdxs: [12, 13],
        featureType: 'open_pocket',
        machiningDirection: side,
      },
    ]
    const at20 = [{ regions: [20], preparationId: 'p' }]
    const own = two(['face', 'pocket', 'wall'], ['slot'], { side: at20 })
    expect(specOf(own, 'p', features).spec.setups?.[1]?.exclusiveRegions).toEqual([20])
    const both = two(['face', 'pocket', 'wall'], ['slot'], { side: at20, top: at20 })
    expect(
      specOf(both, 'p', features).spec.setups?.every((s) => !s.exclusiveRegions?.includes(20)),
    ).toBe(true)
  })

  it('takes a newly pinned feature’s regions out of the setup’s own features', () => {
    const own = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'side', direction: side, regions: [6, 20], share: false },
        rules,
      ),
    )
    const pinned = made(
      applyDraftAction(
        own,
        { kind: 'assignInto', tag: 'pocket', direction: side, setupId: 'side' },
        rules,
      ),
    )
    expect(group(pinned, 'side').custom).toEqual([{ regions: [20], preparationId: 'p1' }])
  })

  it('edits a feature in its place, taking over only the regions it gains from other setups', () => {
    const shared = made(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [12, 30], share: true },
        rules,
      ),
    )
    const two = made(
      applyDraftAction(
        shared,
        { kind: 'assignRegions', setupId: 'top', direction: up, regions: [40], share: false },
        rules,
      ),
    )
    const edited = made(
      applyDraftAction(
        two,
        { kind: 'editFeature', setupId: 'top', feature: { custom: 2 }, regions: [12, 13, 30] },
        rules,
      ),
    )
    // Side keeps 12 (shared before), loses 13 (gained): the slot's remainder is its own.
    expect(group(edited, 'side').custom).toEqual([{ regions: [12], preparationId: 'p1' }])
    expect(group(edited, 'top').custom).toEqual([
      { regions: [12, 13, 30], preparationId: 'p1' },
      { regions: [40], preparationId: 'p1' },
    ])
    // A feature no longer there is refused, not quietly passed over.
    expect(
      applyDraftAction(
        edited,
        { kind: 'editFeature', setupId: 'top', feature: { custom: 9 }, regions: [1] },
        rules,
      ),
    ).toEqual({ refused: { kind: 'notAnAction' } })
  })

  it('refuses region edits in a setup that is gone', () => {
    expect(
      applyDraftAction(
        draft,
        { kind: 'assignRegions', setupId: 'nope', direction: up, regions: [6], share: false },
        rules,
      ),
    ).toEqual({ refused: { kind: 'gone' } })
  })

  it('says where each feature it states came from, in the order sent, and what it could not state', () => {
    const stated = {
      ...two(['face', 'gone', 'pocket'], ['slot'], {
        top: [
          { regions: [20], preparationId: 'p1' },
          { regions: [30, 31], preparationId: 'p1' },
        ],
        side: [{ regions: [20, 21], preparationId: 'p1' }],
      }),
      // The face, every region ignored, is left out: it is not lost.
      done: [0, 1],
    }
    const features = [
      { featureTag: 'face', regionIdxs: [0, 1], featureType: 'face', machiningDirection: up },
      { featureTag: 'pocket', regionIdxs: [6, 7], featureType: 'pocket', machiningDirection: up },
      {
        featureTag: 'slot',
        regionIdxs: [12, 13],
        featureType: 'open_pocket',
        machiningDirection: side,
      },
    ]
    const { spec, sources, unstated } = specOf(stated, 'p1', features)
    expect(spec).toEqual({
      preparationId: 'p1',
      skippedRegions: [0, 1],
      additionalDirections: [],
      setups: [
        {
          direction: up,
          workholding: 'syntheticVise',
          // Region 20 is in a feature of both setups: exclusive to neither.
          exclusiveRegions: [30, 31],
          features: [
            { regions: [6, 7], featureType: 'pocket' },
            { regions: [20] },
            { regions: [30, 31] },
          ],
        },
        {
          direction: side,
          workholding: 'syntheticVise',
          exclusiveRegions: [21],
          features: [{ regions: [12, 13], featureType: 'open_pocket' }, { regions: [20, 21] }],
        },
      ],
    })
    expect(sources).toEqual([
      [
        { setupId: 'top', feature: { tag: 'pocket' } },
        { setupId: 'top', feature: { custom: 3 } },
        { setupId: 'top', feature: { custom: 4 } },
      ],
      [
        { setupId: 'side', feature: { tag: 'slot' } },
        { setupId: 'side', feature: { custom: 1 } },
      ],
    ])
    expect(unstated).toEqual([{ setupId: 'top', tag: 'gone' }])
    // A refusal's place in the spec as sent finds the feature it names.
    const [clause] = refusalClauses(
      'refused_plan_spec: 1 statement of the plan spec refused: setup 1: feature 1 reads as no feature',
    )!
    expect(clause).toMatchObject({ setup: 1, feature: 1 })
    if (clause?.kind === 'clause') {
      expect(sources[clause.setup!]?.[clause.feature!]).toEqual({
        setupId: 'side',
        feature: { custom: 1 },
      })
    }
  })

  it('names no kernel once nothing is done, and skips no region it still states', () => {
    const done = made(applyDraftAction(draft, { kind: 'markDone', regions: [40] }, rules))
    expect(
      made(applyDraftAction(done, { kind: 'openRegions', regions: [40] }, rules)).doneKernel,
    ).toBeNull()
    const features = [
      { featureTag: 'pocket', regionIdxs: [6, 7], featureType: 'pocket', machiningDirection: up },
    ]
    const partly = { ...draft, done: [7], doneKernel: 'k1' }
    expect(specOf(partly, 'p', features).spec.setups?.[0]?.features).toEqual([{ regions: [6] }])
  })

  it('states a cut feature’s type with its regions until they change, and keeps it stored', () => {
    const cut = { regions: [30, 31], preparationId: 'a1', featureType: 'profile' }
    const typed = draftOf([setup3('top', up, [own(cut)])])
    const statedOf = (d: Constraints) => specOf(d, 'p1', []).spec.setups?.[0]?.features
    expect(statedOf(typed)).toEqual([{ regions: [30, 31], featureType: 'profile' }])
    expect(parseDraftPlan(typed)).toEqual({ mayAddSetups: false, setups: typed.setups })
    const onA1 = { ...rules, preparationId: 'a1' }
    const shrunk = made(applyDraftAction(typed, { kind: 'openRegions', regions: [31] }, onA1))
    expect(group(shrunk, 'top').custom).toEqual([{ regions: [30], preparationId: 'a1' }])
    const edited = made(
      applyDraftAction(
        typed,
        { kind: 'editFeature', setupId: 'top', feature: { custom: 0 }, regions: [30, 31, 32] },
        onA1,
      ),
    )
    expect(statedOf(edited)).toEqual([{ regions: [30, 31, 32] }])
  })

  it('says a spec holds more regions than the Engine takes, counting a region in two lists twice', () => {
    const stating = (count: number) =>
      specOf(
        two([], [], {
          top: [{ regions: Array.from({ length: count }, (_, i) => i), preparationId: 'p' }],
        }),
        'p',
        [],
      )
    // Each region is in the feature and exclusive to its setup: 2 × 10,000 is the most.
    expect(stating(10_000).tooManyRegions).toBe(false)
    expect(stating(10_001).tooManyRegions).toBe(true)
  })

  it('counts each stated thread entry as 50 regions, and at most 400 of them', () => {
    const threading = (holes: number, regions = 0) =>
      specOf(
        {
          mayAddSetups: false,
          setups: [setup3('top', up)],
          done: Array.from({ length: regions }, (_, i) => 100_000 + i),
          threads: Array.from({ length: holes }, (_, i) => ({
            regions: [i],
            preparationId: 'p',
            threading: null,
          })),
        },
        'p',
        [],
      )
    expect(threading(400).tooManyRegions).toBe(false)
    expect(threading(401).tooManyRegions).toBe(true)
    expect(threading(399, 50).tooManyRegions).toBe(false)
    expect(threading(399, 51).tooManyRegions).toBe(true)
  })

  it('refuses a stored setup’s own features that are not lists of the part’s regions', () => {
    const stored = (custom: Array<unknown>) => ({
      mayAddSetups: false,
      setups: [{ ...setup3('top', up), features: custom.map((each) => ({ custom: each })) }],
    })
    const refused = { invalid: { kind: 'notCustomFeatures' } }
    const prep = { preparationId: 'a1' }
    expect(parseDraftPlan(stored([{ regions: [], ...prep }]))).toEqual(refused)
    expect(parseDraftPlan(stored([{ regions: [2 ** 32], ...prep }]))).toEqual(refused)
    expect(parseDraftPlan(stored([{ regions: [1], featureType: 7, ...prep }]))).toEqual(refused)
    expect(parseDraftPlan(stored([{ regions: [1], preparationId: 'not-one' }]))).toEqual(refused)
    // No analysis numbers its regions: it could only be sent naming whatever faces they are now.
    expect(parseDraftPlan(stored([{ regions: [1] }]))).toEqual(refused)
    expect(
      parseDraftPlan(stored([{ regions: Array.from({ length: 20_001 }, (_, i) => i), ...prep }])),
    ).toEqual(refused)
    expect(
      parseDraftPlan(stored(Array.from({ length: 5001 }, () => ({ regions: [1], ...prep })))),
    ).toEqual({ invalid: { kind: 'notFeatures' } })
    expect(parseDraftPlan(stored([{ regions: [2 ** 32 - 1], ...prep }]))).toMatchObject({
      setups: [{ features: [{ custom: { regions: [2 ** 32 - 1], preparationId: 'a1' } }] }],
    })
  })
})
