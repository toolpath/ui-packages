# Toolpath DFM

`@toolpath/dfm` is the DFM (design for manufacturing) feature vocabulary and
the part checker: what a feature rule can say, and how a part's features break
it. The rules themselves — their shape, comparisons, palette, wording,
validation and the rule-set file — are in
[`@toolpath/rules`](https://www.npmjs.com/package/@toolpath/rules), which this
package's vocabularies plug into. **It is logic, data types and functions
only** — no React, no DOM, no CSS — so a server route can import it as readily
as a browser.

The views that show and edit the rules — `RulesEditor`, `ReachChart`,
`FeaturePanel` — are in [`@toolpath/ui`](https://www.npmjs.com/package/@toolpath/ui).
The logic they read is here, so a view in another renderer (React Native, say)
builds the same thing:

- the views' data types (`CandidateRowData`, `InspectedFaceData`, `ComparedFace`,
  `DfmRules`)
- the rule list's order (`ruleListOrder`); the editor's choices and what an
  import says are in `@toolpath/rules`
- the feature panel's comparison (`comparisonRows`, `faceLetter`) and its fold
  store (`storageFolds`, with `shutAtFirst` for sections that start shut)
- the reach chart's section geometry and type (`sectionGeometry`,
  `SECTION_PAD`, `SECTION_TYPE`, `SECTION_LABEL`), in drawing pixels — CSS
  pixels on the web, points on React Native — and its reading under a pointer
  or finger (`readingAt`, `readingText`, `offsetUnder`, `readingLabelX`)

## Install

```sh
npm install @toolpath/dfm
```

## Exports

| Entry point           | What it is                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@toolpath/dfm`       | Both feature vocabularies (`MILLING_RULES`, `TURNING_RULES`), `checkPart` and `checkTurnedPart`, `featureIs` and `featureMeasure`, the feature panel's rows, pinch points |
| `@toolpath/dfm/model` | The same entry, under its name from before the views moved                                                                                                                |

Both are ES modules. A resolver that asks for `require` rather than `import`
gets the same files through the `default` condition, as it does for the
packages dfm imports, `@toolpath/rules` and `@toolpath/tool-support`. The files are still ESM-only: a
plain Node `require()` of them needs Node 20.19+ or 22.12+; earlier Node uses
`import`, or a resolver that transforms them, as the Jest setup below does.

### Testing with Jest

Jest runs CommonJS, so an app's Jest (`jest-expo`, say) must transform the
package. A `transformIgnorePatterns` setting replaces jest-expo's own list
rather than adding to it, so this one starts from jest-expo 58's (copy it from
your version's `jest-preset.js`) and adds `@toolpath`:

```js
transformIgnorePatterns: [
  '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|@toolpath))',
  '/node_modules/react-native-reanimated/plugin/',
  '/node_modules/@react-native/babel-preset/',
],
```

## The rules are an input

The package ships no default rules and stores nothing. The app keeps the rules
— in memory, `localStorage`, a server — and checks a part against them:

```ts
import { checkPart, dfmFeatures } from '@toolpath/dfm'

// From a part analysis: the Engine's report, and each feature's datasheet.
const features = dfmFeatures(report.features)
const check = checkPart(features, { sheets, datasheets, regionAreas }, rules)
```

`sheets` is each feature's measurements, built with `featureSheet` from its
datasheet; `datasheets` is the datasheets as the API sent them, both by
lower-cased feature tag; `regionAreas` is each face's area by region index.

`MILLING_RULES` and `TURNING_RULES` are `@toolpath/rules` vocabularies
(`FeatureVocabulary`, which adds how a feature is named in a list), so the
rules functions take them: `makeRule(MILLING_RULES, 'hole', 'ld', 'mm')`,
`describeRule(rule, 'mm', MILLING_RULES)`, `parseRules(raw, MILLING_RULES)`.

An app that checks features itself, against a plan, uses the checker's pieces:
`featureMeasure(metric, features, feature, sources)` is a feature's figure for
a measure, and `featureIs(subject, featureType, sheet, toolFamilies)` whether a
rule's subject names it. `milled` and `drilled` read the families of the tools
whose planned passes cut it (`TOOL_RULES`' tool subjects): a drill or tap
drills, an end mill, face mill or keyseat cutter mills, and a chamfer tool or
corner rounder is neither. With no such pass, or no `toolFamilies`, a pointed
hole is drilled and anything else milled.

## Features nothing machines

A sheet says when the Engine found nothing can machine a feature, so every
view and plan editor can treat it the same way:

- `invalidGeometry`: the Engine measured it and found it is not a feature of
  its kind, such as a T-slot no disc cutter can cut. `invalidFeatureTags(sheets)`
  lists them for `@toolpath/viewer`'s `withoutFeatures`, which leaves them out
  of the part's features so picks and the direction wash go to the faces'
  other owners.
- `unplannable`: Toolpath plans no pass for it, whatever the tools: its
  geometry is invalid, its clearance measurement failed, or its clearance
  admits no tool. `unplannableFeatureTags(sheets)` lists them for
  `@toolpath/plan`'s `PlanRules.unplannable`, which refuses pinning them.

```ts
import { invalidFeatureTags, unplannableFeatureTags } from '@toolpath/dfm'

const leftOut = invalidFeatureTags(sheets) // <EnginePart withoutFeatures={leftOut} />
const noPass = new Set(unplannableFeatureTags(sheets))
const rules = { regionsOf, kernel, unplannable: (tag: string) => noPass.has(tag) }
```

A feature with no sheet yet is in neither list: until its datasheet is read,
it is shown and can be pinned.

## Turning rules

`TURNING_RULES` is the turning vocabulary: turned subjects (grooves, threads,
axial holes, OD and ID features) and their measures. Each vocabulary keeps its
own rules: a rule-set file of the other process is refused, and
`parseRules(raw, TURNING_RULES)` drops milling ones. A view here that names a
rule or feature takes the vocabulary last, and reads milling where it is left
out.

```ts
import { checkTurnedPart, turnedStretches } from '@toolpath/dfm'

// From a part analysis's `turning.features`.
const stretches = turnedStretches(report.turning.features)
const check = checkTurnedPart(stretches, rules)
```

The Engine reports a stretch both ends of the part reach as two features, one
per end; `turnedStretches` makes them one again, under the first one's tag. A
stretch breaks a rule only if it breaks it from every end it is cut from, and
every stretch counts — a turned face has one reading — so nothing is left in
`otherTags`. Turning is experimental in the API, so a datasheet field that is
missing or malformed is no figure, never an error.

## Rule-set files and the LLM prompt

These are in `@toolpath/rules`: `serializeRuleSet(rules, { process:
MILLING_RULES.process })` writes a set as one JSON file,
`parseRuleSetFile(text, [MILLING_RULES])` reads one back, and
`llmRulePrompt([MILLING_RULES], rules)` is a prompt that walks an LLM through
writing a set for a shop.

## Pinch points

The widest tool a feature admits, standing where the feature is tightest. The
data is here. **Drawing it is the viewer's job, and needs `@toolpath/viewer`**;
this package does not depend on it. The viewer's `<ToolMarks>` knows nothing of
datasheets:

```tsx
import { useMemo } from 'react'
import { pinchLabel, pinchMark, placePinchTool } from '@toolpath/dfm'
import { featureTriangles, ToolMarks, usePartContext } from '@toolpath/viewer'

// A child of <EnginePart> or <PartMesh>, which gives it the part.
export const PinchPoints = ({ datasheet, sheet, feature, units, shown }) => {
  const { model, geometry } = usePartContext()
  // Placing the tool searches the feature's faces: once per feature, not once per render.
  const marks = useMemo(() => {
    const mark = pinchMark(datasheet, sheet, feature.featureType)
    const triangles = featureTriangles(model, geometry, feature.tag)
    const tool = mark ? placePinchTool(mark, triangles, feature.machiningDirection) : null
    return tool && mark ? [{ ...tool, ...pinchLabel(mark, units) }] : []
  }, [datasheet, sheet, feature, model, geometry, units])
  return <ToolMarks marks={marks} visible={shown} />
}
```

`placePinchTool` finds the datasheet's tool frame against the feature's faces —
the API gives its discs across the tool without saying which way x and y lie —
and stands the tool on the tightest disc, turned toward the wall that pinches
it. If the app moved the geometry to centre it, pass `origin`: where the CAD
file's zero now sits.

Show and hide it from the viewer's toolbar — `ViewerToolbar.ToolsButton` on a
`tools` control — with the state held by the app; start it shown. The tool is
an end mill made from its diameter and corner; to draw it as the app's other
tools are drawn, give the mark a `profile` from `@toolpath/tool-drawing`'s
outline of a flat or bull nose end mill that size.

## Combined body checks

`combineBodyChecks(bodies, rules)` summarizes independently calculated body checks.
Each body supplies a unique `id` (it throws on a duplicate), `label`, `status`
(`pending`, `ready`, or `error`), `check`, and `features`, with optional
`progress` and error text. The summary includes `completed`, `total` and
`failed` counts (a failed body never finishes, so only `completed + failed <
total` means still waiting), body-labelled features and required rule
violations, and totals by rule. A result for a rule that is not in `rules` is
left out, so the violations and the totals agree. Repeated feature tags across
bodies remain distinct. Alternative readings in `otherTags` are not counted as
additional violations. Geometry and painted region indices stay in each
original check; the helper does not merge parts or run jobs.

To present a summary:

- `featureColors(check)` maps each required feature's lower-cased tag to the
  worst colour of the rules it breaks, as a palette id (`red`): the one earliest
  in the palette, whatever the rules' order. A feature that breaks nothing has
  no entry. A colour's rank is its place in the palette (`rankOf` in
  `@toolpath/rules`), and `colorValue` gives its hex.
- `featureFlags(check, units, vocabulary)` maps the same features' tags to the
  rules each breaks, worst first: `{ color, words }` for each, the rule's palette
  id and its note where it has one, else its sentence (`ruleWords`).
- `featuresByType(features)` groups features by `featureType`, in the order the
  types first appear.
- `bodiesByRule(summary)` maps a rule id to the bodies that break it, in the
  summary's order, each with its violations of that rule.
