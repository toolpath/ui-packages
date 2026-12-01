import { createHash } from 'node:crypto'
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
import { normalizeCrib } from '../../src/inputs/tool-crib'

/** The app's fingerprint: SHA-256 of the text, as `server/lib/plan-hash.ts` hashes it. */
const fingerprintOf = (part: FingerprintPart, draft: DraftRow | null) =>
  createHash('sha256')
    .update(fingerprintText(planInputsOf(part, draft)))
    .digest('hex')

/**
 * Parts and drafts with the fingerprint the quoting app's own `fingerprintOf(planInputsOf(…))` gave
 * for each, so a part fingerprinted here reads as the same inputs there.
 */
const SAMPLES: Array<{
  name: string
  part: FingerprintPart
  draft: DraftRow | null
  fingerprint: string
}> = [
  {
    name: 'never edited',
    part: {},
    draft: null,
    fingerprint: '8fd06d3b4e6fcbfb0516b2857a2be5dbe41911d5d10f6faeaf20d12aeb3f4cc1',
  },
  {
    name: 'every input',
    part: {
      machiningStock: { mode: 'automaticFlatBar', oversizeX: 2, snapZ: 0.5 },
      materialId: 'al-6061',
      machineProfileId: 'haas-vf2',
      toolCrib: [
        { kind: 'implicit', id: 'lib-b' },
        { kind: 'implicit', id: 'lib-a' },
      ],
    },
    draft: {
      setups: [
        {
          id: 'top',
          name: 'Top',
          direction: { x: 0, y: 0, z: 1 },
          features: ['pocket', 'bore'],
          groups: [],
        },
        {
          id: 'bottom',
          name: 'Bottom',
          direction: { x: 0, y: 0, z: -1 },
          features: ['chamfer'],
          groups: [],
        },
      ],
      doneRegions: [7, 3, 12],
      doneKernelVersion: 'k2',
      kernelVersion: 'k1',
    },
    fingerprint: '7e588d8b96b8f1dbd1ae320b13a6a6f384976186177994cde35bbb9ef4c9237a',
  },
  {
    name: 'every input, other order and names',
    part: {
      toolCrib: [
        { kind: 'implicit', id: 'lib-b' },
        { kind: 'implicit', id: 'lib-a' },
      ],
      machineProfileId: 'haas-vf2',
      materialId: 'al-6061',
      machiningStock: { snapZ: 0.5, oversizeX: 2, mode: 'automaticFlatBar' },
    },
    draft: {
      setups: [
        {
          id: 's1',
          name: 'Renamed',
          direction: { x: 0, y: 0, z: 1 },
          features: ['bore', 'pocket'],
          groups: [],
        },
        {
          id: 's2',
          name: 'Under',
          direction: { x: 0, y: 0, z: -1 },
          features: ['chamfer'],
          groups: [],
        },
      ],
      doneRegions: [12, 7, 3],
      doneKernelVersion: 'k2',
      kernelVersion: 'k1',
    },
    fingerprint: '7e588d8b96b8f1dbd1ae320b13a6a6f384976186177994cde35bbb9ef4c9237a',
  },
  {
    name: 'crib in another order',
    part: {
      machiningStock: { mode: 'automaticFlatBar', oversizeX: 2, snapZ: 0.5 },
      materialId: 'al-6061',
      machineProfileId: 'haas-vf2',
      toolCrib: [
        { kind: 'implicit', id: 'lib-a' },
        { kind: 'implicit', id: 'lib-b' },
      ],
    },
    draft: {
      setups: [
        {
          id: 'top',
          name: 'Top',
          direction: { x: 0, y: 0, z: 1 },
          features: ['pocket', 'bore'],
          groups: [],
        },
        {
          id: 'bottom',
          name: 'Bottom',
          direction: { x: 0, y: 0, z: -1 },
          features: ['chamfer'],
          groups: [],
        },
      ],
      doneRegions: [7, 3, 12],
      doneKernelVersion: 'k2',
      kernelVersion: 'k1',
    },
    fingerprint: 'ada223466f5e84c37f5bfa251effddc31a41f4288f888cbebf0cba08fdf06180',
  },
  {
    name: 'ignored before the kernel was kept',
    part: {
      machiningStock: {
        mode: 'fixedBox',
        dimensions: { x: 100, y: 60, z: 30 },
        position: 'modelCentered',
      },
    },
    draft: { setups: [], doneRegions: [4], doneKernelVersion: null, kernelVersion: 'k9' },
    fingerprint: 'c49fae396cde7efd0f63dd187caa23f30c09823057341e56b3f76d2db60a6131',
  },
  {
    name: 'an empty group in a setup',
    part: {},
    draft: {
      setups: [
        {
          id: 'top',
          name: 'Top',
          direction: { x: 0, y: 0, z: 1 },
          features: [],
          groups: [
            { id: 'holes', name: 'Holes', features: ['h1'], groups: [] },
            { id: 'empty', name: 'Empty', features: [], groups: [] },
          ],
        },
      ],
      doneRegions: [],
      doneKernelVersion: null,
      kernelVersion: 'k1',
    },
    fingerprint: 'c40557097220ebc06e6ef84417af32b1a222ccce046cf9477782cda052b94b5f',
  },
  {
    // Stored before groups were named so: the same inputs as its `groups` twin above.
    name: 'an empty group in a setup, stored under `folders`',
    part: {},
    draft: {
      setups: [
        {
          id: 'top',
          name: 'Top',
          direction: { x: 0, y: 0, z: 1 },
          features: [],
          folders: [
            { id: 'holes', name: 'Holes', features: ['h1'], folders: [] },
            { id: 'empty', name: 'Empty', features: [], folders: [] },
          ],
        },
      ] as unknown as DraftRow['setups'],
      doneRegions: [],
      doneKernelVersion: null,
      kernelVersion: 'k1',
    },
    fingerprint: 'c40557097220ebc06e6ef84417af32b1a222ccce046cf9477782cda052b94b5f',
  },
  {
    // A following group's own features join its frame's, with the analysis each was made on.
    name: 'features of a group’s own',
    part: {},
    draft: {
      setups: [
        {
          id: 'top',
          name: 'Top',
          direction: { x: 0, y: 0, z: 1 },
          features: ['h1'],
          custom: [{ regions: [9, 4], preparationId: 'prep-1' }],
          groups: [
            {
              id: 'holes',
              name: 'Holes',
              features: [],
              custom: [{ regions: [12], preparationId: 'prep-1' }],
              groups: [],
            },
          ],
        },
      ],
      doneRegions: [],
      doneKernelVersion: null,
      kernelVersion: 'k1',
    },
    fingerprint: 'a3b292ae0edb048463c6123692ed73055c35861150df46d360882fd441371676',
  },
]

describe('the fingerprint text', () => {
  it.each(SAMPLES)('hashes as the app’s does: $name', ({ part, draft, fingerprint }) => {
    expect(fingerprintOf(part, draft)).toBe(fingerprint)
  })

  it('reads features, faces and keys in any order, and no names, as the same inputs', () => {
    const [, every, reordered] = SAMPLES
    expect(fingerprintOf(reordered!.part, reordered!.draft)).toBe(
      fingerprintOf(every!.part, every!.draft),
    )
  })

  it('reads a group’s own feature made again on another analysis as other inputs', () => {
    const own = SAMPLES.find((sample) => sample.name === 'features of a group’s own')!
    const draft = own.draft!
    const remade = {
      ...draft,
      setups: draft.setups.map((setup) => ({
        ...setup,
        custom: [{ regions: [4, 9], preparationId: 'prep-2' }],
      })),
    }
    // Made again after a refusal for its analysis, it is sent again rather than left failed.
    expect(fingerprintOf(own.part, remade)).not.toBe(own.fingerprint)
  })

  it('reads a draft that lets Toolpath add no setup as other inputs, only with a setup stated', () => {
    const [, every] = SAMPLES
    const draft = every!.draft!
    expect(fingerprintOf(every!.part, { ...draft, additionalDirections: null })).toBe(
      every!.fingerprint,
    )
    expect(fingerprintOf(every!.part, { ...draft, additionalDirections: [] })).not.toBe(
      every!.fingerprint,
    )
    // With nothing stated, none added would plan nothing: Toolpath is let add any.
    const bare = { ...draft, setups: [] }
    expect(fingerprintOf(every!.part, { ...bare, additionalDirections: [] })).toBe(
      fingerprintOf(every!.part, bare),
    )
  })

  it('reads a draft stating threads as other inputs, and one stating none as it was', () => {
    const [, every] = SAMPLES
    const draft = every!.draft!
    expect(fingerprintOf(every!.part, { ...draft, threads: [] })).toBe(every!.fingerprint)
    const plain = [{ regions: [3], preparationId: 'prep-1', threading: null }]
    expect(fingerprintOf(every!.part, { ...draft, threads: plain })).not.toBe(every!.fingerprint)
  })

  it('reads the same threads stored in another order as the same inputs', () => {
    const [, every] = SAMPLES
    const draft = every!.draft!
    const threads = [
      { regions: [9], preparationId: 'prep-1', threading: null },
      { regions: [4, 3], preparationId: 'prep-1', threading: null },
    ]
    expect(fingerprintOf(every!.part, { ...draft, threads })).toBe(
      fingerprintOf(every!.part, {
        ...draft,
        threads: [{ ...threads[1]!, regions: [3, 4] }, threads[0]!],
      }),
    )
  })

  it('keeps the tool crib in its order: the first library is the one tried first', () => {
    const [, every, , crib] = SAMPLES
    expect(fingerprintOf(crib!.part, crib!.draft)).not.toBe(
      fingerprintOf(every!.part, every!.draft),
    )
  })

  it('reads a crib of implicit libraries alone as before explicit ones', () => {
    const every = SAMPLES[1]!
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
    expect(fingerprintText(planInputsOf({ toolCrib: normalizeCrib(toolCrib) }, null))).toBe(
      fingerprintText(planInputsOf({ toolCrib }, null)),
    )
  })

  it('reads an explicit entry by the version it names alone', () => {
    const text = (version: string) =>
      fingerprintText(
        planInputsOf(
          {
            toolCrib: [
              { kind: 'explicit', id: version },
              { kind: 'implicit', id: 'lib-a' },
            ],
          },
          null,
        ),
      )
    expect(text('v1')).toContain('"toolCrib":[{"explicit":"v1"},"lib-a"]')
    // Another version named is a change to the part; the same version is none.
    expect(text('v2')).not.toBe(text('v1'))
    expect(text('v1')).toBe(text('v1'))
  })
})

describe('a part’s inputs', () => {
  it('leave out the process its row was started from: provenance, not an input', () => {
    const part = {
      materialId: 'aluminium',
      machineProfileId: 'haas',
      toolCrib: [{ kind: 'implicit' as const, id: 'tools' }],
    }
    const started = { ...part, processId: 'three-axis' }
    const other = { ...part, processId: 'other' }
    expect(fingerprintOf(started, null)).toBe(fingerprintOf(part, null))
    expect(fingerprintOf(started, null)).toBe(fingerprintOf(other, null))
  })

  it('are none but its row’s, never edited', () => {
    expect(planInputsOf({}, null)).toEqual({
      statement: null,
      custom: null,
      additionalDirections: null,
      threads: null,
      done: null,
      stock: null,
      materialId: null,
      machineProfileId: null,
      toolCrib: [],
    })
  })

  it('name the kernel the faces were ignored on, or the plan’s where none was kept', () => {
    const row = { doneRegions: [4], doneKernelVersion: null, kernelVersion: 'k9' }
    expect(draftDone(row)).toEqual({ kernelVersion: 'k9', regions: [4] })
    expect(draftDone({ ...row, doneKernelVersion: 'k2' })).toEqual({
      kernelVersion: 'k2',
      regions: [4],
    })
    expect(draftDone({ ...row, kernelVersion: null })).toEqual({ kernelVersion: '', regions: [4] })
    expect(draftDone({ ...row, doneRegions: [] })).toBeNull()
  })

  it('send a fixed box only with a first group facing along an axis', () => {
    const box = SAMPLES[4]!
    expect(stockSent(box.part, box.draft)).toEqual(expect.any(String))
    expect(stockSent({}, box.draft)).toBeNull()
    const automatic = SAMPLES[1]!
    expect(stockSent(automatic.part, automatic.draft)).toEqual(automatic.part.machiningStock)
  })

  it('are planned from a body of the file, by its index alone, as its stock', () => {
    const box = SAMPLES[4]!
    const cut = {
      ...box.part,
      machiningStock: { mode: 'body' as const, bodyIndex: 3, shapeIndex: 1 },
    }
    // Sent by its index: no first folder is needed for a body, and its shape is never sent.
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
