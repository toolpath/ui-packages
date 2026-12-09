import { RULE_COLORS } from './palette.js'
import { OPS, ruleFields } from './rule.js'
import { quantityUnit } from './units.js'
import type { Rule, RuleVocabulary } from './types.js'

const OP_WORDS: Record<string, string> = {
  gte: 'at or above (≥)',
  gt: 'above (>)',
  lte: 'at or below (≤)',
  lt: 'below (<)',
  eq: 'equal, within half a percent (=)',
  ne: 'not equal (≠)',
  between: 'in a range: `min` ≤ x < `max`; `minInclusive` and `maxInclusive` change the ends',
}

const paletteLine = (): string =>
  '- `color`: a palette id, worst first: ' +
  RULE_COLORS.map((each, index) => `rank ${index + 1} ${each.name} \`${each.id}\``).join(', ') +
  '. Rank 1 is the most serious.'

const metricLines = (vocabulary: RuleVocabulary): string[] =>
  vocabulary.metrics.map((metric) => {
    const unit = quantityUnit(metric.quantity, 'mm')
    const kind =
      metric.quantity === 'flag'
        ? 'yes/no — write `op: "gte"` and `value: 0`; it fires whenever it is so'
        : metric.quantity === 'presence'
          ? 'no measurement — write `op: "gte"` and `value: 0`; flags every one of the subject'
          : `${metric.quantity}${unit ? `, in ${unit}` : ''}; a new rule usually starts around ${metric.start.mm}`
    const tags = metric.tags ? ` Only subjects tagged ${metric.tags.join('/')} report it.` : ''
    return `- \`${metric.key}\` — "${metric.label}" (${kind}). ${metric.hint}.${tags}`
  })

const subjectLines = (vocabulary: RuleVocabulary): string[] =>
  vocabulary.subjects.map(
    (subject) =>
      `- \`${subject.value}\` — ${subject.label}${subject.tags ? ` (${subject.tags.join('/')})` : ''}`,
  )

const targetName = (vocabulary: RuleVocabulary): string =>
  vocabulary.target === 'feature'
    ? 'Features'
    : vocabulary.target === 'tool'
      ? 'Tools'
      : vocabulary.target === 'operation'
        ? 'Operations'
        : vocabulary.target

const introFor = (vocabularies: readonly RuleVocabulary[]): string => {
  if (vocabularies.length === 1) {
    return (
      vocabularies[0]!.prompt?.intro ??
      `You are helping a machinist set up ${targetName(vocabularies[0]!).toLowerCase()} rules in Toolpath.`
    )
  }
  return `You are helping a machinist set up Toolpath DFM rules for ${vocabularies.map(targetName).join(', ')}. Interview them once, then produce ONE JSON document holding every kind.`
}

/**
 * A prompt that lets an LLM interview a user and write a rule-set file this
 * package reads. Built from the vocabularies themselves, so it never drifts
 * from what the parser accepts.
 */
export const llmRulePrompt = (
  vocabularies: readonly RuleVocabulary[],
  currentRules: readonly Rule[] = [],
): string => {
  const many = vocabularies.length > 1
  const scripts = vocabularies.map((each) => each.prompt).filter((each) => each !== undefined)
  const rounds = scripts.flatMap((script, index) => [
    ...(many ? [`## Part ${index + 1} — ${targetName(vocabularies[index]!)}`] : []),
    ...script.rounds.map((line) => {
      const numbered = /^\d+\./.test(line) ? line : line
      return many ? numbered.replace(/^### /, '#### ') : numbered
    }),
    '',
  ])
  const counting = scripts.map((each) => each.counting).filter((each) => each)
  const examples = vocabularies.flatMap((each) => each.prompt?.example ?? [])
  const example =
    examples.length > 0
      ? JSON.stringify(
          {
            kind: 'toolpath-dfm-rules',
            version: 2,
            process: vocabularies[0]?.process ?? 'milling',
            name: 'Example set',
            description: 'Shows rules of each kind',
            units: 'mm',
            rules: examples,
          },
          null,
          2,
        )
      : ''
  return [
    '# Write a Toolpath DFM rule set',
    '',
    introFor(vocabularies),
    '',
    'Begin the interview in your very first reply — do not summarise this prompt, ask whether to start, or explain the format. Run it in rounds, in a conversational tone, following up where an answer needs it. Ask only about things the metrics below measure. Do not ask about surface finish, tolerances, material hardness, fixturing, quantities or lead time — nothing here measures them.',
    '',
    'Where the user has current rules (listed at the end), weave each one into the relevant question as a suggested starting point. Do not ask whether to keep them. The finished set should feel like theirs, not a copy of the old one.',
    '',
    ...rounds,
    ...(counting.length > 0 ? ['## Counting', '', ...counting, ''] : []),
    'The user may stop at any point. Finish from what you have: rules for every answer so far, their current rules carried over for anything not discussed, and sensible defaults for the rest. Never leave a placeholder.',
    '',
    'When the questions are answered or the user stops, list the rules you intend to write in plain words, one line each with its colour, and ask the user to confirm or change them. Once they confirm, output the JSON in a single ```json code block and nothing after it.',
    '',
    '## Format',
    '',
    `Top level: \`{"kind":"toolpath-dfm-rules","version":2,"process":"${vocabularies[0]?.process ?? 'milling'}","name":"…","description":"…","units":"mm","rules":[…]}\`.`,
    'Every length is in millimetres, areas in mm², angles in degrees, ratios plain. Convert from inches yourself (1 in = 25.4 mm).',
    '',
    'Each rule is one sentence with these fields:',
    '- `target`: which kind of rule it is: ' +
      vocabularies
        .map((each) => `\`${each.target}\` (${targetName(each).toLowerCase()})`)
        .join(', ') +
      '.',
    '- `id`: a short unique string.',
    '- `subject`: which ones of its kind (a value from its list below).',
    '- `metric`: what is measured (a key from its list below).',
    '- `op`: one of ' + OPS.map((op) => `\`${op}\``).join(', ') + '.',
    ...OPS.map((op) => `  - \`${op}\`: ${OP_WORDS[op]}`),
    '- `value`: the threshold (canonical units). For `between`, use `min` for the low end and `max` for the high end instead of `value`.',
    paletteLine(),
    '',
    ...vocabularies.flatMap((vocabulary) => [
      `## ${targetName(vocabulary)} (\`"target":"${vocabulary.target}"\`)`,
      '',
      '### Subjects (`subject`)',
      '',
      ...subjectLines(vocabulary),
      '',
      '### Metrics (`metric`)',
      '',
      ...metricLines(vocabulary),
      '',
    ]),
    ...(example ? ['## Example', '', '```json', example, '```', ''] : []),
    ...(currentRules.length > 0
      ? [
          "## The user's current rules",
          '',
          'Use these as suggested starting points in your questions. Do not ask whether to keep them; do not copy them unchanged unless the user confirms each threshold:',
          '',
          '```json',
          JSON.stringify({ rules: currentRules.map(ruleFields) }, null, 2),
          '```',
          '',
        ]
      : []),
  ].join('\n')
}
