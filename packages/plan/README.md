# @toolpath/plan

Plan mode for Toolpath: the plan a person states for a part, every edit they can make to it, and the
plan Toolpath makes from it. A person sets up the ways the part is held, on which machines, states the
features cut in each and the directions they are cut from, and marks done faces that need no work. These are plain
functions over plain data, with no React, no DOM and no database, so a server and a browser can
read the same rules. Use it in any app that plans parts with Toolpath: a quoting app, a planning
app or a CAM tool.

```sh
pnpm add @toolpath/plan
```

```ts
import { actionsFor, applyDraftAction, planDetails, statementOf } from '@toolpath/plan'
```

The package is logic only: no React, no DOM and no CSS. Its one dependency is
`@toolpath/tool-support`, for the inch constant (`MM_PER_INCH`). A view over these
rules belongs in `@toolpath/ui`. `@toolpath/plan/parts` is the other entry (see
[The plan's details](#the-plans-details-plandetails)). The stock, the tool crib and units are in
[`@toolpath/quoting`](../quoting): `@toolpath/quoting/inputs` and `@toolpath/quoting/units`.

## Your app's own fields

The draft holds only what Toolpath plans from. Your app keeps its own fields beside it, such as
when it was saved, who changed it, or the material picked. `applyDraftAction` takes any object that
holds the constraints and gives it back with your fields as they were:

```ts
import type { Constraints } from '@toolpath/plan'

interface MyDraft extends Constraints {
  savedAt: string | null
}
```

For example, the quoting app's draft holds the part's material, machine, stock and tool crib this way.

## Two layers

A page holds the person's edits until they choose to send them: that step is called Apply in
these docs, and Discard throws the edits away.

Plan mode has two layers:

- **The draft** (`Constraints`): what a person asks for. It holds setups, the features stated in
  them, and the faces done. It starts empty: with nothing stated, Toolpath plans the part itself.
- **The plan** (`EnginePlan`): what Toolpath planned. It holds setups, each with its direction and
  its actions, and the issues it could not reach.

The draft is a plan (`DraftPlan`): its setups in machining order, and `mayAddSetups`, whether
Toolpath may add setups after them. Each level owns its own settings and inherits none:

| Level          | Holds                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------- |
| `DraftSetup`   | Its machine and tool crib, workholding, direction (Setup Z), process (3 axis or 3+2), and features |
| `DraftFeature` | A feature of the part's by `tag`, or one of the setup's own by `custom` regions, and its direction |

A feature's `direction` is the one its tool points from; absent, the setup's own, and a direction
equal to the setup's is stored absent. A 3 axis setup cuts only from its own direction, so its
features carry none. A 3+2 setup reaches its own direction and every direction within its
machine's tilt of it, never the opposite one, and on a vacuum table none but its own
(`setupReaches`, as the Engine reads a setup's reach); 3+2 on a vacuum table is refused. A tilt with no
feature means nothing, so nothing else stores one, but an empty frame. A 3+2 setup stores its
frames in order (`DraftSetup.frames`): every direction it cuts from, each once, one for each of its
features' directions, and any it was given empty (`addFrame`), never sent; `framesOf` groups its
features by them, named "Frame 1", "Frame 2"… by place, and a 3 axis setup has none. A frame that
loses its last feature goes with it. A setup stored before frames were reads its frames from its
features, its own direction first, then each in the order a feature first names it. A frame's id
is `frameIdOf(setupId, direction)`, the same while it keeps its direction; edits name a frame as
`{ setupId, direction }` (`FrameRef`). Setup ids are unique, and none begins `[`, as frame ids do.

`planSpecOf` states the draft as one Engine plan spec, a stated setup per setup in order, each
held in its direction with its workholding and, where a vise setup states one, its `viseGrip` (mm,
`0 < min <= max`; absent, Toolpath's own, `DEFAULT_VISE_GRIP_MM`), for your app to add its
machine and crib to, and each feature with its `direction` where it is not the setup's; a 3+2
setup of no features is stated as none, for Toolpath to choose its tilts. Toolpath adds setups
after the last only, where the plan says so, and a draft of no setups states no `setups`. Toolpath
plans setups one after another with the same machine, crib (the same libraries in the same order),
workholding and grip held (`gripHeld`, none stated as the default's) as one group, each group
over what the ones before it leave, and holds a direction once a group. A 3+2 setup on a machine
is sent its machine's tilt (`sendsTilt`) and a 3 axis setup none, and the Engine groups by
the machine as sent, so the two are never one group. Groups are not stored: `setupGroupsOf` is the
one place that says what they are. A machine supports some
processes (`MachineProcess`) and tilts so far; the package does not know machines, so
`PlanRules.maxTiltOf` gives each machine's tilt (none for a setup with no machine), the one source
of it, `setMachine` takes the new machine's processes, and `setProcess` the processes the machine
runs. `PlanRules.processesOf`, optional, gives the processes each machine runs: `fromPlan` states a
setup 3+2 on one that runs no 3 axis, whatever its directions.
`outOfReach(setups, maxTiltOf)` is the check a server runs on a whole draft: each setup and each
direction it states a feature from that it does not reach: what a send refuses.
`newlyOutOfReach(before, after, maxTiltOf)` is what a save refuses, as an edit is refused: only the
features it puts out of reach, so a machine tilting less since does not block an unrelated save; a
feature of a setup's own whose regions are edited is the same feature. `parseDraftPlan` does not
check reach, as it does not know machines.

The draft goes to Toolpath, and the plan comes back. A person can start a draft from the plan's
setups, each read as a `PlannedSetup`: the stated setup it came from (`statedSetup`, the draft's
setup `k`; absent for one Toolpath added), workholding, directions and the features it takes, each
stated from its own direction in the plan (its row's `direction`, never a pass's) where the setup
reaches it:

```
draft ──planSpecOf──▶ plan spec ──▶ Toolpath ──▶ EnginePlan
  ▲                                                │
  └──────── planFromResults / setupsFromPlan ◀── PlannedSetup
```

Each edit is a function from the draft as it is to the draft as it will be, or `{ refused }`, a
`Refusal`, when the edit cannot be made (`Edited`). Nothing here throws on typed input; read a
stored draft through `parseDraftPlan` first, which answers `{ invalid }`, a `DraftInvalid` kind
for your app to word, for data it can't read. A draft stored as a tree of folders, as releases
before this shape stored it, is read with `upgradeDraft(old, part, maxTiltOf)`: each top folder a
setup on the part's machine and crib, held in a vise, its orientations' features and its followers'
merged in, each from its direction. An orientation its setup's machine does not tilt to — any with
no machine, one past the machine's tilt, or the one opposite the setup — is a 3 axis setup of its own
after it, as it was sent before setups tilted, and a setup left tilting none is 3 axis, the first such
split keeping its id and name where it has nothing of its own: the plan passes `outOfReach` and plans
as it was sent. Without `maxTiltOf` it never fails for an orientation beyond a machine's tilt:
`outOfReach` finds that later.

`classifyFaces` (in `/parts`) reads what the draft and the plan leave of each face: assigned,
at shape in stock, done, open, machined or not machined (`COVERAGE_KINDS`). A viewer paints faces
from it.

### Trimmed features

A plan's tags (an action's `featureTags`, its `setupPlan`, a setup's `unmachined`) can name a
feature the part's report does not list: what is left of a report feature once a statement keeps
some of its faces away. Done faces trim from API 1.30.0; an assigned feature sharing faces with it,
maybe from another direction, trims from the Engine release that plans with tp-kernel 0.29.
Toolpath serves these as the plan's `trimmedFeatures`, which `EnginePlan` holds as optional: null
or absent from an older Engine, read as none (`trimmedFeaturesOf`). Toolpath keeps each trimmed
feature for the part, so a draft can assign its tag and a statement sent back can name it.

`planFeaturesOf(reportFeatures, plan, assigned?)` is the one join of plan tags to features: the
report's features, then each trimmed one shaped as a report feature, marked `trimmed: true` and with
its `fromFeatureTag`. A trimmed tag the report lists already is the report's feature, here and in a
row alike (`unlistedTrimmedFeatures`). Pass it as `features` to `classifyFaces` and `groupFaces`, so
a trimmed feature's faces read as machined where the plan cuts it. The constraints view passes its
assignments too: a trimmed feature is in it only where it is assigned. Its faces never include a
done face, so assigning one unmarks nothing.

`planView` and `resultsView` mark a trimmed tag's row `trimmed` and label it from what it was
trimmed from, `Pocket (custom)`, or from its own type where Toolpath does not say or the part has
no type for that feature (`trimmedFeatureLabel`). `customLabel(base)` adds the ` (custom)`, for an
app to name a feature of its own the same way. The row takes its origin's bore (`featureBore`)
where the trimmed type is the origin's, so a trimmed hole groups with the holes of its bore; where
the type changed, it has none. `trimmedOrigin(feature, typeOf)` is that rule: the feature a trimmed
one borrows its datasheet, bore, rules and type from, or null. `trimmedByTag(plan, part)` and
`featureRow(part, trimmed, tag)` are the lookups the views read rows with, for an app that names a
tag the same way elsewhere. A tag the part has a type for (`featureType`) is the report's, and reads as the report's row:
`PlanPart` reads the report alone. `draftView(draft, part, plan)` reads an assigned trimmed tag the
same way from the latest plan, and as the part labels it with none. `planFromResults` (and
`fromPlan` with `assignments`) assigns trimmed tags where they were planned, as it assigns any
feature.

What the app does:

- Parse the plan's `trimmedFeatures` into `EnginePlan`.
- With `planDetails`, nothing more for the views: it passes `planFeaturesOf` to `classifyFaces` and
  `groupFaces`, and the latest plan to `draftView`, and gives each view's list as `features`. An app that builds its page from `/parts` passes
  `planFeaturesOf` with the assignments (`assigned`) in the constraints view, without them in the
  results view, and the latest plan to `draftView`.
- Look a tag's faces up for selection, zoom and `PlanRules.regionsOf` through `planFeaturesOf`,
  so a trimmed tag resolves to its own faces.
- DFM: count a trimmed tag's time and flags as its own, measured by the rules and datasheet of
  its `trimmedOrigin`, else by its own type. The rules are the app's, so the package does not look
  them up.

### Faces at shape in stock

A part cut from another body of its file (`@toolpath/quoting/inputs`' `BodyStock`) can have faces
that body already leaves at their final surface. Pass their regions to `classifyFaces` in the
results view as `materialFree`, or to `planDetails` as `materialFree`: those faces are at shape
(`atShape`), ranked above done, never Not machined, and covered, and `details.faces` shows them as
`atShape`. They are not the shop's done faces: never send them as `doneRegions`. The constraints
view takes none.

## Edits: one menu, one function, one question

A page edits the draft through three things, and nothing else:

- `DraftAction`: every edit a person can make, as one closed list. Each action carries all it
  needs, so the same action on the same draft gives the same plan: a new id for anything it makes,
  which must not be in the draft yet, and for a feature the direction it was read from.
- `applyDraftAction(draft, action, rules, saved)`: carries out any action. It answers `{ draft }`,
  with `facts`: what else it did to the plan. Or it answers `{ refused }`, a `Refusal`: a `kind`
  and its facts, which your app words for the person. An action that changes nothing answers the draft as it was. `saved`, the
  plan as saved, is what a pick among a click's readings puts back; the session passes it.
- `actionsFor(draft, target, rules)`: what can be done here. The target is the part, a setup or a
  frame (`{ id }`, a frame by `frameIdOf`), a feature read from a direction, or faces picked on the
  part. A page offers these kinds of action, and no others. Three follow other controls: the two picks among a click's
  readings, offered where a click read more than one feature, and `fromPlan`, offered while the
  plan holds no setups and Toolpath has planned the part.

A drag says why a drop can't be made while it hovers: try the drop with `applyDraftAction` and show
its `refused`, in your app's words. A feature edit names its setup and, where it needs one, the
direction it is cut from there. A picker of features for a setup offers those read from directions
it reaches: `setupReaches(setup, tiltOf(setup, rules.maxTiltOf), direction)`.

Your app decides which features a click on the part means (its readings) and which faces a Mark done
click takes. After a pick among a Mark done click's readings, the pick is the click: send the next
pick with `click: { tag, regions: rules.regionsOf(tag) }` for the feature picked.

`rules` (`PlanRules`) reads the part: the faces of each feature, and the kernel that numbers them.
Its optional `unplannable` says which features Toolpath plans no pass for whatever the tools: build
it from the part's datasheets with `@toolpath/dfm`'s `unplannableFeatureTags`. Toolpath takes an
assignment of such a feature and plans nothing for it, so an assignment that adds one is refused and
not offered; one assigned already can still be let go or moved. Without it, as before the datasheets
are read, every feature can be assigned. Its optional `directionOf` gives the direction each feature
is read from, as one of the part's candidate directions; with it, `adopt` and a pick among a click's
readings state each feature from its own direction, else the frame's. Its optional `maxTiltOf`
gives each machine's tilt. Its `defaults` (`DraftDefaults`) are what a setup added first is made
with: its machine, crib, workholding and process; in a quoting app, the assembly's. A setup added
after another copies that one's instead, so it joins its group. New setups are named "Setup N"
(`nextName`).

```ts
import { actionsFor, applyDraftAction, type DraftAction } from '@toolpath/plan'

const offered = actionsFor(draft, { id: 'holes' }, rules) // show these as buttons

const press = (action: DraftAction) => {
  const result = applyDraftAction(draft, action, rules)
  if ('refused' in result) {
    showMessage(refusalText(result.refused)) // your app's words for each kind
  } else {
    setDraft(result.draft)
  }
}
```

| Kind                  | What it does                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `addSetup`            | A setup at a place (last by default), as the setup above it is: first, as the defaults say                 |
| `rename`              | A new name for a setup                                                                                     |
| `remove`              | What Delete removes: setups with all they state, frames with their features, and assignments               |
| `move`                | A setup to a place among the setups                                                                        |
| `moveWithin`          | A setup moved up or down beside its neighbors                                                              |
| `setMachine`          | A setup's machine, given the processes it runs; its tilt is `PlanRules.maxTiltOf`'s                        |
| `setToolCrib`         | A setup's tool crib                                                                                        |
| `setMayAddSetups`     | Whether Toolpath may add setups after the plan's                                                           |
| `setWorkholding`      | A setup's workholding; a vacuum table makes a 3+2 setup of no tilted features 3 axis                       |
| `setViseGrip`         | A vise setup's grip; held other than in a vise, a setup's grip goes, and a setup added never copies it     |
| `setProcess`          | A setup's process, given the processes its machine runs                                                    |
| `setDirection`        | A setup's direction: a 3 axis setup's features turn with it, a 3+2 setup's keep their directions           |
| `addFeatures`         | Features stated in a setup, each from its direction, taking their faces over unless `share` keeps both     |
| `moveFeatures`        | Features moved to another setup, each keeping its direction                                                |
| `joinSetup`           | A setup made frames of a 3+2 setup: its features moved there, each keeping its direction, and it removed   |
| `addFrame`            | An empty frame of a 3+2 setup, after its others, at a direction it reaches and has no frame within 0.1° of |
| `setFrameDirection`   | An empty frame turned to another direction it reaches and has no frame at, in its place                    |
| `assignInto`          | In an open frame: a left click states the feature in its setup, a right click takes out one stated there   |
| `assignFrom`          | The feature in the first setup held along its direction, else reaching it, else a new one; let go there    |
| `unassign`            | The feature let go: Toolpath decides where it is machined                                                  |
| `markDone`            | Faces done; an assignment whose every face is done is let go                                               |
| `unmarkDone`          | Faces no longer done                                                                                       |
| `chooseAssignReading` | After a click in a frame read several features: another of them meant instead                              |
| `chooseDoneReading`   | After a Mark done click read several features: another of them done instead                                |
| `fromPlan`            | Start from Toolpath's plan: its setups on the machines given, and with `assignments` its features          |

The region tools' actions (`assignRegions`, `editFeature`, `unassignCustom`, `openRegions`,
`adopt`, `ignoreRegions`, `trimmedAsOwn`) and `setThreads` follow the page's own controls. A
feature of a setup's own is named by its place among the setup's features (`FeatureRef`).

Each kind makes the plan Toolpath's own app makes for the same click; the package's tests hold each
to the app's own helper. An assignment, of any kind, does what assigning does there: the person's
assignments whose every face it covers are let go, and its own faces are no longer done. Assigning a
feature where it is assigned already lets it go, as a right click does. A left click on a feature in
the open frame's setup already sends nothing: it stays, and a pick among its readings
(`chooseAssignReading`, `target: 'add'`) assigns another beside it.

`facts` say what the action did to the plan beyond the draft's own change: the assignments an
assignment `replaced`, the faces it `unmarked`, the assignments that marking done `unassigned`, and
whether an assignment `added` a setup. A pick among a Mark done click's readings says only what it
marks done (its `unmarked` is empty). Where a feature is assigned now, and which frame to open,
your app reads from `details.find` and the ids it chose. Any edit that would pass the limits
is refused; so is any that would state a feature from a direction its setup does not reach
(`beyondTilt`, feature by feature; a draft keeps what was out of reach before, and only a
feature an edit puts out is refused, though another is out of reach there already), and any that would hold a direction twice in one group: `directionTaken` names the setup
held so already, or `directionsJoined` both setups where the edit joins two groups (a setup taken
out or moved, or its machine, crib or workholding changed).

A page that asks before adding a setup tries the action first, with the same draft, `saved` and
ids, and sends it only once the person says yes: `applyDraftAction` changes nothing itself.

```ts
const assign: DraftAction = { kind: 'assignFrom', tag, direction, id: crypto.randomUUID() }
const tried = applyDraftAction(session.draft, assign, rules, session.saved)
if ('refused' in tried || !tried.facts.added || (await confirm('Add a setup for it?'))) {
  send({ type: 'action', action: assign })
}
```

## Undo, Redo, Discard: the session

A page holds the person's edits until Apply in a `PlanSession`. One pure function, `nextSession`,
moves it on, so a React page gets Undo, Redo, Discard and the history from one `useReducer`:

```ts
import {
  canUndo,
  hasEdits,
  nextSession,
  startSession,
  type PlanSession,
  type SessionEvent,
} from '@toolpath/plan'

const [session, send] = useReducer(
  (now: PlanSession<MyDraft>, event: SessionEvent<MyDraft>) => nextSession(now, event, rules),
  saved, // the draft as saved, read from your server
  startSession,
)

send({ type: 'action', action: { kind: 'setMayAddSetups', mayAddSetups: true } })
send({ type: 'undo' })
```

| Event        | What it does                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------- |
| `action`     | A `DraftAction`, as one step. Refused, the draft stays and `session.refused` says why (a `Refusal`) |
| `editFields` | Your app's own fields (a material, a stock), as one step. Never the constraints                     |
| `undo`       | One step back                                                                                       |
| `redo`       | One step forward                                                                                    |
| `discard`    | The draft as saved again: one step, which Undo takes back                                           |
| `saved`      | Your Apply saved this draft: it is now the draft as saved                                           |
| `reloaded`   | The draft as saved, read again; the edits stay on it                                                |

Edits with the same `coalesce` key, one after another, are one step: use one key while a dialog is
open. Undo reaches back `UNDO_LIMIT` (100) steps, or your rules' `undoLimit`. `hasEdits` says
whether there is anything to Apply or Discard; `canUndo` and `canRedo` say whether the buttons
work. `session.refused` says why the last action was refused (a `Refusal`), and `session.facts`
says what else it did; the next event clears both. Copy what they say into the page's own state:
the status line keeps its note after the next event, Undo included.

The session saves nothing. Your app sends `session.draft` on Apply and tells the session how it
went, with `saved`, or with `reloaded` when the plan was saved elsewhere first. Keep save stamps,
such as a version, out of the session's draft, or Undo puts an old one back. Pass the version on
`startSession`, `saved` and `reloaded` instead: a reload older than the session's is not taken.

- Start the session once the draft as saved is read, and a new one for each part: in React,
  `key={partId}` on the page that holds it. Edits kept from before a reload start as the draft:
  `startSession(saved, { draft: kept, version })`.
- `rules` is `PlanRules` (the part's faces and kernel), and four optional fields. `locked`: the
  plan can't be changed now, so no edit, Undo, Redo or Discard changes it. `isSame`: whether two
  drafts are the same plan; the default compares values, whatever the order of each object's
  keys. `rebase`: how the edits go onto a plan reloaded; by default the constraints stay as
  edited, and each of your own fields stays as edited where it was edited here and follows the
  plan reloaded where it was not. `undoLimit`: how many steps Undo reaches back.
- `editFields` takes a function of the draft as it is now, and answers the fields it changes
  (`AppFields`). It must be pure, because React may call it twice. Setups, their
  features and done faces change only through `action`, where every change is checked: any `editFields`
  answers for them is passed over.

## Every "no", and why

The package says no only where it must. Each refusal is a `Refusal`: one of these `kind`s, with
the facts your app needs to word it. A setup it names is a `DraftRef` (`id` and `name`).

| `kind` (facts)                        | Because of | Why                                                                              |
| ------------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| `directionTaken` (`setup`)            | Engine     | Toolpath holds each direction once a group of setups                             |
| `directionsJoined` (`setup`, `other`) | Engine     | The edit joins two groups that hold one direction                                |
| `beyondTilt` (`setup`, `direction`)   | Machine    | The setup does not reach that direction: its tilt, 3 axis, or a vacuum table     |
| `tiltedFeatures` (`setup`)            | Machine    | Features cut from other directions: it can't be 3 axis, nor on a vacuum table    |
| `tiltOnVacuumTable` (`setup`)         | Engine     | A vacuum table tilts no setup: it can't be 3+2                                   |
| `tooManySetups` (`max`: 64)           | Engine     | The most setups a plan states                                                    |
| `tooManyGroups` (`max`: 16)           | Our choice | The most groups (`setupGroupsOf`) a plan holds; the Engine may plan more         |
| `tooManyLibraries` (`max`: 16)        | Engine     | The most libraries a setup's crib lists                                          |
| `tooManyFusionLibraries` (`max`: 16)  | Engine     | The most Fusion libraries the setups' cribs name between them                    |
| `tooManyFeatures` (`max`: 5000)       | Engine     | The most features a setup states                                                 |
| `machineLacksProcess` (`process`)     | Machine    | The machine chosen can't run the setup's process                                 |
| `processNotOnMachine` (`process`)     | Machine    | The setup's machine can't run that process                                       |
| `gone`                                | Bad input  | The action names something that is not there                                     |
| `idTaken`                             | Bad input  | Two of one id could not be told apart                                            |
| `notWholeMove` / `notAnAction`        | Bad input  | The action is not one the list holds                                             |
| `needsSaved`                          | Bad input  | A pick among readings puts back what the plan as applied had                     |
| `notEmpty`                            | Our choice | Could instead add Toolpath's setups after the ones there                         |
| `noTool`                              | Our choice | Toolpath takes the assignment and plans no pass for it (`PlanRules.unplannable`) |
| `notByRegion`                         | Engine     | The part's analysis numbers no regions (no `preparationId`) to make a feature of |
| `staleFeature`                        | Engine     | Made on another analysis, its regions name other faces under this one            |

An "our choice" refusal can become a yes in a later release. Until then, it stays as it is.

## The plan's details: `planDetails`

```ts
import { planDetails } from '@toolpath/plan'

const details = planDetails({ draft, saved, plan, part, analysis, planIsOfSaved })
details.constraints.setups // the tree of the constraints
details.results.confirm // the checklist before the part moves on
details.find.assignmentOf(tag) // the setup a feature is stated in, and its direction
details.faces({ tab: 'constraints', openId: null }) // { faces, shared }, nothing open
```

`planDetails` gives an app everything it shows of a plan, from one set of inputs. Call it again when
an input changes. Each part is worked out only when it is read, and only once.

- **Inputs.** Toolpath's data only: the constraints edited now (`draft`) and as saved (`saved`, with
  whether they `changed` since Toolpath's plan), Toolpath's plan, and the part's analysis (its faces
  and features, the `kernelVersion` that read it, and its `directions`). Any draft that holds the
  constraints works, with the `kernelVersion` its assignments name: a session's draft has none, so
  lay it over the plan as saved (`{ ...saved, ...session.draft }`). The app says whether the plan is
  of `saved` (`planIsOfSaved`). `part` is how a tag reads (`PlanPart`), and each feature the checks
  name. `maxTiltOf` is each machine's tilt, for where an assignment from a direction goes. `materialFree` is the regions the part's stock body leaves at their final surface, read
  from the plan's stock envelope: at shape in the results.
- **`details.constraints`**: the tree (`setups`: a 3 axis setup listing its rows as its one
  orientation, a 3+2 setup holding its `frames`; `views`, every setup and frame), each face
  assigned, done or open (`coverage`), the faces done, the counts, and the checks before Apply.
- **`details.results`**: Toolpath's setups, named by the setups they are from while the plan is of
  `saved` (by the stated setup each came from, `statedSetup`), and `tree`, `saved`'s setups,
  each with what Toolpath's setups planned from it machine, then each setup Toolpath added; each
  face at shape in stock, machined, done or not machined; the Not machined list; the counts; whether
  the constraints changed since; and the checklist before the part moves on (`confirm`,
  `allClear`). A 3+2 setup's rows are in frames by each feature's own direction in the plan, never
  an action's: the `machiningDirection` of the feature its tag names (`planFeaturesOf`, from the
  analysis' features and the plan's trimmed ones); a row whose feature has none is in the setup's
  own direction, and with none for any row (before the analysis is read) the setup is one frame.
  The frames are the setup's `framesOf` frames, with their ids and names, then each other
  direction, numbered after them. A plan made before Engine API 1.53, which names no stated setup,
  is matched by direction, each of its setups one way a setup was sent then.
- **Checks** (`PlanCheck` before Apply, `ConfirmCheck` before the part moves on) are a `kind` and
  its facts, with a `severity`: `blocking` stops the plan being sent, `warning` and `info` are worth
  a look, and `ok` says a check passed. A confirm check that points somewhere has a `show`: the Not machined list, a setup of the
  person's (`emptySetups`), or one of Toolpath's (`planned`). Your app
  words each kind, as it does a refusal.
- **`details.find`**: a setup or frame (`locate`), its path, an assignment, where an assignment
  from a direction goes (the first setup reaching it), the setup that machines a feature, and
  whether a frame, a setup or a setup of Toolpath's plan holds one.
- **`details.faces(shown)`**: how each face shows, as a kind (`ShownFace`): in a frame's
  `direction`, `otherDirection` (with a setup or frame open, only other directions take it), `atShape`,
  `done` or `notMachined`. An open face is not listed. `shared` lists the other directions that take a face
  too, each setup's once. A face in a direction, and each shared one, names the setup whose row it is
  (`setupId`), so an app can colour all of a 3+2 setup alike. The app chooses the tab, the open setup or frame, and whether every frame shows; it gives each kind
  and direction its colour.

### The other entries

- **`@toolpath/plan/parts`**: the functions `planDetails` is built from, for an app that shows the plan
  another way. The trees: `draftView`, `resultsView` (its setups can be passed to
  `planFromResults`), `allViews`, `viewPath`, `listsTag`. Faces: `classifyFaces`, `groupFaces`,
  `planTags`, `tagSet`, `currentFor`. Checks: `planChecks`, `confirmChecks`, `allClear`,
  `changedSinceResults`. Counts and faces: `planCounts`, `shownFaces`, `sharedFaces`. Lookups:
  `locate`, `assignmentOf`, `assignedIn`, `assignTargetOf`, `setupOf`, `machines`.

On the main entry, the edits a click makes: `assignEdit`, `withAssignment`, `toggleAssignment`,
`chooseReading`, `takeBack` and `replacedBy` for assignments, `markDoneEdit` and `unmarkDoneEdit`
for Mark done. `stateOf` says where a feature is, for a reading to word: its `kind` (`assigned`,
`done`, `open` and the rest, or `partOf` a larger feature, its `whole`) and the `places` that hold
it; `readingOf` builds the plan it reads from the tree's views and `classifyFaces`. `projectRow`
says where a dragged row — a setup — can land: the app gives the rows it shows
(`FlatRow`), the gap the pointer is in and the depth it is dragged to, and gets back the depth
allowed and a `DropAt`: a row's id and a zone, or `{ zone: 'first' }` or `{ zone: 'last' }` at the
top, with no row named.
The pointer, the rows and the pixels stay in the app.
`directionAnalysis` says whether a direction has been analyzed.

## Holes and threads

```ts
import { catalogThreadOf, holeRows, type HoleShape } from '@toolpath/plan'
```

A person treats identical holes as one: twelve M6 tapped holes are one row, one name and one edit.
A group is a way of showing holes only; Toolpath is still sent each hole.

- **`holeKey(shape)`**: what identical holes share, as a string: kind (`holeKindOf`), bore, depth,
  the bottom's cone, the thread (with its % and process, where a person stated them) and the
  direction it is read from, each to four places. Check `isReadHole(shape)` first: a figure that is
  not a finite number gives every such hole one key.
- **`holeRows(rows, alike?)`**: a list's rows with identical holes as one row, where the first of
  them is listed. `alike` adds what else they must share, such as a setup's tool. A row whose
  `bore.hole` is absent, or has a figure that is not a finite number, is never grouped.
- **`holesAmong(features, regions)`**: the holes all of whose faces are among some regions, as
  rows, and the regions left.
- **`holeGroupsOf(holes)`**: holes as groups of identical holes in one place (a setup, ignored,
  left to Toolpath), smallest then shallowest. Identical holes in two places are two groups. A
  hole with a figure that is not a finite number is a group of its own, after the rest.
- **`Constraints.threads`** (`HoleThread`): threads a person states on holes, by region, with the
  `preparationId` that numbered them; `threading: null` makes a hole plain. Edit them with the
  `setThreads` draft action (`setThreadsEdit`), which also drops threads stated under another
  analysis (`staleThreadsOf`). `planSpecOf` sends them as `regionThreading` (`regionThreadingOf`).
  `parseThreads` reads them as stored or sent: a thread is its catalog name, with the catalog's
  dimensions. `closestThreads` (only threads the hole takes), `tapDrill`, `holeFitOf` (`tooWideFor`, or
  `tooNarrowFor`: narrower than `sharpCrestOf`, where the thread's flanks meet) and
  `defaultPercentage` help offer one.
- **`FeatureBore.hole`**: give it to `featureSections` and a hole type's rows are sectioned by
  identical holes, smallest then shallowest, instead of by bore alone.
  `FeatureBore.apart` lists a hole apart from those identical to it, by its key: one a person took
  out of its group.
- **`THREAD_CATALOG`**: 76 ISO metric 6H and 52 Unified 2B threads, in millimetres, with the
  limits of the hole each is cut to. `catalogThread(name)` finds one by name, and
  `catalogThreadOf(diameter, pitch)` finds the one a modeled thread is. The catalog is frozen.

`tests/sdk-contract.test.ts` checks these types against `@toolpath/api`'s. The type checker
(`pnpm check-types`) runs that check; `vitest` alone does not.
