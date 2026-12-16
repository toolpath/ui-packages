# @toolpath/plan

## 2.0.0

### Major Changes

- dd71004: A plan draft is now a fixed hierarchy instead of a free tree of groups. A draft is a plan
  (`DraftPlan`): `Constraints.setups`, the setups in machining order, and `Constraints.mayAddSetups`,
  whether Toolpath may add setups, in any direction, after them. A setup (`DraftSetup`) holds its
  machine (`machineProfileId`, empty for none chosen yet) and tool crib (`toolCrib`), its workholding,
  its direction and its process (`'3axis'` or `'3+2'`), and its features (`DraftFeature`): each a
  feature of the part's by `tag` or one of the setup's own by `custom` regions, with the `direction` it
  is cut from, absent for the setup's own (a direction equal to the setup's is stored absent). A 3 axis
  setup's features carry no direction. Nothing is inherited.

  A setup reaches its own direction and, 3+2 off a vacuum table, every direction within its machine's
  tilt of it, never the opposite one (`setupReaches`, as the Engine reads a setup's reach). The package does
  not know machines: `PlanRules.maxTiltOf` gives each machine's tilt (none for a setup with no machine),
  and `outOfReach` checks a whole draft's reach for a server. A 3+2 setup stores its frames'
  directions; `framesOf` reads them with their features, its own first, named "Frame N" by place, each with a
  stable id (`frameIdOf`); a 3 axis setup has none. Edits name a frame as `FrameRef`
  (`{ setupId, direction }`).

  `planSpecOf` states a draft as one Engine plan spec: a stated setup per setup, in order, held in its
  direction with its `workholding`, for the app to add its machine and crib to (Engine API 1.53), each
  feature with its `direction` where it is not the setup's; a 3+2 setup of no features states none, for
  Toolpath to choose its tilts; `additionalDirections: []` where Toolpath may add no setup; and no
  `setups` for a draft of none. `statementOf` (a part with no region numbering) states each setup once for
  each direction it states features from (`directionsOf`), as setups of their own, since a `setupPlan`
  tilts none; `describeClause` counts them so when it names a refusal's setup, and each setup once with
  its new last argument `'planSpec'`. The Engine plans setups one after another with the same machine, crib (the
  same libraries in the same order) and workholding as one group, and a 3+2 setup on a machine, sent
  its machine's tilt (`sendsTilt`), never in one with a 3 axis setup; groups are not stored, and
  `setupGroupsOf` alone says what they are. A setup's direction is held once in each group, so an edit
  to a setup's machine, crib, workholding, direction or place, or one taking a setup out, is refused
  (`directionTaken`, `directionsJoined`) where it would hold a direction twice in one. Every edit is
  held to limits (`limitPassed`): the Engine's 64 setups, 16 libraries in a crib, 16 Fusion (explicit)
  libraries across the cribs and 5,000 features in a setup, and the package's own 16 groups, where the
  Engine may plan more; and refused (`beyondTilt`)
  where it would state a feature from a direction its setup does not reach, feature by feature. A
  direction that is the zero vector is no direction, and is refused where read (`isDirection`).

  Removed: `DraftGroup` and the old `DraftSetup` (a group), `Frame`, `PlacedGroup`,
  `Constraints.additionalDirections` and `additionalDirectionsSent`, `parseDraftSetups`, `withGroups`,
  `placedGroups`, `addGroup` and `AddGroupOptions`, `addSetup`, `removeGroup`, `liftLoneGroup`,
  `MoveGroupOptions`, `heightOf`, `MAX_DEPTH`, `nextGroupName`, `NameGroup` and
  `PlanRules.nameGroup`; the `'3+1'` process and the `'turning'` machine process; `indexedFor`,
  `isIndexed`, `frameOf`, `frameFacing`, `moveFeature` and `MoveFeatureOptions`,
  `AssignIntoOptions`, `assignedGroupByTag`, `customByFrame`; the actions `addGroup`, `renameGroup`,
  `moveGroup`, `setOrientation`, `setAdditionalDirections` and `moveFeature`; the refusals that
  policed nesting (`tooDeep`, `intoItself`, `hasOrientations`, `orientationOutsideSetup`,
  `orientationNeedsAxes`, `holdOnlySetup`, `directionIsSetup`, `otherWay`) and `noGroupFacing`; and
  the `DraftInvalid` kinds `noSetups`, `groupId`, `tooDeep`, `groupDirection` and `notFeatureTags`.

  Added: `DraftPlan`, `DraftFeature` (`TagFeature`, `OwnFeature`), `DraftFrame` (read, not stored),
  `FrameRef`, `FeaturePlace`, `SetupSettings`, `CribLibrary`, `Workholding`, `PlanMadeFrom`,
  `MaxTiltOf`, `Unreached`; `setupReaches`, `tiltOf`, `outOfReach`, `framesOf`, `frameIdOf`,
  `featureDirection`, `featureIn`, `featureIndex`, `isTagFeature`, `tagsOf`, `setupGroupsOf`, `sendsTilt`,
  `directionsOf`, `newlyOutOfReach` (the features an edit or a save puts beyond reach, feature by
  feature: a feature of a setup's own is the same one, its regions edited),
  `limitPassed`, `parseDraftPlan`, which checks a stored plan, and `upgradeDraft`, which reads a draft stored as a tree of groups;
  `PlanRules.defaults` (`DraftDefaults`: the machine, crib, workholding and process of a setup added
  first), `PlanRules.maxTiltOf` and the optional `PlanRules.processesOf` (`ProcessesOf`: the processes
  each machine runs); `MachineProcess`, `MACHINE_PROCESSES` and `SETUP_PROCESSES`;
  `WORKHOLDINGS` and `isWorkholding`; `locate`; `MAX_SETUP_GROUPS`, `MAX_CRIB_LIBRARIES`,
  `MAX_FUSION_LIBRARIES` and `MAX_FEATURES`; `addedSetup` (`AddSetupOptions`), `addFeatures`,
  `moveFeatures`, `nextName`, `idsOf`, `roomForSetup`, `directionTwice`, `newDirectionTwice`,
  `assignedSetupByTag`, `customBySetup`, `plannedSetups`, `Located`, `PlannedRef`, `SpecDraft`,
  `SpecFeatureStatement` and `OldPartOptions`; `PlanDetailsInputs.maxTiltOf`; the refusals
  `tooManyGroups`, `tooManyLibraries`, `tooManyFusionLibraries`, `tooManyFeatures`,
  `directionsJoined`, `machineLacksProcess` (the setup's `process`), `processNotOnMachine`,
  `beyondTilt` (`setup`, `direction`), `tiltedFeatures` and `tiltOnVacuumTable`; and the
  `DraftInvalid` kinds `notAPlan`, `tooManyGroups`, `badId` (also a setup id beginning `[`, as frame
  ids do), `setupFields` (a crib listing a library twice among them), `setupWorkholding`,
  `tiltOnVacuumTable`, `notFeatures`, `featureDirection` and `oldDraft`.

  The actions are per level. A setup: `addSetup` (at a place, copying the machine, crib, workholding
  and process of the setup above it, or `PlanRules.defaults` when first; 3 axis on a vacuum table),
  `rename`, `remove` (setups, frames by `frameIdOf` with their features, and assignments), `move` (to
  an `index`), `moveWithin`, `setMachine` (with the new machine's `processes`; its tilt is `PlanRules.maxTiltOf`'s),
  `setToolCrib` (refused for a crib listing a library twice), `setWorkholding` (a vacuum table refused
  under tilted features, `tiltedFeatures`, and making a 3+2 setup of none 3 axis), `setProcess` (3+2
  refused on a vacuum table, 3 axis while a feature is tilted) and `setDirection` (a 3 axis setup's
  features turn with it; a 3+2 setup's keep the directions they are cut from, refused where one falls
  out of reach). Features: `addFeatures` (several at once, each from its direction), `moveFeatures`
  (each keeping its direction), `assignInto` and `chooseAssignReading` (a frame as `setupId` and
  `direction`), `assignFrom` (the first setup held along the direction, else the first reaching it by tilt, else a
  setup added last), and
  the region tools, which name a setup (`assignRegions` and `adopt` with a direction, `openRegions`
  with an optional `frame`); a feature of a setup's own is named by its place among the setup's
  features (`FeatureRef`). `setMayAddSetups` is the plan's. `fromPlan` takes what the plan was made
  from (`madeFrom`, a `PlanMadeFrom`: the setups sent and the part's own machine and crib), each
  planned setup getting the machine, crib and workholding of the stated setup it came from
  (`statedSetup` is the draft's setup of that place), a setup Toolpath added the last one's, and each
  feature its own direction in the plan (`PlannedSetup.rows[].direction`, the `ResultsFeatureRow.direction`
  `resultsView` gives each row; never a pass's), in the order the plan lists them, where its setup
  reaches it, a setup being 3+2 where a feature it machines is read from another direction, or its machine runs no
  3 axis (`PlanRules.processesOf`); it keeps
  `mayAddSetups`, and is
  refused (`directionsJoined`) where two of the plan's groups come to be one and that passes over a
  setup of it. `setupsFromPlan` (was `groupsFromPlan`) and `planFromResults` take it too, and each
  machine's tilt and processes.

  Renamed for the levels: `GroupRef` is `DraftRef`; the refusal `groupGone` is `gone`, and
  `directionTaken` and `directionsJoined` name `setup`s; `renameGroup`, `removeGroups`, `moveGroup`,
  `moveSetup`, `setOrientation` and `setSetupProcess` are `rename`, `removeFromPlan`, `move`,
  `setDirection` and `setProcess`; `findPlaced` is `locate`; plan checks name their `setup`, and
  `notAnalyzed` its `direction` too; `blockedByChecks` gives `setups` and `tilts`; a tree view's
  children are `frames` (a 3+2 setup's), `allGroups` and `groupPath` are `allViews` and `viewPath`,
  `details.constraints.groups` is `views`, `details.find.group` is `locate`, `FeatureState.groups` is
  `places`, `PlanReading.groups` is `views`, `ResultsGroupView` is `ResultsTreeView`, `fromGroup` is
  `fromSetup`, `leftOut` lists setups, and `projectGroup`, `FlatGroup` and `ProjectGroupOptions` are
  `projectRow`, `FlatRow` and `ProjectRowOptions`. The confirm check `emptyGroups` is `emptySetups`,
  read from `ConfirmContext.stated`, shown as `{ kind: 'setup', id }`; a Show of one of Toolpath's
  setups is `{ kind: 'planned', idx, tags }`. `PlanSetupView.orientation` is gone: `isFrame` marks a
  frame.

  A setup of Toolpath's plan reads its `statedSetup`, `workholding` and `machineName`
  (`EnginePlanSetup`, Engine API 1.53), and is matched to the draft's setup of that place; one with
  none is Toolpath's own (`plannedSetups`, `holdsFor`, `resultsView`). A plan none of whose setups
  names its stated setup, made before Engine API 1.53, is matched by direction as before, each of its
  setups one way a setup was sent then. The Results tree lists a 3+2 setup's rows in frames by each
  feature's own direction in the plan, never an action's: the `machiningDirection` of the feature its
  tag names (`planFeaturesOf`, of `resultsView`'s new optional `reportFeatures`, which `planDetails`
  passes from its analysis, and the plan's trimmed features), which each row carries as
  `ResultsFeatureRow.direction`; a row whose feature has none is in the
  setup's own direction, and with none for any row the setup is one frame. Its frames are its
  `framesOf` frames that hold a row, with their ids and names, then each other direction, numbered
  after them. `EnginePlanAction.direction` (Engine API 1.53, optional here, for plans read before) is
  read as its tool's direction. `refusedSpecOf` gives the spec's `setups` and where each feature came
  from.

  `setMachine` with an empty `machineProfileId` clears a setup's machine: no machine yet, which
  refuses no process, and tilts none.

  A setup held in a vise can state its grip: `DraftSetup.viseGrip` (`ViseGrip`, `{ min, max }` in
  millimetres, `0 < min <= max`, `isViseGrip`), absent for Toolpath's own (`DEFAULT_VISE_GRIP_MM`,
  3 to 10, for showing; never sent). The action `setViseGrip` states it (`notAnAction` off a vise or
  for a pair that is not `0 < min <= max`), offered by `actionsFor` on a vise setup only;
  `setWorkholding` to anything but a vise lets it go; `addSetup` never copies it. `parseDraftPlan`
  refuses one on a setup not in a vise, or not `0 < min <= max` (`DraftInvalid` `setupViseGrip`).
  The grip is a setting as the workholding is: in `SetupSettings`, setups held with another grip
  are another group (`setupGroupsOf`), by the grip held (`gripHeld`: a vise setup's stated grip,
  else `DEFAULT_VISE_GRIP_MM`), as the Engine groups them, and `fromPlan` gives a planned setup its
  stated setup's. `planSpecOf` states it on a setup stating one (Engine API, experimental), and
  `EnginePlanSetup.viseGrip` reads it back where the Engine says.

  `EnginePlanSetup` takes an optional `pinchPoints`, the pinch points of the features the setup leaves
  unmachined (`PlanPinchPoint`: its `featureTag`, the `point` in part coordinates, mm, and the
  clearance `diameter` there, mm), as the setup measured them. Absent or empty on plans made before
  Engine API 1.53.0.

  Lost on upgrade: a draft that listed the directions Toolpath could add setups in now only says
  whether Toolpath may add setups, in any direction, and only after its last setup; and the names of the groups inside a setup, with their ids. An orientation its
  setup's machine does not tilt to (any with no machine, one past the machine's tilt, or the one
  opposite the setup) is upgraded to a 3 axis setup of its own, as it was sent before.

  `setWorkholding` takes the processes the setup's machine runs (`processes`, as `setMachine` and
  `setProcess` do), and refuses a vacuum table (`machineLacksProcess`, `3axis`) that would make a
  setup 3 axis on a machine that runs 3+2 alone. Breaking: a caller passes `processes`.

  The action `joinSetup` (`{ id, setupId }`) makes a setup frames of a 3+2 setup: every feature of
  setup `id` moved into `setupId`, each keeping the direction it is cut from (one with none, setup
  `id`'s), and setup `id` taken out with its machine, crib and workholding; a 3+2 setup brings all its
  frames. Refused (`notAnAction`) onto itself, onto a setup that is not 3+2, or for a setup stating
  no features (which would only be taken out), and as any edit is
  where a direction is beyond the target's tilt (`beyondTilt`) or another rule breaks. `actionsFor`
  never names it: a page offers it where a setup is dropped on a 3+2 setup.

  A 3+2 setup stores its frames (`DraftSetup.frames`, absent on a 3 axis setup): every direction it
  cuts from, in order, each once, one for each of its features' directions, and any it was given empty.
  `framesOf` reads them in that order, empty frames included; `directionsOf`, `statementOf` and
  `planSpecOf` leave empty frames out, so they are never sent and a draft with or without them states
  the same. Every edit keeps them so (`withFrames`, `reframed`, `frameDirectionsOf`): a feature from a
  new direction adds a frame after the others, a frame that loses its last feature goes with it, a
  setup turned 3 axis has none, and `remove` of a frame's id takes the frame too. `parseDraftPlan`
  checks them (`DraftInvalid` `setupFrames`) and reads a 3+2 setup stored without them from its
  features, its own direction first, as `framesOf` read it before; `upgradeDraft` so too. Edits and saves refuse an empty frame they put beyond its setup's tilt (`beyondTilt`,
  `newlyOutOfReach`); `outOfReach`, what may be sent, never reads one. The actions `addFrame` (`{
setupId, direction }`) and `setFrameDirection` (`{ setupId, from, to }`, an empty frame turned)
  are refused (`notAnAction`) off a 3+2 setup, at a direction within 0.1° of a frame the setup has
  (`matchDirection`; a direction within 0.1° of the setup's own is taken as it, any other kept as given
  where unit length, else made so), or, turning, a frame holding features; `actionsFor` never names them. The default session sameness reads a
  setup stored without frames as stored with them.

### Minor Changes

- d204042: The `addFeatures` draft action takes `share` (Keep both): features it states keep what they overlap elsewhere, so overlapping faces are cut from both, where without it they take it over: the regions of every feature added, by `tag` or of the setup's own, leave every other feature of the plan, as `adopt` takes them, what is left of one staying where it was as one of its setup's own. `facts.replaced` names each tag so let go or trimmed. With `share`, a setup's own feature cut from another direction keeps its regions too. Either way the regions added are no longer ignored, those of a setup's own feature included. `addFeatures` also moves one of a setup's own features over the same regions out of where it was (a tilt feature moved from another frame or setup), unless `share` keeps it there too.
- dd71004: A face shown in a direction (`ShownFace` of kind `direction`) and each `SharedFace` name the setup whose row lists it (`setupId`, a frame's its setup's). `sharedFaces` lists each setup's direction once per face, where it listed each direction once: two setups cutting a face from one direction are both listed.
- 8d6c075: A setup of `resultsView` planned from a 3+2 setup is machined from the ways the Results tree frames it by: one orientation for each direction its features are read from in the plan (else the setup's own), Plan Part's frames first, whatever orientations the plan gives it. Other setups keep the plan's orientations.

  `ResultsView.faceSetups` (and `PlanDetailsResults.faceSetups`) gives the setups as their faces are shown: one planned from a 3+2 setup in frames, each with the id of its Results tree frame, so that, open, every frame shows as selected, and a frame open shows only its own, as a 3+2 setup does in Plan Part. `faces({ tab: 'results' })` reads them.

  Auto setups (`planFromResults`, `statedFrom`) hold a setup planned from a 3+2 setup as that setup is held, not in its first direction.

## 1.8.0

### Minor Changes

- 754f455: `sharpCrestOf` (where a hole thread's flanks meet: its smallest major less 1.732 pitches), `tooNarrowFor` (a hole drawn narrower than that, which the Engine refuses) and `holeFitOf` (`'tooWide'`, `'tooNarrow'` or null for a hole that takes the thread), beside `tooWideFor`. `closestThreads` no longer offers a thread the hole can't take. `threadRefusalOf` reads the region and reason of a refused plan spec's thread clause.

## 1.7.0

### Minor Changes

- aa521ca: Holes as a person treats them: `holeKindOf`, `holeKey` (what identical holes share: kind, bore, depth, bottom, thread and direction), `sameHoleShape` (whether two holes are identical, each figure within 0.0001, so kernel noise across a rounding step does not split them), `isReadHole` (whether every figure of that key is a finite number), `holeRows` (a list's identical holes as one row; a hole with a figure that is not a finite number is never grouped), `holesAmong` (the holes all of whose faces are among some regions, optionally keeping apart those that differ in something else), `regionsKey` (a set of faces as a key, in any order) and `holeGroupsOf` (identical holes in one place as one group; unread holes stay apart). `FeatureBore` takes an optional `hole` shape (and `apart`, to list one hole apart from those identical to it), and `featureSections` sections a hole type's rows by identical holes where it is given, smallest then shallowest first. Adds a frozen thread catalog of 75 ISO metric 6H and 52 Unified 2B threads in millimetres (`THREAD_CATALOG`, `catalogThread`, `catalogThreadOf`); number sizes are labelled with a number sign (`#10-32 UNF`).
- 1df2a2a: Threads stated on holes: `Constraints.threads` (`HoleThread`: a hole's regions, the `preparationId` that numbered them, and a `StatedThread` or null for a plain hole), the `setThreads` draft action (offered on the part where an analysis numbered its regions; it also drops threads stated under another analysis, and states holes given that share a region as one entry), `planSpecOf` stating them as `regionThreading` hole by hole (one entry per hole, by its smallest region), and `parseThreads` (a thread is read by its catalog name, its dimensions the catalog's), `statedThreadLookup` (a hole's stated thread by its regions, built once for many holes), `staleThreadsOf`, `regionThreadingOf`. Thread helpers: `tapDrill` (cut tap and thread mill `D − %·P/76.98`, form tap `D − %·P/147.06`), `closestThreads` (always offering the closest thread), `tooWideFor`, `defaultPercentage`, `statedThreadOf`. A hole shape's thread can carry its % and process, which `holeKey` tells apart. `planSpecOf`'s `tooManyRegions` counts each `regionThreading` entry as 50 regions, and at most 400 of them (400 holes), as the Engine does. `actionsFor` reads `preparationId` from the rules it is given. `NotMachinedFeature.hole` can carry the thread the model draws in it (`thread`), so a page can name the hole by it.
- 4173247: `@toolpath/plan` now depends on `@toolpath/tool-support`: the thread catalog converts Unified threads with its `MM_PER_INCH`, the one place the tree states the constant.

## 1.6.0

### Minor Changes

- f0c8fac: What's left of a feature that loses some regions can now be cut into features the planner can read. `PlanRules` takes two optional inputs: `readingsFrom(direction)`, the regions of each feature the part's analysis read from a direction, and `touching(region)`, the regions sharing an edge with a region. Given them, an edit that takes regions out of a feature (assigning or adopting over it, editing another feature, leaving regions open, ignoring them) leaves the rest as one custom feature per reading that lies wholly in it, largest first, then one per run of the remaining regions that touch, in place of one custom feature the planner may refuse as reading as no feature. A feature a person makes of regions is kept as made. Left out, edits behave as before. `piecesOf(regions, readings, touching)` gives that cut on its own. `PlanPart.trimmedLabel(tag)`, also optional, lets an app name a trimmed feature itself; `featureRow` reads it first. `whyOf` takes an optional fourth argument, the faces left and the plan's trimmed features: a setup whose left trimmed features hold every one of those faces now reads as having planned them, where before they read as left out of every setup.

## 1.5.0

### Minor Changes

- 7b27db7: `matchDirection(directions, picked)` takes the first of a part's directions within 0.1° (Toolpath's own tolerance) of one read off its geometry, exactly as served, or the pick made unit length at index -1. `DirectionsKnown` takes `asked`, the directions asked for and not settled yet: `directionAnalysis` reads one of them as `analyzing`, whether Toolpath detected it or not; given `asked`, a detected direction not in it stays `unanalyzed` while others are analyzed.

## 1.4.0

### Minor Changes

- 4f6d182: Exports `customLabel(base)`, which returns `` `${base} (custom)` ``. `trimmedFeatureLabel` now names a trimmed feature with it: `Pocket (custom)` in place of `Pocket (trimmed)`, and `planView`, `resultsView` and `draftView` label trimmed rows so. The label text changes, so a caller that matches `(trimmed)` reads `(custom)` now.

## 1.3.0

### Minor Changes

- 2fd5a0d: `applyDraftAction` starts a draft's first setup with Toolpath adding none: an action that takes a
  draft from no setups to some sets `additionalDirections` to `[]`, where the rules carry a
  `preparationId` (only a plan spec can say it). Without one, and on a draft that states setups
  already, `additionalDirections` is left as it is. An action that leaves no setup still clears it to
  null.

## 1.2.0

### Minor Changes

- 8c884f6: A draft can say whether Toolpath may add setups after its own: `Constraints.additionalDirections`,
  optional, null or absent for any of the part's directions, `[]` for none. The draft action
  `setAdditionalDirections` sets it, offered on the part while it holds a setup, and refuses anything
  but `null` or a list of directions (`notAnAction`), keeping each as its `x`, `y` and `z` alone
  (`parseDirections`, exported). `additionalDirectionsSent` gives what a draft sends, null unless it
  states a setup, and `planSpecOf` writes it as the spec's `additionalDirections`
  (`PlanSpecStatement.additionalDirections`, optional). An action that leaves no setup clears it to
  null. `resultsView` marks a setup as `added` where groups are stated and none faces a way it is cut
  from.
- 8c884f6: `fromPlan` takes an optional `checks`, the `CheckContext` the checklist reads. With it, Auto folders
  and Auto plan state nothing `planChecks` would block: a feature the part does not have
  (`unknownFeature`), or one in a group facing another way than it is cut (`otherWay`), is left open,
  and a group facing a direction nothing can be planned from (`notAnalyzed`) is left out. Without it,
  `fromPlan` works as before. `planDetails` exposes the context it checks with as
  `constraints.checkContext`.
- 8c884f6: Preserve optional feature causes, missing passes and tool rejection codes on plan issues (`PlanIssue.features`, `PlanIssueFeature`, `unattributedRegionCount`) so applications can explain why regions were not machined. `planDetails` takes `resultsCurrent`: false while the results' run is still being read, so the results read as with no plan while the constraints keep the plan in hand. A setup check's `show` carries `tags`, every feature the check counts, for a page to light together.
- 8c884f6: Region plans. A draft group can hold features of its own, `custom` (`CustomFeature`: region indices
  of the part, with the `preparationId` of the analysis that numbered them and, for a feature a plan
  cut, its `featureType`), beside its assigned tags; `parseDraftSetups` keeps them and refuses
  malformed ones, or ones with no `preparationId`, as `notCustomFeatures`. The draft actions
  `assignRegions`, `editFeature`, `unassignCustom`, `openRegions`, `adopt` and `ignoreRegions` make
  and change them. They refuse a group gone (`groupGone`), a feature it doesn't hold (`notAnAction`),
  and `editFeature`'s `into` a group of another frame (`otherWay`). Two new refusals:
  `notByRegion`, making a feature of regions on a part with no `preparationId`, and `staleFeature`,
  editing one made on another analysis, which can only be let go. On a part with a `preparationId`,
  `fromPlan` takes the plan's `trimmed` features and brings them in as a group's own, and
  `trimmedAsOwn` does the same for pins of them a draft already holds. `PlanRules` takes an optional
  `preparationId`, and an optional `directionOf`, by which `adopt` refuses a feature read from another
  way than its group (`otherWay`).

  `planSpecOf(draft, preparationId, features)` states a draft as an Engine plan spec. With the `spec`
  it returns `sources`, the group and feature each `setups[i].features[j]` came from, `unstated`,
  the assigned tags the part's report does not have, and `tooManyRegions`, a spec holding more region
  indices than the Engine takes in one. `customByFrame`, `staleCustomOf`,
  `customFeaturesOf` and `customKey` read a draft's own features.

  `refusalClauses` reads a refused plan spec (`refused_plan_spec:`). A clause carries the 0-based
  `setup` and `feature` it names, which `sources` map back to the draft.

## 1.1.0

### Minor Changes

- ab17c8f: Breaking: a group or feature dropped into a group now goes inside it, beside what it holds, instead
  of being wrapped in a new group. A group may hold features and groups both, so the
  `featuresAndGroups` invalid kind is removed. `newId` and `nameGroup` are removed from
  `MoveGroupOptions`, `MoveFeatureOptions` and `AssignIntoOptions`, and `newId` from the `moveGroup`,
  `moveFeature` and `assignInto` actions and from `assignEdit` into a group.
- faa7db3: `resultsView` and `planDetails`' `results` add `tree` (`ResultsGroupView`): the plan nested as the
  saved groups are, each group with the setup it is machined in (`idx`, null where Toolpath left it
  out) and the rows that setup machines in it, then each setup no group faces. With no saved
  constraints, `tree` is the setups.

## 1.0.0

### Major Changes

- 2f42534: Coverage reads the faces a stock body leaves at their final surface as at shape in stock.

  - `CoverageKind` gains `atShape`, after `assigned` and before `done` in `COVERAGE_KINDS`. A
    `Coverage['faces']` literal needs an `atShape` list.
  - `classifyFaces` takes `materialFree` in the results view (`@toolpath/quoting/inputs`'
    `materialFreeRegions(envelope)`): those faces are at shape, above done, so never Not machined.
    The constraints view takes none.
  - `planDetails` takes `materialFree` and passes it to the results' coverage; `results.counts`
    gains `atShape`, the faces at shape.
  - `ShownFace` gains the kind `atShape`, which `shownFaces` and `details.faces` give those faces. An
    exhaustive switch over a face's kind needs the case.

## 0.6.0

### Minor Changes

- 71a75cb: `trimmedOrigin(feature, typeOf)` names the report feature a trimmed feature borrows its datasheet,
  bore, rules and type from: the one it was cut from, where the trimming kept its type, else null.
  `trimmedByTag`, `TrimmedByTag` and `featureRow`, the lookups `planView` reads rows with, are
  exported too, so an app names a tag the same way off the tree. A trimmed row whose origin the part
  has no type for now reads by its own type, `Face (trimmed)`, rather than by the part's label for an
  unknown tag.

  `planDetails` gives each view's features as `features`: `constraints.features`, with a trimmed
  feature only where it is assigned, and `results.features`, with every one the plan trimmed.

## 0.5.1

### Patch Changes

- 2b77996: Build with tsdown instead of tsup, which is no longer maintained. Entry points, exports and types are unchanged. Published JavaScript now keeps source comments, and internal chunk file names differ.

## 0.5.0

### Minor Changes

- 8aad03d: Adds `planDetails(inputs)`: everything an app shows of a plan, in one call. It gives the constraints
  (`details.constraints`), Toolpath's plan (`details.results`), the lookups (`details.find`) and how
  each face shows (`details.faces(shown)`) from one set of inputs: `draft`, `saved` (with whether it
  `changed` since the plan), `plan`, `part`, `analysis` (with its `kernelVersion` and `directions`) and
  `planIsOfSaved`. Each part is worked out only when it is read, and only once. Beside the views, it
  gives the tag sets they are read from: `constraints.assigned`, every feature assigned, and
  `results.machined`, every feature the plan's actions cut (both by lower-case tag). A feature the
  plan trimmed owns its faces (`planFeaturesOf`): in the results, so the faces the plan machines read
  as machined, and in the constraints where it is assigned.

  Breaking: the functions `planDetails` is built from move off the main entry to
  `@toolpath/plan/parts`: `allClear`, `allGroups` (was `allFolders`), `assignedIn` (was `pinnedIn`),
  `assignmentOf` (was `pinOf`), `assignTargetOf` (was `pinTargetOf`), `changedSinceResults`,
  `classifyFaces`, `confirmChecks`, `currentFor`, `draftView`, `findPlaced`, `framesOf`, `groupFaces`,
  `groupPath` (was `folderPath`), `listsTag`, `machines`, `planChecks`, `planCounts`, `planTags`,
  `resultsView`, `setupOf`, `sharedFaces` (was `planHatch`), `shownFaces` (was `planPaint`), `tagSet`,
  and the types `CheckContext`, `CheckedDraft`, `ConfirmContext`, `ConstraintsCoverage`,
  `ResultsCoverage` and `ResultsView`.

- 9dba80a: Breaking: the pointer, the rows and the pixels of a drag are the app's, and the click edit is named
  for what it does.

  - `flattenFolders` and `gapAt` are removed. The app lists the groups it shows as `FlatGroup`s and
    finds the gap the pointer is in itself.
  - `projectFolder(items, activeId, gap, offsetX, indent, maxDepth)` is
    `projectGroup(items, { activeId, gap, wantedDepth, maxDepth })` (`ProjectGroupOptions`). It takes
    the depth the group is dragged to, not a distance in pixels: to migrate, pass the group's own
    depth plus `Math.round(offsetX / indent)`.
  - `folderClick` is `toggleAssignment`: it assigns a feature to a group, or takes it out if it is
    assigned there.

- 8aad03d: Breaking: the plan is named as the Engine names it, and the package gives kinds and facts where it
  gave screen text. The app words them.

  Renamed, as the Engine's `setupPlan.setups[].orientations[]` and `doneRegions` say:

  - Ignore → done: `ignoreEdit`/`unignoreEdit` → `markDoneEdit`/`unmarkDoneEdit`,
    `withIgnored`/`withoutIgnored` → `withDone`/`withoutDone`, `IgnoredAs` → `DoneAs`, `ignoredAs` →
    `doneAs`, `ignoredAsSaved` → `doneAsSaved`, `takeBackIgnore` → `takeBackDone`. The actions
    `ignore`, `unignore`, `chooseIgnoreReading` are `markDone`, `unmarkDone`, `chooseDoneReading`; the
    coverage kind `ignored` is `done`; the fact `unignored` is `unmarked`.
  - Pin → assign: `pinEdit` → `assignEdit`, `pinInto`/`pinFrom` → `assignInto`/`assignFrom`, `withPin`
    → `withAssignment`, `unpinFeature` → `unassignFeature`, `pinsWhere` → `assignmentsWhere`,
    `pinHomes` → `assignedGroupByTag`, `unignorePinned` → `unmarkAssigned`, and the types `PinEdit`,
    `PinChange`, `PinContext`, `Pinned`, `PinnedFeature` → `AssignEdit`, `AssignChange`,
    `AssignContext`, `Assigned`, `AssignedFeature`. The actions `pinInto`, `pinFrom`, `unpin`,
    `choosePinReading` are `assignInto`, `assignFrom`, `unassign`, `chooseAssignReading` (its target
    `'pin'` is `'assign'`); the coverage kind `pinned` is `assigned`; the fact `unpinned` is
    `unassigned`.
  - Folder → group: `DraftFolder` → `DraftGroup` (its children under `groups`), `addFolder`,
    `renameFolder`, `removeFolder`, `removeFolders`, `moveFolder`, `withFolders`, `foldersFromPlan`,
    `nextFolderName`, `liftLoneFolder`, `placedFolders` → the same with `Group`; `FlatFolder`,
    `PlacedFolder` → `FlatGroup`, `PlacedGroup`.
    The actions `addFolder`, `renameFolder`, `moveFolder` are `addGroup`, `renameGroup`, `moveGroup`;
    an action target is `{ group }`. A new group is named by the rule `nameGroup` (`NameGroup`), and
    is "Group N" without it; `nextGroupName(names, word)` numbers names in another word. A draft
    stored with `folders` reads the same (`withGroups`, `parseDraftSetups`).
  - `addGroup`, `moveGroup`, `moveFeature`, `assignInto` and `assignFrom` take `(setups, options)`:
    one object of named fields, the same as their actions' (`AddGroupOptions`, `MoveGroupOptions`,
    `MoveFeatureOptions`, `AssignIntoOptions`, `AssignFromOptions`). To migrate, name each argument:
    `moveGroup(setups, id, to)` is `moveGroup(setups, { id, to })`.
  - Tool orientation → orientation: `setToolOrientation` (function and action) → `setOrientation`.
  - A feature type's header in the tree is a section: `FeatureGroupView` → `FeatureSectionView` (its
    bores under `sections`), `featureGroups` → `featureSections`.

  The session, named for what it does:

  - `planSession` → `nextSession`, `isHeld` → `hasEdits`, `HISTORY` → `UNDO_LIMIT`, and
    `startSession(saved, { held })` → `startSession(saved, { draft })`. The events `act`, `edit`,
    `applied`, `read` are `action`, `editFields`, `saved`, `reloaded`. `PlanSession.run` is
    `coalescing`; the rule `same` is `isSame`, and the rule `undoLimit` sets how far Undo reaches.
  - What the app can read itself leaves the action's result: `DraftResult.folderId` and
    `PlanSession.folderId` (the group to open: the id the app chose, or `details.find`), and the
    facts `letGo` and `home` (where the feature is assigned: `details.find.assignmentOf`). `facts`
    keeps `replaced`, `unmarked`, `unassigned` and `added`.

  Kinds in place of text and colours:

  - An edit that can't be made answers `{ refused: Refusal }`, and `PlanSession.refused` is a
    `Refusal`: a union keyed by `kind` (`groupGone`, `tooDeep`, `tooManySetups`, `idTaken`,
    `notAnAction`, `noTool`, `needsSaved`, `notEmpty`, `notWholeMove`, `directionTaken`,
    `directionIsSetup`, `noGroupFacing`, `otherWay`, `intoItself`, `hasOrientations`,
    `orientationOutsideSetup`, `orientationNeedsAxes`, `holdOnlySetup`) with its facts. A group it
    names is a `GroupRef`.
  - `PlanCheck` and `ConfirmCheck` are unions keyed by `kind` with their facts, and carry `severity`
    where they carried `tone`.
  - `NotMachinedWhy` carries each reason as a kind; `REASON_SHORT`, `reasonLine`, `whyText` and
    `NotMachinedReason` are removed.
  - `stateOf(tag, plan, regionsOf)` answers a `FeatureState`: a coverage kind, or `partOf` a larger
    assigned feature (`whole`), and the `groups` that hold it. It no longer takes the open group.
  - A face is a kind, which the app colours. `planPaint` and `planHatch` are `shownFaces` and
    `sharedFaces` (on `@toolpath/plan/parts`) and take no `colorOf`: each face is a `ShownFace`
    (`direction`, with its `direction` and `directionIndex`; `otherDirection`; `done`;
    `notMachined`), and each other direction that takes a face a `SharedFace`. `FacePaint`,
    `FaceHatch`, `DONE_COLOR`, `UNMACHINED_FACE_COLOR` and `OTHER_FOLDER_COLOR` are removed. To look
    as before: `done` 0x64748b at 0.6, `notMachined` 0xdc2626 at 0.6, `otherDirection` 0x525252 at
    0.75, and `direction` in that direction's colour, at 0.85 with no group open and 0.8 with one.
  - `refusalClauses` answers each statement Toolpath refused as a `RefusalClause`: `staleRegions` and
    `unknownRegions` (faces marked done on another analysis), or a `clause` with Toolpath's `text`.
    `describeClause` answers a `DescribedClause`: the `clause` with its setup and features named, or
    `notOffered`, whose `text` names the stated feature Toolpath did not offer. Neither writes a
    sentence of its own.
  - `parseDraftSetups` answers `{ invalid: DraftInvalid }` where it answered a sentence: a union keyed
    by `kind` (`noSetups`, `tooManySetups`, `setupDirection`, `setupProcess`, `groupId`, `tooDeep`,
    `groupDirection`, `notFeatureTags`, `featuresAndGroups`, `assignedTwice`, `directionTwice`), with
    `max` for the two limits. Test with `'invalid' in result`.
  - `toggleAssignment` (was `folderClick`; see `plan-drag-and-click.md`) answers
    `{ intent, unmarked }` and writes no note. `COVERAGE_LABELS`, `readingDetail`, `unpinnedNote`,
    `unignoredNote`, `regionLabel` and `FolderFeature` are removed.

  Removed, for the app to keep: the click-reading helpers `readingsFor`, `featuresAt`,
  `ignoreSelection`, `ignoreClick`, `faceRegions`, and the types `IgnoreMode`, `ReadingAt`,
  `ReadingContext`, `ReadingScope` and `SplitRegion`.

- 8aad03d: Move the stock, the tool crib and units out of `@toolpath/plan` into two new `@toolpath/quoting`
  entries. `@toolpath/plan` now has no dependencies.

  **Breaking for `@toolpath/plan`.** It no longer exports the stock (`StockOption`, `parseStock`,
  `sameStock`, `stockRequest`, `stockPlacement`, `fixedBoxCheck` and the rest of `stock`), the tool
  crib (`ToolCrib`, `startingLibrary`, `addLibrary` and the rest of `tool-crib`) or units (`Units`,
  `formatLength`, `toInput`, `fromInput` and the rest of `units`). To migrate, import the same names
  from the new entries; nothing else changes:

  - stock and tool crib: `@toolpath/quoting/inputs`
  - units: `@toolpath/quoting/units`

  `@toolpath/quoting` now depends on `@toolpath/tool-support`, for the inch.

- 2241cea: Breaking: `PART_ROW` and `IGNORE` are removed. They were the Plan page's own tree ids, so the app
  keeps them. With no group open, `openId` is `null` in `details.faces(shown)`, `shownFaces` and
  `sharedFaces`. A `DropAt` at the top of the tree is `{ zone: 'first' }` or `{ zone: 'last' }`, with
  no `id`.

## 0.4.0

### Minor Changes

- 5734e4c: Leave out features nothing machines, the same way in every app.
  - `@toolpath/dfm`: `featureSheet` marks `invalidGeometry` where the Engine measured a feature and found it is not one of its kind (a T-slot with `facts.isInvalidGeometry`, or an all-zero cutter band from an older kernel), and `unplannable` where Toolpath plans no pass for it whatever the tools (invalid geometry, a failed clearance measurement, or a clearance that admits no tool; never a chamfer). `invalidFeatureTags(sheets)` and `unplannableFeatureTags(sheets)` list them by tag. A dovetail's deprecated `isInvalidGeometry`, a failed measurement, is never read as invalid geometry. `isNoReading` now reads `facts.isInvalidGeometry` and leaves the slot's blend radius out of the zero check, so it finds the invalid T-slots the Engine sends; a T-slot whose measurement failed is not among them. Feature details say "None fits" for an invalid groove and keep "Not measured" for a failed measurement.
  - `@toolpath/viewer`: `withoutFeatures(model, tags)`, a `withoutFeatures` option on `normalizePartReport` and a `withoutFeatures` prop on `EnginePart` leave features out of the model and its region index, so picks and the direction wash go to the faces' other owners while every face stays drawn. `EnginePart` reads the list by its tags and keeps the loaded mesh.
  - `@toolpath/plan`: an optional `PlanRules.unplannable` refuses a pin that adds a feature Toolpath plans no pass for ("No tool can cut that feature, so a pin machines nothing.") and `actionsFor` stops offering one. A feature pinned already can still be let go or moved. Without it, nothing changes.

## 0.3.0

### Minor Changes

- 979d260: Read the trimmed features Toolpath serves with a plan: what is left of a part's feature once ignored
  faces (from Engine API 1.30.0) or a pinned feature sharing its faces (from the Engine release that
  plans with tp-kernel 0.29) keep some of its faces away. A plan's tags can name them, a draft can pin
  them, and the part's report does not list them.
  - `EnginePlan` has an optional `trimmedFeatures`, a list of `TrimmedFeature`; null or absent from
    an older Engine, read as none (`trimmedFeaturesOf`).
  - `planFeaturesOf(reportFeatures, plan, pinned?)` joins plan tags to features: the report's, then
    the trimmed ones shaped like them, each with `trimmed: true` and `fromFeatureTag`, less any whose
    tag the report lists (`unlistedTrimmedFeatures`). Pass it to `classifyFaces` and `groupFaces` so
    a trimmed feature's faces read as its own; in the constraints view pass the pins, so only pinned
    trimmed features show.
  - `planView` and `resultsView` mark a trimmed row `trimmed` and label it `Pocket (trimmed)`, from
    the feature it was trimmed from or its own type (`trimmedFeatureLabel`). It takes its origin's
    bore where its type is the origin's. A tag the report lists reads as the report's row.
  - `draftView` takes the latest plan as an optional third argument, and labels a pinned trimmed tag
    the same way.

  Every addition is optional: a plan or an app that has no trimmed features reads as before.

## 0.2.1

### Patch Changes

- e35f7bb: `groupFaces` ranks `circular_wall`, which Engine API 1.34.0 reports for a stud, a round boss or a
  turned part's outline, with the bosses, as the viewer does. Among features that include equally
  many faces still ungathered, a circular wall goes before a chamfer, fillet or wall, as a stud did
  when it read as a `boss`. Unranked, it went after chamfers and fillets.

## 0.2.0

### Minor Changes

- 52136d5: Clicks on the part follow the mouse button. A left click in an open folder pins a feature, and a
  left click on a feature in the folder leaves it there; a right click takes it out. `ignoreClick`
  takes `remove` for a right click and answers null where a click has nothing to do; it no longer
  takes `region`. `chooseReading` and the `choosePinReading` action take a new `'add'` target and no
  longer take the readings a click read. `machines` says whether a Results setup machines a feature.

## 0.1.0

### Minor Changes

- 360ecca: Add `@toolpath/plan`: plan mode for any app that plans parts with Toolpath. It holds the plan a
  person states and the plan Toolpath makes from it, as logic, data types and functions only, with no
  React and no DOM; its one dependency is `@toolpath/tool-support`, for the inch. An app keeps its own fields beside the constraints:
  `applyDraftAction` hands them back unchanged.
  - The draft: `Constraints`, `DraftSetup`, `DraftFolder` and the edits over them, such as `addFolder`,
    `moveFolder`, `pinInto`, `unpinFeature`, `setSetupProcess` and `withIgnored`. An edit that
    cannot be made (`setSetupProcess`, `setToolOrientation`, `moveFolder`, `moveFeature`,
    `pinInto`, `pinFrom`) returns `{ refused }` with the reason. Nothing throws.
  - What Toolpath is told and what it planned: `statementOf` (a draft as the job's `setupPlan`),
    `EnginePlan`, `planFromResults` and `foldersFromPlan`.
  - One menu of edits: `DraftAction` lists every edit a person can make, each making the plan
    Toolpath's own app makes for the same click — the picks among a click's readings and starting
    from Toolpath's plan included. `applyDraftAction` carries out any of them (`{ draft, facts }`, with
    the folder to open where the app opens one, or `{ refused }`), and `actionsFor` says which a
    folder, a feature, faces or the part can take.
  - The Plan page's helpers: pins and ignore (`pinEdit`, `folderClick`, `ignoreEdit`, `ignoreClick`,
    `readingsFor`), the tree and the drag (`draftView`, `planView`, `resultsView`, `gapAt`), paint
    (`planPaint`, `planHatch`) and the checks before Apply (`planChecks`, `confirmChecks`).
  - Undo, Redo and Discard: `planSession` moves a `PlanSession` on by one event (`act`, `edit`,
    `undo`, `redo`, `discard`, `applied`, `read`), so a React page holds its edits with one
    `useReducer`. `startSession`, `isHeld`, `canUndo`, `canRedo` and `HISTORY` go with it. Setups,
    folders, pins and ignored faces change only through actions; `edit` changes the app's own fields.
  - Faces: `classifyFaces` reads each face as ignored, pinned, open, machined or not machined.
  - The other inputs to a plan: `StockOption` with `parseStock` and `stockRequest`, `ToolCrib`, and
    `Units` with its formatting.
