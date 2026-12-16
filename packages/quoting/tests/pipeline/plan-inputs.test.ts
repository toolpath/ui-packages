import { createHash } from 'node:crypto'
import type { DraftSetup, PlanDirection, Workholding } from '@toolpath/plan'
import { describe, expect, it } from 'vitest'
import {
  draftDone,
  fingerprintText,
  planInputsOf,
  stockOf,
  stockSent,
  type DraftRow,
  type FingerprintPart,
} from '../../src/pipeline'
import { normalizeCrib, type ToolCrib } from '../../src/inputs/tool-crib'
import { NO_FIRST_SETUP } from '../../src/inputs/stock'

/** The app's fingerprint: SHA-256 of the text, as `server/lib/plan-hash.ts` hashes it. */
const fingerprintOf = (part: FingerprintPart, draft: DraftRow | null) =>
  createHash('sha256')
    .update(fingerprintText(planInputsOf(part, draft)))
    .digest('hex')

const up = { x: 0, y: 0, z: 1 }
const down = { x: 0, y: 0, z: -1 }
const side = { x: 1, y: 0, z: 0 }

/** A 3 axis setup on no machine with no crib, held as `workholding`, stating `features`. */
const setup3 = (
  id: string,
  direction: PlanDirection,
  features: Array<string>,
  workholding: Workholding = 'syntheticVise',
): DraftSetup => ({
  id,
  name: id,
  machineProfileId: '',
  toolCrib: [],
  workholding,
  process: '3axis',
  direction,
  features: features.map((tag) => ({ tag })),
})

/** Setups on one machine with one crib: one group, held alike. */
const on = (
  machineProfileId: string,
  toolCrib: ToolCrib,
  setups: Array<DraftSetup>,
): Array<DraftSetup> => setups.map((setup) => ({ ...setup, machineProfileId, toolCrib }))

const row = (
  setups: Array<DraftSetup>,
  fields: Partial<Omit<DraftRow, 'setups'>> = {},
): DraftRow => ({
  setups,
  mayAddSetups: true,
  doneRegions: [],
  doneKernelVersion: null,
  kernelVersion: 'k1',
  ...fields,
})

/** A part with no machine and no crib of its own. */
const NONE: FingerprintPart = { machineProfileId: null, toolCrib: null }

const cribBA: ToolCrib = [
  { kind: 'implicit', id: 'lib-b' },
  { kind: 'implicit', id: 'lib-a' },
]

/**
 * Parts and drafts with the fingerprint `origin/main`'s `fingerprintOf(planInputsOf(…))` gave for
 * the same part and its draft stored as setups (the machine and crib then the part's), so a plan
 * made before setups had their machines reads as of the inputs as they stand.
 */
const SAMPLES: Array<{
  name: string
  part: FingerprintPart
  draft: DraftRow | null
  fingerprint: string
}> = [
  {
    name: 'never edited',
    part: NONE,
    draft: null,
    fingerprint: '8fd06d3b4e6fcbfb0516b2857a2be5dbe41911d5d10f6faeaf20d12aeb3f4cc1',
  },
  {
    name: 'every input',
    part: {
      ...NONE,
      machiningStock: { mode: 'automaticFlatBar', oversizeX: 2, snapZ: 0.5 },
      materialId: 'al-6061',
    },
    draft: row(
      on('haas-vf2', cribBA, [
        setup3('top', up, ['pocket', 'bore']),
        setup3('bottom', down, ['chamfer']),
      ]),
      { doneRegions: [7, 3, 12], doneKernelVersion: 'k2' },
    ),
    fingerprint: '7e588d8b96b8f1dbd1ae320b13a6a6f384976186177994cde35bbb9ef4c9237a',
  },
  {
    name: 'every input, other order and names',
    part: {
      ...NONE,
      materialId: 'al-6061',
      machiningStock: { snapZ: 0.5, oversizeX: 2, mode: 'automaticFlatBar' },
    },
    draft: row(
      on('haas-vf2', cribBA, [
        setup3('s1', up, ['bore', 'pocket']),
        setup3('s2', down, ['chamfer']),
      ]),
      { doneRegions: [12, 7, 3], doneKernelVersion: 'k2' },
    ),
    fingerprint: '7e588d8b96b8f1dbd1ae320b13a6a6f384976186177994cde35bbb9ef4c9237a',
  },
  {
    name: 'crib in another order',
    part: {
      ...NONE,
      machiningStock: { mode: 'automaticFlatBar', oversizeX: 2, snapZ: 0.5 },
      materialId: 'al-6061',
    },
    draft: row(
      on('haas-vf2', [...cribBA].reverse(), [
        setup3('top', up, ['pocket', 'bore']),
        setup3('bottom', down, ['chamfer']),
      ]),
      { doneRegions: [7, 3, 12], doneKernelVersion: 'k2' },
    ),
    fingerprint: 'ada223466f5e84c37f5bfa251effddc31a41f4288f888cbebf0cba08fdf06180',
  },
  {
    name: 'ignored before the kernel was kept',
    part: {
      ...NONE,
      machiningStock: {
        mode: 'fixedBox',
        dimensions: { x: 100, y: 60, z: 30 },
        position: 'modelCentered',
      },
    },
    draft: row([], { doneRegions: [4], kernelVersion: 'k9' }),
    fingerprint: 'c49fae396cde7efd0f63dd187caa23f30c09823057341e56b3f76d2db60a6131',
  },
  {
    // Stored then as a setup with a folder of its features and an empty one: one frame now.
    name: 'a setup’s features, once in a folder',
    part: NONE,
    draft: row([setup3('top', up, ['h1'])]),
    fingerprint: 'c40557097220ebc06e6ef84417af32b1a222ccce046cf9477782cda052b94b5f',
  },
  {
    // Stored then as a setup's own feature and a following folder's: the setup's own now.
    name: 'features of a setup’s own',
    part: NONE,
    draft: row([
      {
        ...setup3('top', up, ['h1']),
        features: [
          { tag: 'h1' },
          { custom: { regions: [9, 4], preparationId: 'prep-1' } },
          { custom: { regions: [12], preparationId: 'prep-1' } },
        ],
      },
    ]),
    fingerprint: 'a3b292ae0edb048463c6123692ed73055c35861150df46d360882fd441371676',
  },
]

const sample = (name: string) => SAMPLES.find((each) => each.name === name)!

describe('the fingerprint text', () => {
  it.each(SAMPLES)('hashes as origin/main did: $name', ({ part, draft, fingerprint }) => {
    expect(fingerprintOf(part, draft)).toBe(fingerprint)
  })

  it('reads a draft of no setups, of a part with no machine or crib, as none', () => {
    expect(fingerprintOf(NONE, row([]))).toBe(sample('never edited').fingerprint)
    expect(fingerprintOf(NONE, row([], { mayAddSetups: false }))).toBe(
      sample('never edited').fingerprint,
    )
  })

  it('reads a setup’s own feature made again on another analysis as other inputs', () => {
    const own = sample('features of a setup’s own')
    const remade = row([
      {
        ...setup3('top', up, ['h1']),
        features: [{ tag: 'h1' }, { custom: { regions: [4, 9], preparationId: 'prep-2' } }],
      },
    ])
    // Made again after a refusal for its analysis, it is sent again rather than left failed.
    expect(fingerprintOf(own.part, remade)).not.toBe(own.fingerprint)
  })

  it('reads a plan that lets Toolpath add no setup as other inputs, only with a setup stated', () => {
    const every = sample('every input')
    expect(fingerprintOf(every.part, { ...every.draft!, mayAddSetups: false })).not.toBe(
      every.fingerprint,
    )
    // With nothing stated, none added would plan nothing: Toolpath is let add any.
    const bare = (mayAddSetups: boolean) =>
      fingerprintOf(every.part, { ...every.draft!, setups: [], mayAddSetups })
    expect(bare(false)).toBe(bare(true))
  })

  it('reads a draft stating threads as other inputs, and one stating none as it was', () => {
    const every = sample('every input')
    const draft = every.draft!
    expect(fingerprintOf(every.part, { ...draft, threads: [] })).toBe(every.fingerprint)
    const plain = [{ regions: [3], preparationId: 'prep-1', threading: null }]
    expect(fingerprintOf(every.part, { ...draft, threads: plain })).not.toBe(every.fingerprint)
  })

  it('reads the same threads stored in another order as the same inputs', () => {
    const every = sample('every input')
    const draft = every.draft!
    const threads = [
      { regions: [9], preparationId: 'prep-1', threading: null },
      { regions: [4, 3], preparationId: 'prep-1', threading: null },
    ]
    expect(fingerprintOf(every.part, { ...draft, threads })).toBe(
      fingerprintOf(every.part, {
        ...draft,
        threads: [{ ...threads[1]!, regions: [3, 4] }, threads[0]!],
      }),
    )
  })

  it('keeps the tool crib in its order: the first library is the one tried first', () => {
    expect(sample('crib in another order').fingerprint).not.toBe(sample('every input').fingerprint)
  })

  it('reads a crib of implicit libraries alone as before explicit ones', () => {
    const every = sample('every input')
    expect(fingerprintText(planInputsOf(every.part, every.draft))).toBe(
      '{"done":{"kernelVersion":"k2","regions":[3,7,12]},"machineProfileId":"haas-vf2",' +
        '"materialId":"al-6061","statement":[[{"direction":{"x":0,"y":0,"z":1},' +
        '"features":["bore","pocket"]}],[{"direction":{"x":0,"y":0,"z":-1},' +
        '"features":["chamfer"]}]],"stock":{"mode":"automaticFlatBar","oversizeX":2,"snapZ":0.5},' +
        '"toolCrib":["lib-b","lib-a"]}',
    )
  })

  it('reads a crib saved longer than sixteen, kept as every crib is, as it was', () => {
    const toolCrib = Array.from({ length: 17 }, (_, index) => ({
      kind: 'implicit' as const,
      id: `lib-${index}`,
    }))
    expect(
      fingerprintText(planInputsOf({ ...NONE, toolCrib: normalizeCrib(toolCrib) }, row([]))),
    ).toBe(fingerprintText(planInputsOf({ ...NONE, toolCrib }, row([]))))
  })

  it('reads an explicit entry by the version it names alone', () => {
    const text = (version: string) =>
      fingerprintText(
        planInputsOf(
          {
            ...NONE,
            toolCrib: [
              { kind: 'explicit', id: version },
              { kind: 'implicit', id: 'lib-a' },
            ],
          },
          row([]),
        ),
      )
    expect(text('v1')).toContain('"toolCrib":[{"explicit":"v1"},"lib-a"]')
    // Another version named is a change to the part; the same version is none.
    expect(text('v2')).not.toBe(text('v1'))
    expect(text('v1')).toBe(text('v1'))
  })
})

describe('one group held in a vise, as origin/main fingerprinted the part and its setups', () => {
  /*
    Each text is what `origin/main`'s `fingerprintText(planInputsOf(part, draft))` gave for the
    same part — machine `m1`, crib `lib-a` then version `v1` — and its draft stored as setups.
  */
  const crib: ToolCrib = [
    { kind: 'implicit', id: 'lib-a' },
    { kind: 'explicit', id: 'v1' },
  ]
  const part = { materialId: 'al', machiningStock: null, machineProfileId: 'm1', toolCrib: crib }
  const text = (setups: Array<DraftSetup>, mayAddSetups = true) =>
    fingerprintText(planInputsOf(part, row(on('m1', crib, setups), { mayAddSetups })))
  const tail = '"stock":null,"toolCrib":["lib-a",{"explicit":"v1"}]}'
  const head = '"done":null,"machineProfileId":"m1","materialId":"al"'

  it('reads one with no setup as a part never planned by hand', () => {
    const none = `{${head},"statement":null,${tail}`
    expect(text([])).toBe(none)
    expect(text([], false)).toBe(none)
  })

  it('reads one 3 axis setup as one setup', () => {
    expect(text([setup3('s', up, ['b', 'a'])])).toBe(
      `{${head},"statement":[[{"direction":{"x":0,"y":0,"z":1},"features":["a","b"]}]],${tail}`,
    )
    expect(text([setup3('s', up, ['b', 'a'])], false)).toBe(
      `{"additionalDirections":[],${head},` +
        `"statement":[[{"direction":{"x":0,"y":0,"z":1},"features":["a","b"]}]],${tail}`,
    )
  })

  it('reads two setups as two', () => {
    expect(text([setup3('s', up, ['a']), setup3('t', down, ['c'])])).toBe(
      `{${head},"statement":[[{"direction":{"x":0,"y":0,"z":1},"features":["a"]}],` +
        `[{"direction":{"x":0,"y":0,"z":-1},"features":["c"]}]],${tail}`,
    )
  })

  it('reads a 3+2 setup as each setup on its own, its tilts each a setup of the statement', () => {
    const tilted: DraftSetup = {
      ...setup3('s', up, []),
      process: '3+2',
      features: [
        { tag: 'a' },
        { tag: 'd', direction: side },
        { custom: { regions: [9, 4], preparationId: 'p' }, direction: side },
      ],
    }
    const setups =
      '"setups":[{"frames":2,"machineProfileId":"m1","process":"3+2",' +
      '"toolCrib":["lib-a",{"explicit":"v1"}],"workholding":"syntheticVise"}]'
    expect(text([tilted])).toBe(
      `{"custom":[{"direction":{"x":1,"y":0,"z":0},"features":[{"preparationId":"p","regions":[4,9]}]}],` +
        `"done":null,"machineProfileId":null,"materialId":"al",${setups},` +
        `"statement":[[{"direction":{"x":0,"y":0,"z":1},"features":["a"]}],` +
        `[{"direction":{"x":1,"y":0,"z":0},"features":["d"]}]],"stock":null,"toolCrib":[]}`,
    )
    // The same features of a 3 axis setup and one held the tilt's way, as before setups tilted,
    // are other inputs: a 3+2 setup is sent its machine's tilt.
    const before = [
      setup3('s', up, ['a']),
      {
        ...setup3('t', side, ['d']),
        features: [{ tag: 'd' }, { custom: { regions: [4, 9], preparationId: 'p' } }],
      },
    ]
    expect(text([tilted])).not.toBe(text(before))
    // Where its features are stated, not their order, is read.
    expect(text([{ ...tilted, features: [...tilted.features].reverse() }])).toBe(text([tilted]))
  })

  it('reads a 3+2 setup’s frames as it reads its features: stored or not, an empty one is no input', () => {
    const tilted: DraftSetup = {
      ...setup3('s', up, []),
      process: '3+2',
      features: [{ tag: 'a' }, { tag: 'd', direction: side }],
    }
    const front = { x: 0, y: 1, z: 0 }
    // Stored before frames were, stored as read, and with empty frames added or aimed elsewhere.
    expect(text([{ ...tilted, frames: [up, side] }])).toBe(text([tilted]))
    expect(text([{ ...tilted, frames: [up, front, side] }])).toBe(text([tilted]))
    expect(text([{ ...tilted, frames: [up, side, down] }])).toBe(text([tilted]))
    expect(text([{ ...setup3('e', up, []), process: '3+2', frames: [side] }])).toBe(
      text([{ ...setup3('e', up, []), process: '3+2' }]),
    )
  })
})

describe('setups’ settings in the fingerprint', () => {
  const every = sample('every input')
  const [top, bottom] = every.draft!.setups
  const print = (setups: Array<DraftSetup>, mayAddSetups = true) =>
    fingerprintOf(every.part, { ...every.draft!, setups, mayAddSetups })

  it('reads a setup’s machine, its crib, its workholding and whether Toolpath may add setups', () => {
    const prints = [
      print([top!, bottom!]),
      print(on('other', cribBA, [top!, bottom!])),
      print(on('haas-vf2', [{ kind: 'implicit', id: 'lib-c' }], [top!, bottom!])),
      print([top!, bottom!], false),
      print([{ ...top!, workholding: 'vacuumTable' }, bottom!]),
    ]
    expect(new Set(prints).size).toBe(prints.length)
    expect(prints[0]).toBe(every.fingerprint)
  })

  it('reads each setup’s settings where the setups make two groups, never their names', () => {
    const two = [top!, { ...bottom!, machineProfileId: 'm2' }]
    expect(print(two)).not.toBe(every.fingerprint)
    expect(print([top!, { ...two[1]!, name: 'Renamed' }])).toBe(print(two))
    expect(planInputsOf(every.part, { ...every.draft!, setups: two })).toMatchObject({
      machineProfileId: null,
      toolCrib: [],
      additionalDirections: null,
      setups: [
        { machineProfileId: 'haas-vf2', toolCrib: cribBA, workholding: 'syntheticVise', frames: 1 },
        { machineProfileId: 'm2', toolCrib: cribBA, workholding: 'syntheticVise', frames: 1 },
      ],
    })
    expect(
      planInputsOf(every.part, { ...every.draft!, setups: two, mayAddSetups: false })
        .additionalDirections,
    ).toEqual([])
    // Where they split is read too.
    const third = { ...setup3('side', side, ['slot']), machineProfileId: 'm2', toolCrib: cribBA }
    expect(print([top!, { ...bottom!, machineProfileId: 'm2' }, third])).not.toBe(
      print([top!, bottom!, third]),
    )
  })

  it('reads a vise grip only where a setup states one, every other draft’s text as it was', () => {
    const grip = { min: 4, max: 12 }
    const two = [top!, { ...bottom!, machineProfileId: 'm2' }]
    const text = (setups: Array<DraftSetup>) =>
      fingerprintText(planInputsOf(every.part, { ...every.draft!, setups }))
    // The samples above hash as before; no draft stating no grip names one.
    for (const each of SAMPLES) {
      expect(fingerprintText(planInputsOf(each.part, each.draft))).not.toContain('viseGrip')
    }
    expect(text(two)).not.toContain('viseGrip')
    // Stated, one group in a vise reads setup by setup, and each grip is read.
    const gripped = [
      { ...top!, viseGrip: grip },
      { ...bottom!, viseGrip: grip },
    ]
    expect(print(gripped)).not.toBe(every.fingerprint)
    expect(text(gripped)).toContain(
      '{"frames":1,"machineProfileId":"haas-vf2","toolCrib":["lib-b","lib-a"],"viseGrip":{"max":12,"min":4},"workholding":"syntheticVise"}',
    )
    expect(print([top!, { ...two[1]!, viseGrip: grip }])).not.toBe(print(two))
    expect(print(gripped.map((each) => ({ ...each, viseGrip: { min: 4, max: 11 } })))).not.toBe(
      print(gripped),
    )
  })

  it('reads one group held otherwise than in a vise setup by setup, crib by its ids', () => {
    const held = on('haas-vf2', cribBA, [
      { ...top!, workholding: 'thinAir' as const },
      { ...bottom!, workholding: 'thinAir' as const },
    ])
    expect(fingerprintText(planInputsOf(every.part, { ...every.draft!, setups: held }))).toContain(
      '"setups":[' +
        '{"frames":1,"machineProfileId":"haas-vf2","toolCrib":["lib-b","lib-a"],"workholding":"thinAir"},' +
        '{"frames":1,"machineProfileId":"haas-vf2","toolCrib":["lib-b","lib-a"],"workholding":"thinAir"}]',
    )
  })
})

describe('a part’s inputs', () => {
  it('are none but its row’s, never edited', () => {
    expect(planInputsOf(NONE, null)).toEqual({
      statement: null,
      custom: null,
      additionalDirections: null,
      threads: null,
      done: null,
      stock: null,
      materialId: null,
      machineProfileId: null,
      toolCrib: [],
      setups: null,
    })
  })

  it('name the kernel the faces were ignored on, or the plan’s where none was kept', () => {
    const done = { doneRegions: [4], doneKernelVersion: null, kernelVersion: 'k9' }
    expect(draftDone(done)).toEqual({ kernelVersion: 'k9', regions: [4] })
    expect(draftDone({ ...done, doneKernelVersion: 'k2' })).toEqual({
      kernelVersion: 'k2',
      regions: [4],
    })
    expect(draftDone({ ...done, kernelVersion: null })).toEqual({ kernelVersion: '', regions: [4] })
    expect(draftDone({ ...done, doneRegions: [] })).toBeNull()
  })

  it('send a fixed box only with a first setup facing along an axis', () => {
    const box = sample('ignored before the kernel was kept')
    expect(stockSent(box.part, box.draft)).toBe(NO_FIRST_SETUP)
    expect(stockSent({}, box.draft)).toBeNull()
    const automatic = sample('every input')
    expect(stockSent(automatic.part, automatic.draft)).toEqual(automatic.part.machiningStock)
  })

  it('place a fixed box along the first frame of the first setup, whatever group it is in', () => {
    const box = sample('ignored before the kernel was kept').part
    const first = row([setup3('s', side, []), ...on('m2', [], [setup3('u', up, [])])])
    expect(stockSent(box, first)).toMatchObject({ dimensions: { x: 60, y: 30, z: 100 } })
  })

  it('are planned with the part’s own machine and crib where the draft states no setup', () => {
    const part = { machineProfileId: 'm1', toolCrib: cribBA }
    const own = {
      machineProfileId: 'm1',
      toolCrib: cribBA,
      additionalDirections: null,
      setups: null,
    }
    expect(planInputsOf(part, null)).toMatchObject(own)
    expect(planInputsOf(part, row([], { mayAddSetups: false }))).toMatchObject(own)
    // With setups, their own: the part's machine and crib are not read.
    const stated = row(on('m2', [], [setup3('s', up, [])]), { mayAddSetups: false })
    expect(planInputsOf(part, stated)).toMatchObject({
      machineProfileId: 'm2',
      toolCrib: [],
      additionalDirections: [],
      setups: null,
    })
  })

  it('are planned from a body of the file, by its index alone, as its stock', () => {
    const box = sample('ignored before the kernel was kept')
    const cut = {
      ...box.part,
      machiningStock: { mode: 'body' as const, bodyIndex: 3, shapeIndex: 1 },
    }
    // Sent by its index: no first setup is needed for a body, and its shape is never sent.
    expect(stockSent(cut, box.draft)).toEqual({ mode: 'body', bodyIndex: 3 })
    expect(stockOf(cut)).toEqual({ mode: 'body', bodyIndex: 3 })
    expect(planInputsOf(cut, box.draft).stock).toEqual({ mode: 'body', bodyIndex: 3 })
    expect(fingerprintOf(cut, box.draft)).not.toBe(fingerprintOf(box.part, box.draft))
    // Fingerprinted as a body was before its shape was kept with it.
    expect(fingerprintText(planInputsOf(cut, box.draft))).toContain(
      '"stock":{"bodyIndex":3,"mode":"body"}',
    )
    expect(
      fingerprintOf(
        { ...cut, machiningStock: { ...cut.machiningStock, shapeIndex: null } },
        box.draft,
      ),
    ).toBe(fingerprintOf(cut, box.draft))
  })
})
