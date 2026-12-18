# @toolpath/quoting

## 3.1.0

### Minor Changes

- 6ca3e4f: Add `OUT_OF_CREDIT` and `RATE_LIMITED`, the words for a part Toolpath refused for an organization out of usage credits (402) or for too many requests (429), `refusalWordsFor` to choose them by status, and `failureCauseOf` to name the cause of a failed part's recorded error. Both can be tried again, as before.

## 3.0.0

### Major Changes

- 7e990c3: A part's plan inputs follow `@toolpath/plan`'s plan of setups, each setup on its own machine, with
  its own crib and workholding, and each of its features cut from a direction: a 3+2 setup's from any
  its machine tilts to.

  - `DraftRow.setups` are `@toolpath/plan`'s new `DraftSetup`s, and `mayAddSetups` replaces
    `additionalDirections`. Breaking: a caller building a `DraftRow` passes the new setups and
    `mayAddSetups`.
  - `FingerprintPart` requires the part's `machineProfileId` and `toolCrib` (each nullable): a draft of
    no setups is planned with them. Breaking: a caller passes both.
  - `PlanInputs` reads each setup's machine, crib, workholding and number of directions stated
    (`setups`, `SetupInputs.frames`), a 3+2 setup's `process` (its machine is sent its tilt), and
    whether Toolpath may add setups (`additionalDirections`). Its `statement` is `statementOf`'s, a
    3+2 setup once for each direction it states features from, and `custom` (`CustomInputs`) each
    setup's own features by direction. The machine's tilt itself is profile content and not read. A
    draft of one group of 3 axis setups (one machine, crib and workholding) held in a vise, and one of
    no setups (the part's own machine and crib), read as a part's inputs read before, so
    `fingerprintText` gives the same text for them and no plan made before reads as out of date.
  - `firstSetupDirection` replaces `firstFrameDirection`: a fixed box is measured along the direction
    the first setup is held in. `stockSent` and `applyRefusal` read it. Breaking: rename a caller.
    `NO_FIRST_FOLDER` and `TILTED_FIRST_FOLDER` are renamed `NO_FIRST_SETUP` and `TILTED_FIRST_SETUP`
    (breaking: rename a caller), and they and `BOX_ENVELOPE` say "setup" where they said "folder".
  - `DEFAULT_WORKHOLDING` is how a setup is held where every part was before it could say.
  - `isEditLocked` locks a part's plan and inputs only while its model is being read (`inspecting`,
    `analyzing`) with nothing planned: once the model is read they can be edited while Toolpath
    plans the part, its first plan included. Before, they stayed locked until the setups of the run
    under way were planned.
  - `REGION_PLAN_REFUSALS` adds `setupMachineGone` and `setupLibraryGone` (a setup naming a machine or
    tool library that no longer exists), `setupBeyondTilt` (a feature stated from a direction its
    setup's machine does not tilt to) and `setupMachineNoTilt` (a 3+2 setup on a machine that no
    longer runs 3+2), and `directionTwice` (`DIRECTION_TWICE`, also exported alone: setups held one
    way in one group, or in two groups whose settings resolve alike). `isPermanentPlanFailure` reads
    `setupMachineGone` and `setupLibraryGone` as permanent, and the last three not: each is refused
    before anything is sent, and a change to the workspace's machines or libraries can lift it, so Try
    again sends again though the part's inputs are unchanged.
  - `SETUP_REFUSALS`: Toolpath's refusals of the setups as stated, by code (`too_many_setup_groups`,
    `too_many_tool_libraries`, Engine API 1.53), in words. `isPermanentPlanFailure` reads them as
    permanent.
  - `UNREADABLE_PLAN`: why a part whose saved plan can't be read is not sent. `isPermanentPlanFailure`
    reads it as permanent: only setting the plan up again gets past it.

  Upgrade: a draft stored before with a non-empty list of directions Toolpath could add setups in
  reads as changed, so its plan reads as out of date, and lets Toolpath add setups in any direction. A
  draft with an indexed (3+1 or 3+2) setup reads as changed too, so its plan reads as out of date: it
  is now one 3+2 setup sent its machine's tilt (90° on every machine the migration keeps), where it
  was sent as one 3 axis setup per direction. Each orientation its setup's machine does not tilt to
  — on a part with no machine, on a machine not running 3+2, past the machine's tilt, or opposite the
  setup — is read as a 3 axis setup of its own, as it was sent, so
  such a part keeps planning; its machine's tilt is read for the upgrade until the draft is saved
  again. A part whose draft reads as changed (either kind above) with a run in flight at the deploy is
  planned again when that run lands or fails: the settle re-check finds its inputs changed
  and asks for their run. A part's crib copied onto old setups is cut to its first sixteen libraries,
  each once, as it was sent. A save refuses only features it puts beyond their machine's tilt; a send refuses any.

  Plan Part edits held unapplied in a browser from the previous release are let go on the first read
  after the deploy, and the plan as saved stands: the shape edits are kept in changed
  (`plan-edits-storage.ts`). A run whose playback manifest was stored before this release lists no
  fixtures, so it shows no vise until the part is calculated again.

  Deploy: a rolling update, the quoting server and UI together, after the Engine API 1.53 workers and
  API are fully out (an older API pod replans a tilted plan without its tilt). Run the quoting
  migrations first; they only add, and pods of the previous release run unchanged on them.

  While pods of both releases run:

  - New pods write only a draft's `plan`, which old pods can't read. Triggers on `parts` and
    `part_plan_drafts` (`PlanHierarchyRollout`) keep an old pod from acting on such a part: its move of
    the part's run changes no row, which it reads as another request having moved the part first, so
    it records nothing and sends nothing. A new pod lands the run when it next looks at the part.
    `parts.pipelineMoves` counts the moves this release makes, which is how the triggers tell them.
  - A page served by an old pod can show such a part as changed, and its Try again answers that the
    part is busy, until a new pod serves it. A count or thread edit made on an old pod is kept, and
    planned once a new pod is asked.
  - A revision an old pod copies keeps the plans this release saved. It does not carry the assembly's
    workholding; its machine and tool crib are its first part's, as for an assembly an old pod makes.
  - A Plan Part page opened on one release and applied on the other is refused, and works once
    reloaded, but for two: a plan of no setups means the same to both, and one of 3+2 setups with no
    features pinned, applied to an old pod, is kept without each setup's machine, tool crib and
    workholding.
  - A plan applied on an old page to an old pod, after a new pod saved one, replaces it: it is the
    whole plan as that page showed it. The newest save stands on both releases.
  - An old pod does not read `machine_profiles.maxTiltDeg`: a machine one inserts runs 3 axis and 3+2
    with no tilt stated, read as 90° (`machineTilt`).

  Rollback: a rolling update too, with nothing to run first; leave the migrations in place. Pods from
  before this release show each part's plan as it was last saved in the old columns. A part with a
  plan only this release can read keeps its times and is not planned by them until its plan is
  applied again there; a run in flight for one is landed by them an hour after it started. After
  rolling forward again the newest save of each draft stands (a saved `plan` is stamped with the
  draft's `version`, which every save moves).

  A local database that applied an earlier version of this branch's `PlanHierarchy` migration must
  revert it with that earlier code (`migrate:revert`) and migrate again with this release (`migrate`).

  - A setup's vise grip (`SetupInputs.viseGrip`) is read only where it states one: a draft of one
    group held in a vise and stating a grip is read setup by setup, and every draft stating none
    gives the text it gave before.
  - `machineTilt`, `tiltByProfile`, `DEFAULT_TILT_DEG` (90) and `MAX_TILT_DEG` (180) in `/inputs`: how
    far a machine profile tilts, 90° for one that runs 3+2 and states none, none without 3+2.

  The quoting app's 3+2 setups also offer the features of the directions their machines tilt to
  (Engine API 1.53 `tiltDirections`, experimental). When the person adds a 3+2 setup, turns one 3+2
  or gives one a machine that tilts more, and the part's report was read for a smaller tilt or none,
  the app asks Toolpath to analyze the part at the largest tilt of the page's 3+2 setups' machines,
  saved or not (`POST /api/parts/:id/tilt`, one metered analysis); the first thing staged, or a
  switch of Selection Mode, in an open 3+2 setup asks too where that tilt is still not in. Never on
  opening a page or a setup or moving a stage, never for a smaller tilt
  than the report was read at, and never to clear a tilt. A tilt ask waits on another analysis of the
  part already pending rather than replacing it. A feature picked from a tilt direction is stored by
  its faces (`{ custom: { regions, preparationId, featureType }, direction }`), never its tag, which
  changes with the tilt. Everything but a 3+2 setup's Adopt reads the part as read for
  no tilt: coverage, the lists and counts, the holes, clicks, the DFM check (no datasheet is asked
  for a tilt feature). A machine list that fails to load is the page's failed read, with Retry.

  The quoting app's setup held in a vise takes its Min and Max grip in millimetres, showing 3 and 10
  where it states none; a grip is sent with its setup (Engine API 1.53 `viseGrip`, experimental).
  "Auto setups" gives a setup the grip its stated setup stated, never the one Toolpath served.

  Deploy: Engine API 1.53.0 (workers and API) must be fully deployed first, and the Engine API must
  not be rolled back below 1.53 while quoting is on this release: the SDK it is built with requires a
  part's `tiltDirections`, which an older Engine does not serve, so every report read would fail.
  Stored copies (reports, features, baselines) are read as plain JSON, never through the SDK, so
  copies stored before 1.53 are read as before, as read for no tilt.

  The quoting app's 3+2 setup card and frame card show Selection Mode (Adopt, Create/Edit) and its
  box as soon as they open, as a 3 axis setup's card does: the Adopt box lists only what is staged,
  and a feature adopted already is taken out by the ✕ on its row in the tree, under its frame. A 3+2
  setup's "Analyzing…" and Retry analysis stay in its Adopt box. In a 3+2 setup a click on the part adopts a feature read from any
  direction its machine tilts to, from that direction (a new direction makes a new frame); in a frame,
  from the frame's direction, and its Create/Edit makes or edits a feature of the setup's own cut from
  the frame's direction. The 3+2 setup card's Features section, its Add features and its checklist
  are gone. Opening a setup or a frame asks for no analysis. With a 3+2 setup or one of its frames
  open, the tree's Add frame picks a tool direction on the part, as Add setup picks a Z axis: the frame
  is added empty at it and opens, its row reading "No features", its card a Pick on part that turns it
  while it stays empty; a direction the setup has a frame at already offers that frame, and one past
  the machine's tilt is refused. A frame goes with its last feature, and Delete takes an empty one.
  Empty frames are drawn among the reach's markers, never in Review Plan, whose frames keep their
  Plan Part names. The app saves each 3+2 setup's frames with its plan (`PUT /api/parts/:id/plan`,
  checked by `parseDraftPlan`, 400 `invalid_plan`), refuses a save that puts an empty frame beyond its
  machine's tilt as it refuses a feature (`beyond_tilt`), and never refuses a send for one. A setup dropped on a 3+2 setup's row in the plan tree becomes its frames
  (`joinSetup`), the row saying what it adds ("Add as Frame 2", "Add to Frame 1") while it is held
  there, or why not; dropped between rows it moves as before. The viewer's Arrows button, shown wherever the Plan page draws setup arrows or a 3+2 setup's
  reach, hides and shows them together: each setup's direction arrow and the 3+2 sphere section, frame
  lines and markers. Directions' own arrows and a direction being picked stay. A 3+2 setup open with
  frames draws only their lines and markers, no arrow, not even a selected feature's; one open with
  no frames keeps its arrow beside its sphere section; closed, it draws its one arrow as before.
  Every setup and frame row has a colour of its own, unique across the part while the 18 colours
  last (`rowColorsOf`): a 3+2 setup shares its frame's facing the way it is held; each other row
  takes its direction's own colour where no row has it — so a part of 3 axis setups facing
  different ways looks as before — else the first free, and past 18 wraps, keeping one 3+2 setup's
  frames apart where it can. Its row and dot in the trees and the Holes box, its card, its frame line
  and marker, its features and faces, the Pin-to and overlap dots, the exploded view and the Add
  frame box all use it; a feature stated in no setup keeps its direction's colour, moved off any a
  row has. A frame has a colour picker, the setup's own, on its row. Rows no longer turn grey while
  their direction is analyzed, and Confirm saves no colour (D-56): a new row keeps the colour its box
  showed. A colour picked is the row's (`parts.rowColors`: a setup's id, or a frame's — the 3+2
  setup's id for it and its frame facing its way), saved at once by `PUT
/api/parts/:id/row-color` (`{ row, color | null, from? }`; 400 `invalid_color` for a row that is
  not 1–256 characters without control characters, or a bad colour), the saves of a page sent one
  after another, a refused one taking back its own change alone. A part keeps its last 64 picks: one
  set again moves to the end, and the oldest go. They are copied with the part to a new revision,
  outside fingerprints, Apply and Undo. An empty frame turned keeps its pick, moved in one write
  (`from`), on Pick on part and on the Undo, Redo or Discard that turns it again; turned to face its
  setup's way, its pick becomes the setup's where the setup has none, else it goes. In Review Plan
  the stated setups and frames take their Plan Part colours first, and the ways Toolpath tilted them
  to and the setups it added take what is left. A direction's colour picked before is read as a
  fallback, the first row facing it with no colour of its own taking it, and still copied with the
  part; `PUT /api/parts/:id/direction-color` stays for one release as a no-op for open tabs of the
  previous one. A setup card's "Workholding orientation" reads
  "Machine Z axis". A setup added first on an assembly default machine that runs 3+2 alone, where the
  defaults say a vacuum table (which tilts none), is held in a vise, 3+2, on that machine; and a
  vacuum table can't make a setup 3 axis on such a machine. "Toolpath may add setups" moves from the
  part's card to the foot of Plan Part's tree, left of Add setup and Add frame, shown as before only
  while the plan has setups. A part with no draft saved (and one whose draft can't be read) now reads
  `mayAddSetups` false, so the setups a person adds to it start with Toolpath adding none; a draft
  saved before keeps what it stored, and an old draft upgraded reads as before. A plan of no setups
  is sent and fingerprinted as before, Toolpath adding any whatever it says, so no plan reads as out
  of date.

  A part's inputs read a 3+2 setup's frames only through what is stated (`directionsOf`): an empty
  frame is no input, so adding, removing or turning one never makes a plan out of date, and a draft
  stored before frames were reads as it did.

  The quoting app's Review Plan shows the datasheet and reach of a feature its plan states or trims
  and of a tilt feature, where Toolpath measured one (Engine API 1.54 measured features,
  experimental): `GET /api/parts/:id/features/:tag/datasheet` looks a tag up among the report's
  features, its tilt features, then what Toolpath measured of it; a feature with none — of a plan
  made before this release, or one Toolpath refused — answers no datasheet, where it answered 404
  `no_feature`. The DFM check measures a trimmed or stated feature by its own measured sheet where it
  has one, else as before; a check that could not read them keeps the part's flags, stale, as one
  that could not read the report's datasheets does. What is measured is kept with the part's feature
  geometry (version 8, which also keeps the tilt features apart, so each part's kept geometry is read
  from Toolpath once again), and the details and the check read that one copy, after Toolpath drops
  the part too; a feature Toolpath has none for is not asked again until the part is planned or
  analyzed again, and the details read each feature again once the page shows a new plan.

  Deploy (row colours): the `PartRowColors` migration only adds `parts.rowColors` (`jsonb NOT NULL
DEFAULT '[]'`); run it before the new pods. Pods of the previous release ignore it and keep
  reading and writing `parts.directionColors`, which new pods read as a fallback and no longer write.
  During the rolling deploy and after it:

  - A tab of the previous release still open picks a direction's colour, and Confirms a new
    direction, through `PUT /api/parts/:id/direction-color`: taken (checked as before: the
    workspace's part, its revision open) and saved nowhere, answering the stored direction colours.
    Its picks are not kept. That route goes with the contract release.
  - A browser of this release served by a pod of the previous one has its pick refused (no
    `row-color` route there): the page's failed-save message says so, and the colour goes back.
  - A revision made by a pod of the previous release does not copy `rowColors`.
  - Rollback shows direction colours as before; picks made on this release are not shown.

  `parts.directionColors` is dropped later, with `part_plan_drafts.setups` and
  `additionalDirections`, by the contract migration.

### Patch Changes

- Updated dependencies [d204042]
- Updated dependencies [dd71004]
- Updated dependencies [dd71004]
- Updated dependencies [8d6c075]
  - @toolpath/plan@2.0.0

## 2.4.0

### Minor Changes

- 1df2a2a: A part's plan inputs carry the threads its draft states (`PlanInputs.threads`, `DraftRow.threads`), in one order (by analysis, then smallest region), in its fingerprint only where some are stated, so no other part's fingerprint moves and the same threads stored in another order are no re-plan. Adds the `staleThreads` region-plan refusal, for threads stated under an earlier analysis. The `tooManyRegions` refusal now names threads too.

### Patch Changes

- Updated dependencies [aa521ca]
- Updated dependencies [1df2a2a]
- Updated dependencies [4173247]
  - @toolpath/plan@1.7.0

## 2.3.0

### Minor Changes

- be85b65: `@toolpath/quoting/inputs` describes a process: a named bundle of the settings a part starts with
  (`ProcessSettings`: material, machine, tool crib, stock profile and DFM rule sets).
  `applyProcess(target, settings, keys)` copies the settings a process supplies onto a part's inputs
  (any object holding some or all of those settings) and returns them, leaving the target unchanged.
  A null id or an empty crib keeps the target's own value, the crib is normalized as every crib is,
  and the DFM rule sets are always copied. `keys` (default `PROCESS_KEYS`) leaves settings out. The
  result is typed `Target & Partial<ProcessSettings>`. `ProcessKey` and `PROCESS_KEYS` are exported.

  The libraries a crib picks from (`startingLibrary`, `offeredLibraries`, `cribOf`, `cribUntouched`)
  name the org's fallback library with `isFallback`. `isDefault` is deprecated but still accepted, and
  reads as before; where a library has both, `isFallback` wins.

## 2.2.0

### Minor Changes

- 973535c: Tool cribs (`@toolpath/quoting/inputs`) take explicit tool libraries — a shop's uploaded tools —
  beside implicit ones.

  - `ToolCribEntry.kind` is `'implicit' | 'explicit'` (`ToolLibraryKind`, `isToolLibraryKind`).
  - `normalizeCrib` puts every explicit library first, then every implicit one, each group in the
    order given, and cuts nothing: a crib saved longer than `MAX_CRIB_LIBRARIES` (16) stays as long.
  - `explicitLibraryIds` names a crib's explicit libraries. `addLibrary` takes the kind to add (still
    `'implicit'` by default), keeps the crib normalized and adds nothing to a full crib;
    `swapLibraries` no longer swaps libraries of different kinds.
  - How a crib with explicit libraries is planned and kept, for browser and server alike:
    `fillsDefaultFamilies` (a family no library supplies is filled in at the kernel's defaults only in
    a crib of implicit libraries alone), `plansDefaultLast` (the org's default implicit library is
    planned last behind explicit libraries, where the crib lacks it and has room within
    `MAX_CRIB_LIBRARIES`) and `keptEntries` (a changed crib drops an entry whose library was deleted
    since it was saved, and is refused for one never saved).
  - The plan fingerprint (`@toolpath/quoting/pipeline`) reads an explicit entry by its id alone, as
    `{ explicit: id }`. The id names one immutable version of an uploaded library, so a new version
    changes no part's fingerprint until its crib is changed to name it. A crib of implicit libraries
    alone fingerprints exactly as before.

## 2.1.0

### Minor Changes

- 8c884f6: `PlanInputs.additionalDirections` (optional) holds the directions a draft lets Toolpath add setups
  in, where it limits them, from `DraftRow.additionalDirections` (optional); `fingerprintText` hashes
  it only where it is set, so every other part fingerprints as before.
- 8c884f6: `planInputsOf` gives a draft's own features by frame as `custom` (`draftCustom`; null for none), a
  new optional field of `PlanInputs`, and `fingerprintText` hashes them. A draft with none
  fingerprints as before. `REGION_PLAN_REFUSALS` holds the sentences a plan stated by region is
  refused with before it is sent; `isPermanentPlanFailure` knows them, all but `notAnalyzedByRegion`.
  `runDecision` reads the last run's failure (`RunFacts.error`, optional) and reads the model again
  (`reanalyze`) for a plan that failed `stale_regions:` or was refused `notAnalyzedByRegion`.

### Patch Changes

- Updated dependencies [8c884f6]
- Updated dependencies [8c884f6]
- Updated dependencies [8c884f6]
- Updated dependencies [8c884f6]
  - @toolpath/plan@1.2.0

## 2.0.0

### Major Changes

- a04d352: A body of the part's own file is one mode of its stock, in place of a policy, never kept beside
  one. In `@toolpath/quoting/inputs` and `/pipeline`:

  - **Breaking:** `BodyStock` carries the shape the body is (`shapeIndex`, a number or null), kept
    with it by the app and never sent; `SentBodyStock` (`{ mode: 'body', bodyIndex }`) is the body as
    Toolpath takes it, and `SentStock` is it or a policy. `PlanStock` is still a policy or a
    `BodyStock`.
  - **Breaking:** `effectiveStock(stock)` takes the part's one stock (`PlanStock | null`) in place
    of `{ policy, bodyIndex }`, and answers the `SentStock` it is planned from: a body by its index
    alone, so a body fingerprints as it did.
  - **Breaking:** `FingerprintPart.machiningStock` is a `PlanStock`, and `stockBodyIndex` is gone
    from it; `stockOf` and `stockSent` read the stock alone and answer a `SentStock`, as
    `PlanInputs.stock` and `notQueued` take one. `ApplyFacts.stock` takes a `SentStock`: a body
    needs no first folder.
  - `echoesStock` and `stockEdited` take a `SentStock`, `sameStock` any `PlanStock`; every stock they
    took before reads as it did.
  - New: `bodyStockOf(stock)` and `stockBodyIndexOf(stock)` name the body a stock cuts the part
    from, or null for a policy or none.

## 1.0.1

### Patch Changes

- c792343: A plan that failed `unholdable_initial_stock` (Engine API 1.46.0: stock its fixture can hold in no
  direction the plan may start in) is permanent: `isPermanentPlanFailure` holds and no Try again is
  offered, since the same inputs fail again.

## 1.0.0

### Major Changes

- f0538c0: Assemblies: one uploaded file and the parts made of its distinct shapes, whose stage, approval,
  quantity and No quote are the assembly's. A new `assembly-state` module in `/model` and the root.

  - `partStateInAssembly` reads a part with its assembly's stage and approval. `assemblyStateOf`
    is the worst made part's state, naming the part; `combinedArtifact` combines the parts' plans or
    estimates; `assemblySignedOff` holds once every made part is signed off.
  - `moveForAssembly(stage, parts, to)` combines each made part's `moveFor`: the first refusal, naming
    its part, then `withoutTimes`, then `approve` only if every part would. With no part made, only
    back to Plan Part (`NO_PART_MADE`). `withdrawnApproval` takes the approval back, out of Quote to
    Estimate, and `landingWithdrawsApproval` says whether a part's new times take it back.
  - `PartCount` is a part's count per assembly: `shapeCount`, `stockBodiesTaken` (the shape's copies
    used as stock for parts of the assembly) and `countOverride`. `countPerAssembly` is the override,
    else `shapeDefaultCount` (the shape's count less those bodies, never below 0). A count of 0 is a
    part not made (`partMade`). `countOverridden`, `withCount`, `parseCountPerAssembly`,
    `countRefusal` (`LAST_PART_MADE`), `deleteRefusal` (`LAST_MADE_DELETED`),
    `countWithdrawsApproval`, `stockBodiesTakenOf`, `STOCK_LEAVES_NONE_MADE` and
    `piecesOf(quantity, part)` read, set and check it. `stockBodiesTakenOf` takes each part's
    `StockTaker` (its shape, stock body, `shapeCount` and `countOverride`): a shape's copies taken
    are the sum of the counts of the parts cut from its bodies, never more than its `shapeCount`.
    `MAX_ASSEMBLY_COUNT` (1,000,000) is the most a count, or an assembly's quantity, may be:
    `parseCountPerAssembly` refuses more.
  - A shape of a file is a body until the shop marks it a part. `PartCount` and `StockTaker` require
    `unmarked`: a part not marked counts 0 (`countPerAssembly`, so `partMade` and `piecesOf` too)
    and takes no stock body's copies, its override kept for its marking. `partMarked` says whether
    the shop has marked it. `countRefusal` takes each part's `unmarked` and refuses any count of a
    part not marked (`UNMARKED_COUNTED`): mark it first. `withCount` sets the count alone, without
    `unmarked`. `assemblyMade` says whether an assembly has a part made (marked, counted above 0),
    and `noPartMarked(name)` says why a quote can't be signed off, sent or ordered with one that has
    none. `NO_PART_MADE` and `LAST_MADE_DELETED` are worded for marking.
  - **Breaking:** `quoteStatus` counts assemblies. It takes `assemblyCount` and
    `estimatedAssemblyCount` in place of `partCount` and `estimatedPartCount`, and
    `quotedAssemblyCounts(assemblies)` gives both, leaving out No quote.
  - **Breaking:** `documentParts` offers assemblies. Its parts are `DocumentPart`s, which require
    `assemblyId`, `assemblyName` and `count`. A part counted 0 is neither priced nor named as
    waiting; an assembly is in the quote whole once every part of it made is signed off, or named as
    waiting by `documentName`. `partsByAssembly` groups parts by assembly, and `isSinglePart` says
    whether an assembly's parts made are one part ×1.
  - **Breaking:** `unsignedParts` is removed. Filter `quotedParts` by `isSignedOff`, or use
    `documentParts`' `waiting`.

- f0538c0: Parts made of an uploaded file, and the run rules for parts counted 0 and parts cut from a body of
  their file.

  - **Breaking:** `PartPipeline`, `PartStateKind` and `WaitingPipeline` gain `inspecting` (Toolpath
    reading the file for its solid bodies) and `inspection_failed` (it could not be read or made
    parts of). An exhaustive switch over any of them needs both cases. `initialPipeline` takes an
    optional inspection job, and `holdingOf` and `heldPipeline` read a `sending` part as the file or
    model it carries (`PartStateInput.holding`).
  - **Breaking:** `JobStep` gains `{ step: 'inspected' }`: a file's inspection job ended, so its
    parts can be made. `inspectedStep` says whether they are (one of each shape, up to
    `MAX_FILE_PARTS`), and a lost send fails by what it carried.
  - **Breaking:** `RunFacts.made` is required: whether the part is counted above 0 (`partMade`).
    The new optional `sizeNeeded` says a part counted 0 must still be measured, because a part made
    is cut from a body of its shape and priced from its size.
  - **Breaking:** `RunDecision` gains `reinspect` (make a file's parts again, asked by a person),
    `unmade` (a part counted 0: nothing is sent) and `measure` (a part counted 0 with `sizeNeeded`,
    asked by a person: read its model only, planning nothing). An exhaustive switch needs all three.
  - **Breaking:** `PlanInputs.stock` is a `PlanStock` (`@toolpath/quoting/inputs`): a stock policy or a body
    of the part's file. `FingerprintPart` takes an optional `stockBodyIndex`, and `planInputsOf`,
    `stockSent`, `notQueued` and the new `stockOf` read the stock through `effectiveStock`, so a body
    is sent and fingerprinted in place of the policy. A part with no stock body fingerprints as
    before.
  - **Breaking:** `canRetry` is false for a part failed for good (`isPermanentPlanFailure`, new in
    `/inputs`): its body or stock body lost to its file, a part outside its stock, or a stock body
    Toolpath refused or can't use. Sending the same inputs again would fail again; its words say what to change.

### Minor Changes

- Plan a part from another body of its own file (Engine API 1.35, experimental there), in
  `@toolpath/quoting/inputs`. Additive: no caller breaks.

  - `BodyStock` (`{ mode: 'body', bodyIndex }`) is that stock, and `PlanStock` is it or a policy.
    `effectiveStock({ policy, bodyIndex })` is the stock a part is planned from: the body where it
    has one, else its policy, which is kept to come back to.
  - `echoesStock` and `stockEdited` take a `PlanStock`: a body is echoed only by the same body.
    Every policy they took before reads as it did.
  - `STOCK_BODY_REFUSALS` words Toolpath's refusals of a stock body by code, and
    `planFailureWords(error, bodyIndex)` words a part that stands outside its stock body as
    `STOCK_BODY_MISFIT`. It words the failures no run of the same inputs gets past with what to
    change: the part's body or its stock body lost to its file (`body_mismatch:`, `body_not_found:`)
    as `PART_BODY_LOST` or `STOCK_BODY_LOST`, a stock body that is the part's own (`own_body:`), and
    one Toolpath can't use (`stock_body_unusable:`) as `STOCK_BODY_UNUSABLE`.
  - `materialFreeRegions(envelope, { plan, report })` reads the regions a stock body leaves at their
    final surface from a calculation's stock envelope; none for any other stock, and none unless the
    plan's region space (`planSpec.preparationId`) is the report's (`preparationId`, Engine API
    1.41). Pass them to `@toolpath/plan`'s `planDetails` or `classifyFaces` as `materialFree`.

### Patch Changes

- Updated dependencies [2f42534]
  - @toolpath/plan@1.0.0

## 0.4.3

### Patch Changes

- Updated dependencies [652f050]
  - @toolpath/tool-support@1.0.0

## 0.4.2

### Patch Changes

- Updated dependencies [71a75cb]
  - @toolpath/plan@0.6.0

## 0.4.1

### Patch Changes

- 2b77996: Build with tsdown instead of tsup, which is no longer maintained. Entry points, exports and types are unchanged. Published JavaScript now keeps source comments, and internal chunk file names differ.
- Updated dependencies [2b77996]
  - @toolpath/plan@0.5.1

## 0.4.0

### Minor Changes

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

- 8aad03d: Breaking: the `@toolpath/quoting/plan` entry is removed. It held the quoting app's own Plan page
  data and rules, which no other app uses: `PlanDraft`, `PartInputsHeld`, `InputField`, `Intent`,
  `StockState`, `StockProfileInput`, `StockProfileSummary`, `intentOf`, `sameIntent`, `rebaseIntent`
  and `intentSessionRules`. To migrate, keep these in the app. Plan mode itself stays in
  `@toolpath/plan`: an app's draft extends its `Constraints`, and its session and details are
  `nextSession` and `planDetails`.

### Patch Changes

- Updated dependencies [8aad03d]
- Updated dependencies [9dba80a]
- Updated dependencies [8aad03d]
- Updated dependencies [8aad03d]
- Updated dependencies [2241cea]
  - @toolpath/plan@0.5.0

## 0.3.2

### Patch Changes

- Updated dependencies [5734e4c]
  - @toolpath/plan@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [979d260]
  - @toolpath/plan@0.3.0

## 0.3.0

### Minor Changes

- 52136d5: `PartInputsHeld` holds the part's DFM rule sets (`dfmRuleSetIds`), and `InputField` names them
  (`'dfmRules'`). `sameIntent` compares them in any order, and `rebaseIntent` keeps rule sets chosen
  in this session over another tab's.

### Patch Changes

- Updated dependencies [52136d5]
  - @toolpath/plan@0.2.0

## 0.2.0

### Minor Changes

- 360ecca: `@toolpath/quoting/pipeline` is the quoting app's rules for sending a part to Toolpath and following
  its job, with no database and no network:
  - What a part is planned from: `planInputsOf`, and `fingerprintText`, the one text its fingerprint
    hashes (the app hashes it). `draftStatement`, `draftDone`, `stockSent` and `baselineFacts` read
    the app's rows.
  - Whether to send it: `runDecision` answers `available`, `pending`, `wait`, `reanalyze` or `start`.
    A failed run of the same inputs waits for a person to ask again (`tryAgain`): a save that left
    them as they were sends nothing.
  - What a job's answer moves the part to: `jobStep` and `timesStep`, with `SENDING_MS` and the
    messages a failed plan shows.
  - Whether the page shows the part's inputs: `changedFrom`, `timesChangedFrom`, `hasPlanned`,
    `toolpathHas` and `isWaitingPart`.
  - Whether Apply can save: `applyRefusal` (`locked`, `not_in_plan`, `stale`, or a stock that can't be
    sent).

- 360ecca: `@toolpath/quoting/plan` is the quoting app's plan draft: `PlanDraft` is
  `@toolpath/plan`'s `Constraints` with the kernel the pins were made by, the save's fields and the
  part's inputs held until Apply (`PartInputsHeld`, `Intent`). `StockState`, `StockProfileInput` and
  `StockProfileSummary` are a part's saved stock and the shop's stock profiles. `intentSessionRules`
  (with `intentOf`, `sameIntent` and `rebaseIntent`) is what the Plan page's `planSession` needs for
  the inputs. The package now
  depends on `@toolpath/plan`; the root entry and `/model` are unchanged and import nothing.

### Patch Changes

- Updated dependencies [360ecca]
  - @toolpath/plan@0.1.0

## 0.1.0

### Minor Changes

- db9c134: Add `@toolpath/quoting`: the quote flow from the quoting app, on the root entry and again as
  `/model`. Part state, stages and moves (`partStateOf`, `PART_STAGES`, `moveFor`), what each stage
  needs (`partArtifactsOf`), quote status (`quoteStatus`), the parts an offer holds
  (`documentParts`), revision state (`revisionStateOf`), expiry (`isQuoteExpired`) and the payment
  page's status (`payStatusOf`), as plain rules over plain data. Logic only — no React, no DOM and
  no CSS: views over these rules belong in `@toolpath/ui`.
