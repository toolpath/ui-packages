import { describe, expect, it } from 'vitest'
import { planSpecOf, type SpecFeature } from '../../src/draft/custom'
import { down, draftOf, front, on, own, setup3, side, tag, tilting, up } from './build'

const features: Array<SpecFeature> = [
  { featureTag: 'a', regionIdxs: [1], featureType: 'face', machiningDirection: up },
  { featureTag: 'b', regionIdxs: [2], featureType: 'pocket', machiningDirection: side },
  { featureTag: 'c', regionIdxs: [3], featureType: 'blind_hole', machiningDirection: down },
  { featureTag: 'd', regionIdxs: [4], featureType: 'slot', machiningDirection: front },
  { featureTag: 'e', regionIdxs: [5, 6], featureType: 'boss', machiningDirection: side },
]
const specOf = (draft: Parameters<typeof planSpecOf>[0]) => planSpecOf(draft, 'a1', features).spec

describe('planSpecOf', () => {
  it('states no empty frame: a draft with and without them states the same spec', () => {
    const plain = draftOf([tilting('t', up, ['a', tag('b', side)])])
    const empty = draftOf([
      tilting('t', up, ['a', tag('b', side)], { frames: [front, up, side, down] }),
    ])
    expect(specOf(empty)).toEqual(specOf(plain))
  })

  it('states one 3 axis setup as one setup, carrying its workholding', () => {
    expect(specOf(draftOf([setup3('top', up, ['a'])]))).toEqual({
      preparationId: 'a1',
      setups: [
        {
          direction: up,
          workholding: 'syntheticVise',
          features: [{ regions: [1], featureType: 'face' }],
        },
      ],
      additionalDirections: [],
    })
  })

  it('states every setup in one spec, in order, whatever its machine, with the faces ignored', () => {
    expect(
      specOf({
        ...draftOf([
          setup3('top', up, ['a']),
          ...on({ machineProfileId: 'm2' }, setup3('bottom', down, ['c'])),
        ]),
        done: [9],
      }),
    ).toEqual({
      preparationId: 'a1',
      skippedRegions: [9],
      setups: [
        {
          direction: up,
          workholding: 'syntheticVise',
          features: [{ regions: [1], featureType: 'face' }],
        },
        {
          direction: down,
          workholding: 'syntheticVise',
          features: [{ regions: [3], featureType: 'blind_hole' }],
        },
      ],
      additionalDirections: [],
    })
  })

  it('states each setup with its own workholding: a vise, then a vacuum table', () => {
    const spec = specOf(
      draftOf([setup3('top', up), setup3('bottom', down, [], { workholding: 'vacuumTable' })]),
    )
    expect(spec.setups!.map(({ direction, workholding }) => [direction, workholding])).toEqual([
      [up, 'syntheticVise'],
      [down, 'vacuumTable'],
    ])
  })

  it('states a vise grip only on a setup stating one', () => {
    const spec = specOf(
      draftOf([setup3('top', up), setup3('bottom', down, [], { viseGrip: { min: 4, max: 12 } })]),
    )
    expect(spec.setups![0]).not.toHaveProperty('viseGrip')
    expect(spec.setups![1]!.viseGrip).toEqual({ min: 4, max: 12 })
  })

  it('states a 3+2 setup as one setup, each tilted feature with its direction', () => {
    const spec = specOf(
      draftOf([
        tilting('top', up, [
          tag('b', side),
          'a',
          tag('d', front),
          own({ regions: [5], preparationId: 'a1' }, side),
        ]),
        setup3('front', front),
      ]),
    )
    expect(spec.setups).toEqual([
      {
        direction: up,
        workholding: 'syntheticVise',
        exclusiveRegions: [5],
        features: [
          { regions: [2], featureType: 'pocket', direction: side },
          { regions: [1], featureType: 'face' },
          { regions: [4], featureType: 'slot', direction: front },
          // Typed by the reading from its own direction, not the setup's.
          { regions: [5], direction: side },
        ],
      },
      { direction: front, workholding: 'syntheticVise' },
    ])
  })

  it('types one of a setup’s own by the reading from its direction', () => {
    const regions = { regions: [5, 6], preparationId: 'a1' }
    const spec = specOf(draftOf([tilting('top', up, [own(regions, side), own(regions)])]))
    expect(spec.setups![0]!.features).toEqual([
      { regions: [5, 6], featureType: 'boss', direction: side },
      { regions: [5, 6] },
    ])
  })

  it('states a 3+2 setup with no features as one stating none, for Toolpath to tilt', () => {
    expect(specOf(draftOf([tilting('top', up)])).setups).toEqual([
      { direction: up, workholding: 'syntheticVise' },
    ])
  })

  it('lets Toolpath add setups in any direction after the last, where the plan says so', () => {
    const adding = (mayAddSetups: boolean) =>
      specOf(
        draftOf(
          [setup3('top', up), ...on({ machineProfileId: 'm2' }, setup3('bottom', down))],
          mayAddSetups,
        ),
      ).additionalDirections
    expect(adding(true)).toBeUndefined()
    expect(adding(false)).toEqual([])
  })

  describe('a plan of no setups', () => {
    const ofNone = (done: Array<number>, holes: number) =>
      planSpecOf(
        {
          ...draftOf([], false),
          done,
          threads: Array.from({ length: holes }, (_, i) => ({
            regions: [i],
            preparationId: 'a1',
            threading: null,
          })),
        },
        'a1',
        features,
      )

    it('states the faces ignored and the threads, no setups, and lets Toolpath add any', () => {
      const { spec } = ofNone([9, 4], 1)
      expect(spec).toEqual({
        preparationId: 'a1',
        skippedRegions: [4, 9],
        regionThreading: [{ region: 0, threading: null }],
      })
      expect('setups' in spec).toBe(false)
    })

    it('holds it to the regions the Engine takes in one spec', () => {
      expect(ofNone([], 400).tooManyRegions).toBe(false)
      expect(ofNone([], 401).tooManyRegions).toBe(true)
    })
  })

  it('says where each feature came from, and what the part does not have', () => {
    const stated = planSpecOf(
      draftOf([setup3('top', up, ['a', 'zz', own({ regions: [7], preparationId: 'a1' })])]),
      'a1',
      features,
    )
    expect(stated.sources).toEqual([
      [
        { setupId: 'top', feature: { tag: 'a' } },
        { setupId: 'top', feature: { custom: 2 } },
      ],
    ])
    expect(stated.unstated).toEqual([{ setupId: 'top', tag: 'zz' }])
    expect(stated.spec.setups![0]!.exclusiveRegions).toEqual([7])
  })

  it('makes a region exclusive to its setup only where no setup of any group states it too', () => {
    const mine = (regions: Array<number>) => own({ regions, preparationId: 'a1' })
    const spec = specOf(
      draftOf([
        tilting('top', up, [mine([7, 8]), { ...mine([9]), direction: side }]),
        ...on({ machineProfileId: 'm2' }, setup3('bottom', down, [mine([8])])),
      ]),
    )
    expect(spec.setups!.map((each) => each.exclusiveRegions)).toEqual([[7, 9], undefined])
  })
})
