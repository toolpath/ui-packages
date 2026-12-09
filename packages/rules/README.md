# Toolpath Rules

`@toolpath/rules` is the rule model behind Toolpath's DFM checks: what a rule
is, the vocabularies that bound it, the ranked palette, wording, validation and
the rule-set file. **It is logic, data types and functions only** — no React, no
DOM, no CSS — so a server route can import it as readily as a browser.

It ships no default rules and stores nothing. The app keeps the rules and
decides what they start as. The views that show and edit them are in
[`@toolpath/ui`](https://www.npmjs.com/package/@toolpath/ui); the feature
vocabulary and part checker are in
[`@toolpath/dfm`](https://www.npmjs.com/package/@toolpath/dfm).

## Install

```sh
npm install @toolpath/rules
```

## A rule

A rule is a subject and a metric held to a comparison, wearing a palette colour
and optionally carrying the shop's own note.

```ts
import { makeRule, TOOL_RULES } from '@toolpath/rules'

const rule = makeRule(TOOL_RULES, 'any', 'ld', 'mm', {
  id: 'long-reach',
  color: 'amber',
  note: 'Needs the extended holder',
})
// { id, target: 'tool', subject: 'any', metric: 'ld', op: 'gte', value: 6, color: 'amber', note }
```

Values are canonical: millimetres, square millimetres, degrees, seconds,
mm/min, m/min and plain ratios. A comparison is either one-sided
(`{ op: 'gte', value: 6 }`) or a range
(`{ op: 'between', min: 4, max: 8 }`), so a rule cannot carry a stray range end.

## Colours

`RULE_COLORS` is the five ranked colours, worst first: `red`, `orange`, `amber`,
`yellow`, `brown`. A rule saves the palette id, not a hex value, so a saved rule
outlives a palette change. `colorValue` gives the hex for rendering; `readColor`
reads an id, a current value, or a value from an earlier palette. Reading a
stored rule takes any other `#rrggbb` as the nearest palette colour, so it keeps
roughly its look and rank.

## Checking

```ts
import { breaks, overshoot, metricInfo } from '@toolpath/rules'

const metric = metricInfo('ld', TOOL_RULES)!
breaks(rule, metric, 7.2) // true
overshoot(rule, metric, 7.2) // 1.2 — how far past the line
```

`breaks` is the yes/no check. `overshoot` adds how far past the line a figure is,
for ordering hits and wording the furthest. `ruleWords` says a rule as its note
where it has one, else its default sentence; `describeRule` is always the
sentence.

## Vocabularies

A `RuleVocabulary` is pure data: subjects, metrics, short lists, a fallback
metric, a file name and an optional LLM prompt. `@toolpath/rules` ships the tool
and operation vocabularies; `@toolpath/dfm` ships the milling and turning
feature vocabularies. An app may define its own.

## Files

```ts
import { parseRuleSetFile, serializeRuleSet } from '@toolpath/rules'

const text = serializeRuleSet(rules, { name: 'Aluminium', process: 'milling' })
const read = parseRuleSetFile(text, [TOOL_RULES, OPERATION_RULES])
// read.rules, read.byTarget, read.skipped, read.problems
```

One file holds every target; each rule names its own, and carries only its own
fields, never an app's extras. A feature rule's colour is written as its
palette's `#rrggbb` and any other target's as its palette id: a reader from
before targets (such as the CAD Viewer before ranked colours) takes every rule
as a feature rule and only hex colours, so it imports plain one-sided feature
rules and skips ranges and tool and operation rules. This package reads both
back as the id. A one-kind file from before (v1, flat ranges, hex colours)
still reads. Import replaces only the targets the file holds.

## Validation

`readRules` is strict and answers with a sentence naming the rule; `parseRules`
is the lenient wrapper for data an app already trusts.

```ts
const { rules, problems } = readRules(input, [TOOL_RULES, OPERATION_RULES])
```

`llmRulePrompt(vocabularies, currentRules)` builds an interview prompt from the
vocabularies themselves, ending in a file this package reads.

## Licence

MIT.
