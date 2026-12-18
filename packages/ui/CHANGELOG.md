# @toolpath/ui

## 2.1.0

### Minor Changes

- c7d5dcc: `Button` takes `disabledReason`: the button looks disabled but stays focusable, is `aria-disabled` and described by the reason, shows the reason as a tooltip on hover, focus and tap, and does not call `onClick` or submit its form. `Menu.Item` takes an `icon`, centred on its first line, and a `description`, a quieter line under the label that is the item's accessible description and stays legible on a disabled item, to say why it is off. `FormField` is a labelled form control: a `<label>` wrapping its control, with optional `help` (such as a `HelpPopover`) beside the label but outside it.

## 2.0.0

### Major Changes

- 32967e5: Rules move to `@toolpath/rules`: a rule carries its target, a comparison is one-sided or a range, and a colour is a palette id whose rank is its place in the palette.

  `@toolpath/dfm` keeps the feature vocabulary (`MILLING_RULES`, `TURNING_RULES`, now typed `FeatureVocabulary`) and the checker. Removed, with what replaces each:

  - `DfmRule`, `DfmOp`, `DfmQuantity`, `RuleVocabulary`: `Rule`, `RuleOp`, `RuleQuantity` from `@toolpath/rules`; `FeatureVocabulary` for dfm's vocabularies.
  - The rule functions (`makeRule`, `describeRule`, `parseRules`, `withMetric`, `withSubject`, `withOp`, `metricInfo`, `metricsForSubject`, `subjectLabel`, `takesNumber`, value and field helpers, `RULE_COLORS`, `colorValue`, `readColor`, `compareColors`), the pickers' choices (`subjectChoices`, `metricChoices`, `comparisonChoices`, `rangeLowChoices`, `rangeHighChoices`, `rangeEnd`, `OP_TITLES`, `LOW_TITLES`, `Choices`) and the rule-set file (`serializeRuleSet`, `parseRuleSetFile`, `llmRulePrompt`, `importNote`, `importError`, `FILE_KIND`): from `@toolpath/rules`, which takes the vocabulary as an argument (`makeRule(MILLING_RULES, 'hole', 'ld', 'mm')`, `parseRuleSetFile(text, [MILLING_RULES])`).
  - `DfmSeverity`, `ruleSeverity`, `featureSeverities`, `CRITICAL_COLOR`, `WARNING_COLOR`: `featureColors(check)`, each required feature's worst colour as a palette id; `rankOf` and `colorValue` from `@toolpath/rules`.

  New in `@toolpath/dfm`: `featureFlags(check, units, vocabulary)`, each required feature's broken rules as `{ color, words }`, worst first; `brokenRules` names a rule by its note where it has one. Also `featureIs`, whose optional tool families decide milled or drilled from the planned passes (a chamfer tool or corner rounder is neither; with none, the tip angle), and `featureMeasure`.

  `@toolpath/ui`: `SeverityIcon` is removed. The Features tab of `BodyDfmResults` shows a dot and count per colour, worst first, read aloud as rule words and counts; `BodyFeatureRow.severity` becomes `flags` (each rule's colour and words, worst first), and the Rules tab names a rule by its note where it has one. `RuleList`, `ruleListKeys`, `RuleListProps` and `DfmRules` are removed: `RulesEditor` takes their place, and its optional `part` (`RulesEditorPart`: the check, features, sheets, what is chosen, `onInspect`, `onHover`) counts the features that break each rule and opens to them. New `RulesEditor` and `CopyRulePrompt` (an editor of one kind of rule exports under its vocabulary's file name; a new rule checked against a part starts as "any size"); the editor's `notes` shows each rule's sentence as the empty note's placeholder, with a pencil on hover and focus. Subjects beyond a picker's short list are grouped under their headings.

  A rule-set file holds every target in one list. A feature rule's colour is written as its palette's `#rrggbb` and a tool or operation rule's as its palette id, so a reader from before targets (the CAD Viewer before ranked colours) imports the feature rules and skips the rest.

### Patch Changes

- Updated dependencies [32967e5]
  - @toolpath/dfm@2.0.0

## 1.8.0

### Minor Changes

- ed80f8c: `Alert` is a message inside the page, `EmptyState` what an empty list or panel shows,
  `HelpPopover` a `?` button that opens a short explanation, and `Tour` a controlled walk through
  on-screen controls, one anchored step at a time. `Callout.Content` takes `closeLabel`, the
  accessible name of its close button ("Close" by default). `Tooltip` keeps the same trigger
  with or without a `tip`, so a child whose tip comes or goes is not mounted again and keeps focus.

## 1.7.0

### Minor Changes

- ab964f0: `TreeGroup` folds rows under a header, for lists that lay out their own rows rather than through
  `Table`. `TreeGroup.Header` sets the header apart, `TreeGroup.Toggle` is its caret (a 24px target,
  `aria-expanded`, `aria-controls`), and `TreeGroup.Items` is the `role="group"` of its rows,
  shown while it is expanded. The root, header and items take `div` props and a `ref`. Given a
  `disabledReason`, the toggle stays focusable but does nothing, and gives the reason as its
  description and as a tooltip. `TreeGuide` draws `Table`'s tree connector down a whole row, ending
  at its branch for the last item. Neither needs `Table` or its context; the application holds
  whether a group is expanded.

## 1.6.1

### Patch Changes

- 2b77996: Build with tsdown instead of tsup, which is no longer maintained. Entry points, exports and types are unchanged. Published JavaScript now keeps source comments, and internal chunk file names differ.
- Updated dependencies [2b77996]
  - @toolpath/dfm@1.4.1

## 1.6.0

### Minor Changes

- a01c765: The DFM views import their logic from `@toolpath/dfm`, and `@toolpath/ui` no longer depends on
  `@toolpath/tool-support` directly. `storageFolds` and `FoldStore` now come from `@toolpath/dfm`, and
  `storageFolds` takes a third argument, `{ shutAtFirst }`, for sections that start shut until someone
  opens them. Its option and storage types, `FoldOptions` and `FoldStorage`, are exported too.

  `RuleList` dims exactly the rules it sinks to the bottom, `ruleListOrder`'s quiet ones. A rule
  broken only by readings a plan can do without, and the rule just added, are no longer dimmed.

  A range's low-end picker is titled the way its symbol reads (`≤` is "at most"), not as the same
  comparison from the measure ("at least").

### Patch Changes

- Updated dependencies [a01c765]
  - @toolpath/dfm@1.4.0

## 1.5.0

### Minor Changes

- c95051b: Add DatePicker for year, month, and day selection and DateTimePicker for integrated local date-time entry, with canonical values, form validation, accessible themed calendar and time controls, and controlled popup visibility. Add DateRangePicker for an inclusive day range chosen from two months side by side.

## 1.4.0

### Minor Changes

- c675f0b: Support complete multi-body scenes: `PartCollection` with body-scoped picking and shared section bounds, `usePartCollection` to load every body's mesh and swap in each analysis mesh as it arrives, `displayMeshModel` to draw a part's display mesh before its analysis, and combined DFM results with body identities. `@toolpath/dfm` adds `combineBodyChecks` and its `BodyDfmSummary`, with `ruleSeverity`, `featureSeverities`, `featuresByType`, `bodiesByRule` and the `DfmSeverity` type to present it. `@toolpath/ui` adds `BodyDfmResults`, which lists the rules as the rule list does and the features by body, and `SeverityIcon`, which marks a feature that breaks a rule.

### Patch Changes

- Updated dependencies [c675f0b]
  - @toolpath/dfm@1.2.0

## 1.3.0

### Minor Changes

- 682f4da: `ToolDock.LayoutToggle` shows the dock's gray focus ring, not the kit's blue one. `Combobox.Button`
  takes a `className`, after its own classes, so an app can give it the same ring in a dock menu.

## 1.2.0

### Minor Changes

- 6120f6c: `ToolDock` is a toolbar for more tools than fit on a bar, in one of two layouts: `spread`, with the
  pinned tools on the bar and every tool under All tools; or `grouped`, with the pinned tools beside a
  menu for each group. A tool can be pinned from All tools or its menu, and both layouts share the
  pins. `defaultLayout` picks the layout an app opens in, and `ToolDock.LayoutToggle` lets people
  switch. Every menu and panel opens 4px above the bar, and `ToolDock.useBarPopout` puts an app's own
  popup there too. The dock and its menus are dark in either theme, and `ToolDock.Tooltip` gives an
  app's own control the dock's tooltip. `viewerToolGroups` in `@toolpath/viewer` gives the viewer's
  toolbar controls in groups, with labels, notes and icons, ready for the dock; an app can rename a
  tool or replace its note. `Toggle` takes an `aria-label`.

## 1.1.0

### Minor Changes

- 99cb5a8: `@toolpath/dfm` is now the DFM rules and the part checker only: logic, data types and functions,
  with no React, no DOM and no CSS. Its one dependency is `@toolpath/tool-support`; it no longer
  needs `@toolpath/ui`, `react`, `react-dom` or `@phosphor-icons/react`. The root entry and
  `@toolpath/dfm/model` are now the same entry.

  The DFM views moved into `@toolpath/ui`: `RuleList`, `ReachChart`, `ReachDrawing`, `FeaturePanel`,
  `FeatureDetails`, `CandidateList`, `ComparisonTable`, `Swatch`, `storageFolds`, `ruleListKeys`,
  `candidateListKeys`, `listKeys`, `isField`, and their prop types. `@toolpath/ui` now depends on
  `@toolpath/dfm` and `@toolpath/tool-support`.

  `@toolpath/dfm` also exports the rule editing, field and unit helpers the views read, among them
  `directionLabel`, `featureRows`, `formatMeasured`, `lengthValue` and `unitLabel`.

  The rule list has no "Copy LLM prompt" button any more. Import and Export stay.

  To migrate:
  - Import the views from `@toolpath/ui` instead of `@toolpath/dfm`.
  - Remove `@import '@toolpath/dfm/dfm.css';`. The `@toolpath/ui` theme covers the views' classes.
  - `MILLING_RULES`, `TURNING_RULES` and the rule types stay in `@toolpath/dfm`.
  - For the LLM button, pass your own through `actions`, calling `llmRulePrompt` from
    `@toolpath/dfm`.

### Patch Changes

- Updated dependencies [99cb5a8]
  - @toolpath/dfm@1.0.0

## 1.0.1

### Patch Changes

- 5345397: Document installation requirements, Tailwind v4 theming, public components, and
  composition examples for forms, menus, dialogs, feedback, tables, and panels.

  Remove obsolete documentation references from the UI and app-support packages.

## 1.0.0

### Major Changes

- 6eb38c7: **Breaking:** `loadUnit`, `saveUnit` and `useUnit` are gone. They are
  `@toolpath/app-support` now, unchanged in behavior.

  ```diff
  -import { loadUnit, saveUnit } from '@toolpath/ui'
  +import { loadUnit, saveUnit } from '@toolpath/app-support'

  -import { useUnit } from '@toolpath/ui'
  +import { useUnit } from '@toolpath/app-support/react'
  ```

  `@toolpath/ui` supplies styling and display; storing a person's unit preference
  is an application concern. They shipped here in 0.2.0 and 0.3.0 and are removed in the next
  release either way; taking them out now is the smallest window in which an
  application depends on the wrong package for them.

  `cn` stays, and stays public. It merges Tailwind classes, which is this
  package's own subject, and every component uses it.

  `tests/boundary.test.ts` is the check that keeps this true: every directory
  under `src/` contains a component, nothing sits loose at the top of `src/`, and
  no module imports a Toolpath sibling. Nothing shipped in this package's files
  changes for a consumer who imported only components.

## 0.3.0

### Minor Changes

- 309c8ea: Export `useUnit`, the React state around `loadUnit`/`saveUnit` this package
  already ships. It takes the storage key, like they do, so two applications on
  one origin keep their own units; it opens on millimetres and reads the stored
  preference on the first effect, so a server render and its hydration agree.

  The Toolpath template had written those three lines twice, character for
  character in both applications and differing only in the key. This is the copy
  that stops the third one being made.

## 0.2.0

### Minor Changes

- 9c3b124: Export two helpers an application had to keep beside this package: `cn`, which
  was here all along but internal, and `loadUnit`/`saveUnit` for the unit a person
  reads in. `loadUnit` reads the older `'in'`/`'mm'` spellings as well as
  `'inches'`/`'millimeters'`, so a preference already in a browser survives.

## 0.1.3

### Patch Changes

- 022bf37: `ShapeKind` and `KnownShapeKind` are now exported from `@toolpath/viewer`. They type
  `PartModelRegion.shapeKind`, which was already public and whose type a consumer had no way to
  write down — the same gap `FeatureType` and `KnownFeatureType` were already exported to close.

  Everything else here is plumbing that was exported and imported by nothing, found by `pnpm knip`
  and now module-private: the `Context` objects and provider value types behind `@toolpath/ui`'s
  combobox, menu, table, tabs, toggle, breadcrumbs and link, its `ROW_HEIGHT` constants and the
  inner `Table` that `TableRoot` wraps; and `IndexableFeature` in the viewer. Neither package's
  entry point changes shape, but `@toolpath/ui` ships `src`, so the files a consumer receives
  differ. An unused `ThreePoint` alias and an unused `three-stdlib` devDependency are gone.

- 66b7be1: Remove a stale `eslint-disable` directive naming a rule this repo does not configure. No behavior
  change; `@toolpath/ui` ships `src`, so the file a consumer receives differs.

## 0.1.2

### Patch Changes

- 340ed33: Declare the supported Node version. Both packages now carry `engines.node: ">=20"`, matching
  `@toolpath/api` and `@toolpath/tool-scraper` and the ES2022 output they already build.

## 0.1.1

### Patch Changes

- 9f87ad9: Retune icons across the component set. Carets, checks, and close buttons pick
  up explicit Phosphor weights (`bold`/`regular`) instead of inheriting the
  default, the combobox trigger trades `ArrowsOutLineVertical` for the
  conventional `CaretUpDown`, and the "press enter" affordance in combobox items
  and editable cells trades `ArrowBendUpLeft` for `ArrowElbowDownLeft`. Sizes
  shift a step where icons sat visually heavy (breadcrumb separators, pagination
  chevrons), and `Input` icons now self-center so suffix icons stay aligned at
  every input size.
- 2dc3546: Update published package repository links after the repository rename.
- c02c8d4: Stop `Button` throwing away a click when something re-renders mid-press.

  The inner surface was a component declared inside `Button`, which makes it a new
  component _type_ on every render. React therefore unmounted the content subtree and
  mounted a fresh one each time — and a `click` is only dispatched when `mousedown` and
  `mouseup` land on the same element, so any render occurring between the two halves of
  a press silently swallowed the click. A hover handler on an ancestor is enough to
  cause that render, which is why it presented as intermittent.

  Nothing said anything was wrong: the button stayed in the tree, matched by role and
  name, and reported enabled throughout. It cost two long debugging sessions in the part
  viewer before the cause was found.

  The surface is now an element built by a plain function rather than a component
  declared during render, so its identity survives. Covered by a test that asserts node
  identity across a re-render — `fireEvent.click` dispatches straight at the element and
  jsdom does not build a click from `mousedown` and `mouseup`, so a click-based test
  passes either way.
