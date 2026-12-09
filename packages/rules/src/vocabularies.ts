import { defineMetric } from './vocabulary.js'
import type { PromptScript, RuleMetric, RuleVocabulary } from './types.js'

/*
 * Tool and operation vocabularies. Each measure is a field of the plan's tool
 * summary or of one action, or plain arithmetic on those. Lengths are
 * millimetres, time seconds, feeds mm/min, surface speed m/min.
 */

const TOOL_SIZE = 'Size'
const TOOL_SHAPE = 'Shape'
const REACH = 'Reach'
const SOURCE = 'Where it comes from'
const TIME = 'Time'

const TOOL_METRICS: readonly RuleMetric[] = [
  defineMetric({
    key: 'diameter',
    label: 'diameter',
    group: TOOL_SIZE,
    quantity: 'length',
    op: 'lte',
    start: { mm: 3, inch: 3.175 },
    hint: 'The tool’s cutting diameter (diameter)',
  }),
  defineMetric({
    key: 'fluteLength',
    label: 'flute length',
    group: TOOL_SIZE,
    quantity: 'length',
    op: 'gte',
    start: { mm: 40, inch: 38.1 },
    hint: 'Length of cutting edge (fluteLength)',
  }),
  defineMetric({
    key: 'fluteCount',
    label: 'number of flutes',
    group: TOOL_SIZE,
    quantity: 'count',
    op: 'lte',
    start: 2,
    hint: 'How many flutes it has (fluteCount)',
  }),
  defineMetric({
    key: 'cornerRadius',
    label: 'corner radius',
    group: TOOL_SHAPE,
    quantity: 'length',
    op: 'lte',
    start: { mm: 0.5, inch: 0.508 },
    hint: 'The radius on a bull nose’s corner, or a ball mill’s (cornerRadius)',
  }),
  defineMetric({
    key: 'roundingRadius',
    label: 'rounding radius',
    group: TOOL_SHAPE,
    quantity: 'length',
    op: 'gte',
    start: { mm: 3, inch: 3.175 },
    hint: 'The radius a corner rounder leaves (roundingRadius)',
  }),
  defineMetric({
    key: 'tipAngle',
    label: 'tip angle',
    group: TOOL_SHAPE,
    quantity: 'angle',
    op: 'eq',
    start: 90,
    hint: 'The included angle of a drill’s point or a chamfer tool’s tip (tipAngleDeg)',
  }),
  defineMetric({
    key: 'threadPitch',
    label: 'thread pitch',
    group: TOOL_SHAPE,
    quantity: 'length',
    op: 'lte',
    start: { mm: 0.5, inch: 0.635 },
    hint: 'The pitch a tap or thread mill cuts (threadPitch)',
  }),
  defineMetric({
    key: 'undercutReach',
    label: 'undercut reach',
    group: TOOL_SHAPE,
    quantity: 'length',
    op: 'gte',
    start: { mm: 5, inch: 5.08 },
    hint: 'How far a keyseat cutter reaches in past its neck (undercutReach)',
  }),
  defineMetric({
    key: 'ld',
    label: 'reach L/D',
    group: REACH,
    quantity: 'ratio',
    op: 'gte',
    start: 6,
    hint: 'How far it sticks out of the holder, over its diameter (stickout ÷ diameter)',
  }),
  defineMetric({
    key: 'stickout',
    label: 'stickout',
    group: REACH,
    quantity: 'length',
    op: 'gte',
    start: { mm: 50, inch: 50.8 },
    hint: 'How far it reaches below its holder (stickout)',
  }),
  defineMetric({
    key: 'outsideCrib',
    label: 'made outside the tool crib',
    joiner: '',
    group: SOURCE,
    quantity: 'flag',
    op: 'gte',
    start: 0,
    hint: 'The plan made a tool past the crib’s sizes because none in it fit (outsideCrib)',
  }),
  defineMetric({
    key: 'fromLibrary',
    label: 'from the shop’s tool library',
    joiner: '',
    group: SOURCE,
    quantity: 'flag',
    op: 'gte',
    start: 0,
    hint: 'One of the shop’s uploaded library tools, not one the plan made (PlanTool.source)',
  }),
  defineMetric({
    key: 'passes',
    label: 'number of operations',
    group: TIME,
    quantity: 'count',
    op: 'gte',
    start: 5,
    hint: 'How many operations run it (actions with its toolKey)',
  }),
  defineMetric({
    key: 'cutTime',
    label: 'cutting time',
    group: TIME,
    quantity: 'minutes',
    op: 'gte',
    start: 900,
    hint: 'Minutes of cutting across every operation that runs it (sum of machiningTime)',
  }),
]

const PATH = 'Path'
const CUTTING = 'Cutting'
const LOAD = 'Load on the tool'
const WHAT = 'What it machines'

const OPERATION_METRICS: readonly RuleMetric[] = [
  defineMetric({
    key: 'cutTime',
    label: 'cutting time',
    group: TIME,
    quantity: 'minutes',
    op: 'gte',
    start: 600,
    hint: 'Minutes this one operation takes (machiningTime)',
  }),
  defineMetric({
    key: 'pathLength',
    label: 'path length',
    group: PATH,
    quantity: 'length',
    op: 'gte',
    start: { mm: 5000, inch: 5080 },
    hint: 'How far the tool travels, links and rapids included (pathLength)',
  }),
  defineMetric({
    key: 'cuttingLength',
    label: 'cutting length',
    group: PATH,
    quantity: 'length',
    op: 'gte',
    start: { mm: 5000, inch: 5080 },
    hint: 'How far the tool travels cutting (cuttingLength)',
  }),
  defineMetric({
    key: 'airLength',
    label: 'travel not cutting',
    group: PATH,
    quantity: 'length',
    op: 'gte',
    start: { mm: 2000, inch: 2032 },
    hint: 'Links and rapids: path length less cutting length (pathLength − cuttingLength)',
  }),
  defineMetric({
    key: 'feedRate',
    label: 'feed rate',
    group: CUTTING,
    quantity: 'feed',
    op: 'lte',
    start: { mm: 100, inch: 101.6 },
    hint: 'How fast it cuts (feedSpeed.cuttingFeedRate)',
  }),
  defineMetric({
    key: 'spindleSpeed',
    label: 'spindle speed',
    group: CUTTING,
    quantity: 'rpm',
    op: 'gte',
    start: 15000,
    hint: 'How fast the spindle turns (feedSpeed.spindleSpeed)',
  }),
  defineMetric({
    key: 'stepdown',
    label: 'stepdown',
    group: CUTTING,
    quantity: 'length',
    op: 'lte',
    start: { mm: 0.2, inch: 0.254 },
    hint: 'Depth taken each pass (feedSpeed.stepdown)',
  }),
  defineMetric({
    key: 'stepover',
    label: 'stepover',
    group: CUTTING,
    quantity: 'length',
    op: 'lte',
    start: { mm: 0.2, inch: 0.254 },
    hint: 'Width taken each pass (feedSpeed.stepover)',
  }),
  defineMetric({
    key: 'stepdownPercent',
    label: 'stepdown, % of diameter',
    group: LOAD,
    quantity: 'percent',
    op: 'gte',
    start: 100,
    hint: 'Stepdown over the tool’s diameter (stepdown ÷ diameter × 100)',
  }),
  defineMetric({
    key: 'stepoverPercent',
    label: 'stepover, % of diameter',
    group: LOAD,
    quantity: 'percent',
    op: 'gte',
    start: 50,
    hint: 'Stepover over the tool’s diameter (stepover ÷ diameter × 100)',
  }),
  defineMetric({
    key: 'chipLoad',
    label: 'chip load',
    group: LOAD,
    quantity: 'length',
    op: 'gte',
    start: { mm: 0.1, inch: 0.1016 },
    hint: 'Feed per tooth (cuttingFeedRate ÷ (spindleSpeed × fluteCount)); none where the tool states no flutes',
  }),
  defineMetric({
    key: 'surfaceSpeed',
    label: 'surface speed',
    group: LOAD,
    quantity: 'surfaceSpeed',
    op: 'gte',
    start: { mm: 300, inch: 91.44 },
    hint: 'How fast the cutting edge moves (π × diameter × spindleSpeed)',
  }),
  defineMetric({
    key: 'featureCount',
    label: 'number of features',
    group: WHAT,
    quantity: 'count',
    op: 'gte',
    start: 10,
    hint: 'How many features it machines (featureTags); none for whole-part roughing and facing',
  }),
  defineMetric({
    key: 'tilted',
    label: 'a tilted setup',
    joiner: 'on',
    group: WHAT,
    quantity: 'flag',
    op: 'gte',
    start: 0,
    hint: 'Its setup’s direction is not one of the part’s six square ones (PlanSetup.direction)',
  }),
]

const opening = (what: string, asks: string): string =>
  `Begin the interview in your very first reply — do not summarise this prompt, ask whether to start, or explain the format. Run it in three short rounds, in a conversational tone, following up where an answer needs it. These rules are about ${what} in Toolpath’s machining plan, measured from the plan: ${asks}. Do not ask about anything else — part geometry, surface finish, tolerances, fixturing, quantities or lead time — nothing here measures it.`

const TOOL_PROMPT: PromptScript = {
  intro:
    'You are helping a machinist set up checks on the cutting tools a Toolpath machining plan calls for, so a quote flags tools the shop would rather not run or does not have. Interview them, then produce ONE JSON document in the format below.',
  how: opening(
    'the tools',
    'their sizes and shape, how far they stick out, whether the plan had to make one outside the shop’s tool crib or library, and how long and how often each runs',
  ),
  rounds: [
    '### Round 1 — what they stock',
    '1. The smallest end mill and drill they run: `endmill` with `diameter` below it, or `drill` with `diameter` below it.',
    '2. The longest reach they are comfortable with: `any` with `ld` (stickout over diameter) above a ratio, or `stickout` above a length.',
    '3. Whether a tool the plan had to make outside their crib should always be flagged: `any` with `outsideCrib`.',
    '',
    '### Round 2 — special tools',
    '4. Taps and thread mills: the finest pitch they cut, `tap` with `threadPitch` below it.',
    '5. Drill points or chamfer tools they do not stock: `drill` or `chamfer` with `tipAngle` equal to an angle.',
    '6. Keyseat cutters past a reach, `keyseat` with `undercutReach` above it; corner rounders above a radius, `cornerRounding` with `roundingRadius`.',
    '',
    '### Round 3 — closing',
    '7. Tools that run too long or too often to quote without a look: `any` with `cutTime` or `passes` above a number.',
    '8. Which of the rules so far are the most serious (rank 1), and which are just worth a look.',
  ],
  counting:
    'A rule fires on each tool the plan runs that has the measurement; a tool the plan states nothing for is not flagged.',
  example: [
    { id: 't1', target: 'tool', subject: 'any', metric: 'ld', op: 'gte', value: 6, color: 'amber' },
    {
      id: 't2',
      target: 'tool',
      subject: 'drill',
      metric: 'diameter',
      op: 'lte',
      value: 1,
      color: 'orange',
    },
    {
      id: 't3',
      target: 'tool',
      subject: 'any',
      metric: 'outsideCrib',
      op: 'gte',
      value: 0,
      color: 'red',
    },
  ],
}

const OPERATION_PROMPT: PromptScript = {
  intro:
    'You are helping a machinist set up checks on the single operations of a Toolpath machining plan, so a quote flags passes that run too long, cut too hard or too gently, or need a tilted setup. Interview them, then produce ONE JSON document in the format below.',
  how: opening(
    'single operations (passes)',
    'cutting time, path and cutting length, travel not cutting, feed rate, spindle speed, stepdown and stepover, chip load, surface speed, how many features it machines, and whether its setup is tilted',
  ),
  rounds: [
    '### Round 1 — time',
    '1. How long one pass can run before they want a look: `any` with `cutTime` above it, perhaps tighter for `finishing`.',
    '2. Passes that spend too much of their path in the air: `any` with `airLength` above a length.',
    '',
    '### Round 2 — cutting',
    '3. Their machine’s spindle limit: `any` with `spindleSpeed` above it.',
    '4. Chip loads too light or too heavy: `roughing` with `chipLoad` below or above a value.',
    '5. Stepdown and stepover they would question: `roughing` with `stepdownPercent` above a share of diameter, `finishing` with `stepover` above a length.',
    '6. A surface speed past what their material takes: `any` with `surfaceSpeed` above it (m/min).',
    '',
    '### Round 3 — closing',
    '7. Whether a pass in a tilted (5-axis) setup should always be flagged: `any` with `tilted`.',
    '8. Which of the rules so far are the most serious (rank 1), and which are just worth a look.',
  ],
  counting:
    'A rule fires on each operation of the plan that has the measurement; one the plan states no feeds for is not flagged on them.',
  example: [
    {
      id: 'o1',
      target: 'operation',
      subject: 'any',
      metric: 'cutTime',
      op: 'gte',
      value: 1800,
      color: 'amber',
    },
    {
      id: 'o2',
      target: 'operation',
      subject: 'roughing',
      metric: 'chipLoad',
      op: 'lte',
      value: 0.01,
      color: 'yellow',
    },
    {
      id: 'o3',
      target: 'operation',
      subject: 'any',
      metric: 'tilted',
      op: 'gte',
      value: 0,
      color: 'orange',
    },
  ],
}

const TOOLS = 'Tools'
const TOOL_GROUPS = 'Groups'
const KINDS = 'Kinds'

/** The tool families each broad tool subject takes in. */
export const TOOL_SUBJECT_FAMILIES: Readonly<Record<string, readonly string[]>> = {
  endmill: ['flatEndmill', 'bullNose', 'ballEndmill'],
  milling: [
    'faceMill',
    'flatEndmill',
    'bullNose',
    'ballEndmill',
    'chamfer',
    'keyseat',
    'cornerRounding',
  ],
}

/** Whether a tool of a family is one a tool rule's subject names: any, its group, or its own. */
export const toolIsSubject = (subject: string, family: string): boolean =>
  subject === 'any' ||
  subject === family ||
  (TOOL_SUBJECT_FAMILIES[subject]?.includes(family) ?? false)

const INTENTS = 'As the plan names them'

/** Tools across every pass that runs them. */
export const TOOL_RULES: RuleVocabulary = {
  target: 'tool',
  process: 'milling',
  metrics: TOOL_METRICS,
  subjects: [
    { value: 'any', label: 'Any tool', group: TOOL_GROUPS },
    { value: 'milling', label: 'Milling tools', group: TOOL_GROUPS },
    { value: 'endmill', label: 'End mills', group: TOOL_GROUPS },
    { value: 'flatEndmill', label: 'Flat endmills', group: TOOLS },
    { value: 'bullNose', label: 'Bull noses', group: TOOLS },
    { value: 'ballEndmill', label: 'Ball mills', group: TOOLS },
    { value: 'drill', label: 'Drills', group: TOOLS },
    { value: 'tap', label: 'Taps & thread mills', group: TOOLS },
    { value: 'chamfer', label: 'Chamfer tools', group: TOOLS },
    { value: 'keyseat', label: 'Keyseat cutters', group: TOOLS },
    { value: 'faceMill', label: 'Face mills', group: TOOLS },
    { value: 'cornerRounding', label: 'Corner rounders', group: TOOLS },
  ],
  quickSubjects: ['any', 'milling', 'endmill', 'drill', 'tap'],
  quickMetrics: ['diameter', 'ld', 'stickout'],
  fallbackMetric: TOOL_METRICS.find((each) => each.key === 'ld')!,
  fileName: 'dfm-tool-rules.json',
  prompt: TOOL_PROMPT,
}

/** One pass at a time. */
export const OPERATION_RULES: RuleVocabulary = {
  target: 'operation',
  process: 'milling',
  metrics: OPERATION_METRICS,
  subjects: [
    { value: 'any', label: 'Any operation', group: KINDS },
    { value: 'roughing', label: 'Roughing', group: KINDS },
    { value: 'finishing', label: 'Finishing', group: KINDS },
    { value: 'facing', label: 'Facing', group: KINDS },
    { value: 'drilling', label: 'Drilling', group: KINDS },
    { value: 'threading', label: 'Threading', group: KINDS },
    { value: 'chamfering', label: 'Chamfering', group: KINDS },
    { value: 'AdaptiveRough', label: 'Adaptive rough', group: INTENTS },
    { value: 'TraditionalRough', label: 'Traditional rough', group: INTENTS },
    { value: 'RoughSlot', label: 'Rough slot', group: INTENTS },
    { value: 'FinishWall', label: 'Finish wall', group: INTENTS },
    { value: 'FinishFloor', label: 'Finish floor', group: INTENTS },
    { value: 'FinishFillet', label: 'Finish fillet', group: INTENTS },
    { value: 'Thread', label: 'Thread', group: INTENTS },
    { value: 'Spot', label: 'Spot', group: INTENTS },
    { value: 'DirectCountersink', label: 'Direct countersink', group: INTENTS },
    { value: 'CountersinkSpiral', label: 'Countersink spiral', group: INTENTS },
  ],
  quickSubjects: ['any', 'roughing', 'finishing', 'drilling'],
  quickMetrics: ['cutTime', 'stepdown', 'stepover', 'chipLoad'],
  fallbackMetric: OPERATION_METRICS[0]!,
  // Plans report whole-part 3D roughing (once `Rough3d`, "Rough 3D") as `AdaptiveRough` now.
  renamedSubjects: { Rough3d: 'AdaptiveRough' },
  fileName: 'dfm-operation-rules.json',
  prompt: OPERATION_PROMPT,
}

/** The built-in vocabularies this package ships, in the order an editor lists them. */
export const BUILT_IN_VOCABULARIES: readonly RuleVocabulary[] = [TOOL_RULES, OPERATION_RULES]
