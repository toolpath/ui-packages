/*
  Drafts as stored before the fixed hierarchy — a free tree of folders — and the part they were
  planned for, read by `upgrade.test.ts`. Plain data: the plan specs the old code built from each
  are pinned beside them there.
*/

const up = { x: 0, y: 0, z: 1 }
const down = { x: 0, y: 0, z: -1 }
const side = { x: 1, y: 0, z: 0 }
const front = { x: 0, y: 1, z: 0 }

/** The part's features the plan specs state, by tag. */
export const OLD_FEATURES = [
  { featureTag: 'a', regionIdxs: [1], featureType: 'face', machiningDirection: up },
  { featureTag: 'b', regionIdxs: [2], featureType: 'wall', machiningDirection: up },
  { featureTag: 'c', regionIdxs: [3], featureType: 'pocket', machiningDirection: side },
  { featureTag: 'd', regionIdxs: [4], featureType: 'blind_hole', machiningDirection: down },
  { featureTag: 'e', regionIdxs: [5, 6], featureType: 'slot', machiningDirection: front },
  { featureTag: 'f', regionIdxs: [7], featureType: 'face', machiningDirection: down },
]

/** Each old draft: its setups and `additionalDirections` as stored, and what it shows. */
export const OLD_DRAFTS = {
  /** One 3 axis setup, Toolpath adding none: the plainest draft there was. */
  singleSetup: {
    setups: [{ id: 'top', name: 'Top', direction: up, features: ['a', 'b'], groups: [] }],
    additionalDirections: [],
  },
  /**
   * Followers nested: a setup whose follower holds a follower; then a setup stored under `folders`,
   * as drafts once named them.
   */
  nestedGroups: {
    setups: [
      {
        id: 'top',
        name: 'Top',
        direction: up,
        features: ['a'],
        groups: [
          {
            id: 'walls',
            name: 'Walls',
            features: ['b'],
            groups: [{ id: 'deep', name: 'Deep', features: [], groups: [] }],
          },
        ],
      },
      { id: 'bottom', name: 'Bottom', direction: down, features: ['d'], folders: [] },
    ],
    additionalDirections: null,
  },
  /** An indexed setup with a follower and two tilts, then a 3 axis setup; additions unsaid. */
  indexedTilts: {
    setups: [
      {
        id: 'top',
        name: 'Top',
        direction: up,
        process: '3+2',
        features: ['a'],
        groups: [
          { id: 'walls', name: 'Walls', features: ['b'], groups: [] },
          { id: 'tilt', name: 'Tilt', direction: side, features: ['c'], groups: [] },
          { id: 'tilt2', name: 'Tilt 2', direction: front, features: ['e'], groups: [] },
        ],
      },
      { id: 'bottom', name: 'Bottom', direction: down, features: ['d'], groups: [] },
    ],
  },
  /** Followers with features pinned and features of their own, merged into their frame. */
  followersPinned: {
    setups: [
      {
        id: 'bottom',
        name: 'Bottom',
        direction: down,
        features: ['d'],
        groups: [
          {
            id: 'holes',
            name: 'Holes',
            features: ['f'],
            custom: [{ regions: [9, 8], preparationId: 'a1' }],
            groups: [],
          },
          {
            id: 'rest',
            name: 'Rest',
            features: [],
            custom: [{ regions: [10], preparationId: 'a1', featureType: 'face' }],
            groups: [],
          },
        ],
      },
    ],
    additionalDirections: [],
  },
  /** One setup, Toolpath adding setups only from the side. */
  additionsListed: {
    setups: [{ id: 'top', name: 'Top', direction: up, features: ['a'], groups: [] }],
    additionalDirections: [side],
  },
}

export type OldDraftName = keyof typeof OLD_DRAFTS

/** The part's own machine and crib, which every old setup was planned with. */
export const OLD_PART = {
  machineProfileId: 'm1',
  toolCrib: [{ kind: 'implicit' as const, id: 'lib1' }],
}
