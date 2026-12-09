import { describe, expect, it } from 'vitest'
import {
  FILE_KIND,
  llmRulePrompt,
  parseRuleSetFile,
  serializeRuleSet,
  type Rule,
} from '@toolpath/rules'
import { metricInfo, MILLING_RULES } from '../../src/model/dfm-metrics.js'
import { TURNING_RULES } from '../../src/model/turning-metrics.js'

/*
 * Feature rules in `@toolpath/rules`' rule-set file, and the file across the
 * released CAD Viewer 1.2.0 both ways (spec D-34): a file written now imports
 * its plain feature rules there, and a file it wrote reads here.
 */

const rules: Rule[] = [
  {
    id: 'a',
    target: 'feature',
    subject: 'hole',
    metric: 'ld',
    op: 'gte',
    value: 8,
    color: 'yellow',
    note: 'Needs the long drill',
  },
  {
    id: 'b',
    target: 'feature',
    subject: 'milled',
    metric: 'ld',
    op: 'between',
    min: 4,
    max: 8,
    minInclusive: true,
    maxInclusive: false,
    color: 'orange',
  },
]

/*
 * CAD Viewer 1.2.0's file reader, copied from its released bundle (the
 * import's `parseRuleSetFile` and the `parseRules` it calls), with the
 * subjects and measures it knew. Every measure it knew is still in `MILLING_RULES`, with the
 * same quantity and sign, so a measure's kind is read from there. It ignores
 * `kind`, `version`, `target`, `note` and fields it does not know. Left out:
 * its random fresh ids, and its mapping of an older palette's hex onto its
 * own, which only changes colours this test does not compare.
 */
const RELEASED_SUBJECTS = [
  ...['any', 'milled', 'drilled', 'hole', 'threadedHole', 'pocket', 'slot', 'undercut', 'boss'],
  ...['countersink', 'profile', 'contour', 'wall', 'face', 'fillet', 'chamfer'],
  ...[
    'through_hole',
    'blind_hole',
    'filleted_blind_hole',
    'tapered_through_hole',
    'threaded_through_hole',
    'threaded_blind_hole',
    'synthetic_hole',
    'thread',
    'sink',
    'back_sink',
    'pocket',
    'open_pocket',
    'through_pocket',
    'filleted_pocket',
    'filleted_open_pocket',
    'boss',
    'filleted_boss',
    'wall',
    'face',
    'slanted_face',
    'profile',
    'chamfer',
    'back_chamfer',
    'fillet',
    'inner_fillet',
    'outer_fillet',
    'contour_surface',
    'u_slot',
    'undercut_wall',
    'undercut_tslot',
    'undercut_filleted_tslot',
    'undercut_dovetail',
    'undercut_filleted_dovetail',
  ].map((kind) => `type:${kind}`),
]
const RELEASED_METRICS = [
  ...['present', 'ld', 'featureLd', 'depthBelowTop', 'featureDepth', 'faceCount', 'zMin', 'zMax'],
  ...['extendedZMin', 'extendedZMax', 'reachHeight', 'maxTool', 'cornerRadius'],
  ...['maxToolSomewhere', 'maxToolDeviate', 'maxToolAdaptive', 'terminalCornerRadius'],
  ...['maxBottomDiameter', 'pinchPoints', 'pinchDiameter', 'sharpCorner', 'noToolFits', 'tilted'],
  ...['surfaceArea', 'projectedFloorArea', 'projectedWallArea', 'floorArea', 'wallArea'],
  ...['filletArea', 'chamferArea', 'contourArea', 'hasFloor', 'hasWall', 'axialStock'],
  ...['radialStock', 'tolIgnore', 'tolDeviate', 'tolMax', 'passLength', 'diameter', 'coneAngle'],
  ...['counterbore', 'maxSpot', 'minDrill', 'maxDrill', 'maxEndmill', 'floorFillet'],
  ...['filletHeight', 'threaded', 'threadPitch', 'threadDiameter', 'threadMinorMin'],
  ...['threadMinorMax', 'threadMajorMin', 'threadPercentage', 'chamferAngle', 'chamferSlant'],
  ...['chamferRoom', 'openPocketEdge', 'countersink', 'countersinkOuter', 'countersinkInner'],
  ...['topFace', 'facing', 'modifiedProfile', 'surfaceRadius', 'maxStepdown', 'cuspHeight'],
  ...['surfaceSharpCorner', 'ballOnly', 'fitCornerRadius', 'fitToolDiameter', 'fitToolBottom'],
  ...['undercutDepth', 'maxEntry', 'closedSlot', 'externalUndercut', 'taper', 'floorWidth'],
  ...['topOpening', 'bottomOpening', 'invalidDovetail'],
]
const RELEASED_OPS = ['gte', 'gt', 'lte', 'lt', 'eq', 'ne', 'between']
const RELEASED_COLOR = /^#[0-9a-f]{6}$/i

const releasedMetric = (key: string) =>
  RELEASED_METRICS.includes(key) ? metricInfo(key, MILLING_RULES) : undefined

const releasedValue = (value: unknown, metric: { signed?: true; quantity: string }): boolean =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  (value >= 0 || metric.signed === true) &&
  (metric.quantity !== 'count' || Number.isInteger(value))

const releasedRule = (raw: unknown): Record<string, unknown> | null => {
  if (!raw || typeof raw !== 'object') return null
  const { id, subject, metric, op, value, max, lowOp, highOp, color } = raw as Record<
    string,
    unknown
  >
  const info = typeof metric === 'string' ? releasedMetric(metric) : undefined
  const valid =
    typeof id === 'string' &&
    typeof subject === 'string' &&
    RELEASED_SUBJECTS.includes(subject) &&
    info !== undefined &&
    RELEASED_OPS.includes(op as string) &&
    releasedValue(value, info) &&
    (op !== 'between' || releasedValue(max, info)) &&
    typeof color === 'string' &&
    RELEASED_COLOR.test(color)
  if (!valid) return null
  const range =
    op === 'between'
      ? {
          max,
          ...(lowOp === 'gte' || lowOp === 'gt' ? { lowOp } : {}),
          ...(highOp === 'lt' || highOp === 'lte' ? { highOp } : {}),
        }
      : {}
  return { id, subject, metric, op, value, ...range, color: (color as string).toLowerCase() }
}

const releasedImport = (
  text: string,
): { rules: Array<Record<string, unknown>>; skipped: number } | { error: string } => {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { error: 'This is not JSON.' }
  }
  const wrapper = raw as Record<string, unknown>
  const list = Array.isArray(raw) ? raw : Array.isArray(wrapper?.rules) ? wrapper.rules : null
  if (!list) return { error: 'No rules in it: expected an object with a "rules" list.' }
  const units = Array.isArray(raw) ? undefined : wrapper.units
  if (units !== undefined && units !== 'mm') return { error: `Its lengths are in ${units}` }
  // A missing or repeated id gets a fresh one before the rules are read.
  const seen = new Set<unknown>()
  const withIds = (list as unknown[]).map((entry, at): unknown => {
    if (typeof entry !== 'object' || entry === null) return entry
    const { id } = entry as Record<string, unknown>
    const kept = typeof id === 'string' && !seen.has(id) ? id : `fresh-${at}`
    seen.add(kept)
    return { ...entry, id: kept }
  })
  const read = withIds.flatMap((each) => {
    const rule = releasedRule(each)
    return rule ? [rule] : []
  })
  if (read.length === 0) return { error: 'None of its rules could be read.' }
  return { rules: read, skipped: list.length - read.length }
}

/** The example set CAD Viewer 1.2.0's LLM prompt carries, as its own serializer writes it. */
const RELEASED_FILE = JSON.stringify(
  {
    kind: 'toolpath-dfm-rules',
    version: 1,
    name: 'Example set',
    description: 'Shows one rule of each shape',
    units: 'mm',
    rules: [
      { id: 'r1', subject: 'hole', metric: 'ld', op: 'gte', value: 8, color: '#ffd60a' },
      {
        id: 'r2',
        subject: 'milled',
        metric: 'featureLd',
        op: 'between',
        value: 4,
        max: 8,
        lowOp: 'gte',
        highOp: 'lt',
        color: '#f76b15',
      },
      {
        id: 'r3',
        subject: 'milled',
        metric: 'sharpCorner',
        op: 'gte',
        value: 0,
        color: '#e5484d',
      },
      { id: 'r4', subject: 'undercut', metric: 'present', op: 'gte', value: 0, color: '#8e4ec6' },
    ],
  },
  null,
  2,
)

describe('feature rules in a rule-set file', () => {
  it('round-trips with its name, kind and process', () => {
    const text = serializeRuleSet(rules, { name: 'Shop A', process: MILLING_RULES.process })
    expect(JSON.parse(text)).toMatchObject({
      kind: FILE_KIND,
      version: 2,
      units: 'mm',
      name: 'Shop A',
      process: 'milling',
    })
    expect(parseRuleSetFile(text, [MILLING_RULES])).toMatchObject({
      rules,
      skipped: 0,
      name: 'Shop A',
    })
  })

  it('refuses another process’s file', () => {
    const turning = serializeRuleSet(rules, { process: TURNING_RULES.process })
    expect(parseRuleSetFile(turning, [MILLING_RULES])).toMatchObject({
      error: expect.stringContaining('turning'),
    })
  })

  it('prompts with the feature vocabulary, not the turning one', () => {
    const prompt = llmRulePrompt([MILLING_RULES])
    expect(prompt).toContain('`hole`')
    expect(prompt).toContain(FILE_KIND)
    expect(prompt).not.toContain('`grooveWidth`')
  })
})

describe('a rule-set file and CAD Viewer 1.2.0', () => {
  it('writes a file whose plain feature rules 1.2.0 imports, skipping ranges, tools and operations', () => {
    // Each with a subject and measure 1.2.0 knows as a feature's, which it would read as one.
    const tool: Rule = {
      id: 't',
      target: 'tool',
      subject: 'any',
      metric: 'diameter',
      op: 'lte',
      value: 1,
      color: 'amber',
    }
    const operation: Rule = {
      id: 'o',
      target: 'operation',
      subject: 'any',
      metric: 'tilted',
      op: 'gte',
      value: 0,
      color: 'brown',
    }
    const read = releasedImport(
      serializeRuleSet([...rules, tool, operation], { process: 'milling' }),
    )
    expect(read).toEqual({
      rules: [{ id: 'a', subject: 'hole', metric: 'ld', op: 'gte', value: 8, color: '#fde047' }],
      skipped: 3,
    })
    // With a hex colour, 1.2.0 takes the tool rule as "any feature of diameter at most 1".
    const asHex = { id: 't', subject: 'any', metric: 'diameter', op: 'lte', value: 1 }
    expect(releasedImport(JSON.stringify({ rules: [{ ...asHex, color: '#f59e0b' }] }))).toEqual({
      rules: [{ ...asHex, color: '#f59e0b' }],
      skipped: 0,
    })
  })

  it('reads a file 1.2.0 wrote, ranges and old colours included', () => {
    const read = parseRuleSetFile(RELEASED_FILE, [MILLING_RULES])
    if ('error' in read) throw new Error(read.error)
    expect(read.skipped).toBe(0)
    expect(read.name).toBe('Example set')
    expect(read.rules).toEqual([
      {
        id: 'r1',
        target: 'feature',
        subject: 'hole',
        metric: 'ld',
        op: 'gte',
        value: 8,
        color: 'yellow',
      },
      {
        id: 'r2',
        target: 'feature',
        subject: 'milled',
        metric: 'featureLd',
        op: 'between',
        min: 4,
        max: 8,
        color: 'orange',
      },
      {
        id: 'r3',
        target: 'feature',
        subject: 'milled',
        metric: 'sharpCorner',
        op: 'gte',
        value: 0,
        color: 'red',
      },
      {
        id: 'r4',
        target: 'feature',
        subject: 'undercut',
        metric: 'present',
        op: 'gte',
        value: 0,
        color: 'brown',
      },
    ])
    // And 1.2.0 reads its own file, so the copy of its reader above is the reader it ran.
    expect(releasedImport(RELEASED_FILE)).toMatchObject({ skipped: 0 })
  })
})
