import { tagKey, type Coverage, type Face } from '../faces/coverage'
import { holeKeyer, isReadHole, type HoleShape } from '../holes/holes'
import { featureTypeLabel, type WithTrimmedFeatures } from '../results/plan'
import {
  featureRow,
  trimmedByTag,
  unique,
  type FeatureBore,
  type PlanFeatureRow,
  type PlanOrientationView,
  type PlanPart,
  type PlanSetupView,
} from '../results/plan-view'
import {
  framesOf,
  isTagFeature,
  sameDirection,
  type Constraints,
  type DraftFeature,
  type DraftSetup,
} from '../draft/constraints'
import { planSpecOf, type SpecDraft, type SpecFeature, type SpecSource } from '../draft/custom'

/*
  The plan as the Plan page lays it out: the person's constraints — the draft's setups, each with
  the features stated in it, a 3+2 setup's in its frames (`draftView`) — and how its setups,
  frames, rows and faces read. Toolpath's plan in the kernel's own shape is `planView`
  (`results/plan-view`).
*/

/** A feature type as a section of them is headed: `blind_hole` → `Blind holes`, `boss` → `Bosses`. */
export const featureTypePlural = (type: string | undefined): string => {
  if (!type) {
    return 'Other'
  }
  const label = featureTypeLabel(type)
  return /(s|x|ch|sh)$/.test(label) ? `${label}es` : `${label}s`
}

/** Whether a feature type is a hole, whose rows are sectioned again by their bore. */
export const isHoleType = (type: string | undefined): boolean => type?.endsWith('_hole') ?? false

/**
 * A section of a frame's rows under one header: the features of one type — and, inside a hole
 * type's, those of one bore. Only a way of listing them: each row is still assigned, taken out and
 * carried on its own, and nothing is dropped on a section.
 */
export interface FeatureSectionView {
  /** Unique within the frame it lists: what its fold is remembered by. */
  key: string
  /** A type's section, or a bore's inside a hole type's. */
  level: 'type' | 'bore'
  type: string | undefined
  label: string
  /** The rows listed straight under it: a hole type's with no bore read yet, after its bores. */
  rows: Array<PlanFeatureRow>
  /** A hole type's bores, smallest first. */
  sections: Array<FeatureSectionView>
  /** Every tag in it, in the order listed: what taking the section out takes. */
  tags: Array<string>
}

/**
 * A bore's section key: identical holes (`holeKeyer`'s `keyOf`) where the hole's whole shape is
 * read, else its diameter to four places, as two holes read alike.
 */
const boreKey = (bore: FeatureBore, keyOf: (hole: HoleShape) => string): string =>
  bore.hole && isReadHole(bore.hole)
    ? `${keyOf(bore.hole)}|${bore.apart ?? ''}`
    : bore.diameter.toFixed(4)

/** A bore's depth for sorting: 0 where none is read, or it is not a number. */
const depthOf = (bore: FeatureBore): number => {
  const depth = bore.hole?.depth
  return depth !== undefined && Number.isFinite(depth) ? depth : 0
}

/** Smallest bore first, then shallowest; a bore with no depth read before those with one. */
const byBoreSize = (a: FeatureBore, b: FeatureBore): number =>
  a.diameter - b.diameter || depthOf(a) - depthOf(b)

/**
 * A frame's rows as the tree lists them: a section per feature type, in the order its first row was
 * assigned, each row in its assigned order — and a hole type's rows sectioned again by bore,
 * smallest first, any with no bore read yet after them. A row of no type read yet is under Other.
 */
export const featureSections = (rows: ReadonlyArray<PlanFeatureRow>): Array<FeatureSectionView> =>
  [...rowsByType(rows)].map(([key, members]) => typeSection(key, members))

/**
 * Rows by their type (`''` for none read yet): each type in the order first met, its rows in
 * theirs.
 */
const rowsByType = (rows: ReadonlyArray<PlanFeatureRow>): Map<string, Array<PlanFeatureRow>> => {
  const byType = new Map<string, Array<PlanFeatureRow>>()
  for (const row of rows) {
    const key = row.type ?? ''
    byType.set(key, [...(byType.get(key) ?? []), row])
  }
  return byType
}

/** Every tag of these rows, in their order. */
const tagsOf = (rows: ReadonlyArray<PlanFeatureRow>): Array<string> => rows.map((r) => r.tag)

/**
 * One feature type's section, keyed by `key` (its type, or `''`): a hole type's sectioned again by
 * bore.
 */
const typeSection = (key: string, members: Array<PlanFeatureRow>): FeatureSectionView => {
  const type = key || undefined
  const label = featureTypePlural(type)
  if (!isHoleType(type)) {
    return {
      key: `t:${key}`,
      level: 'type',
      type,
      label,
      rows: members,
      sections: [],
      tags: tagsOf(members),
    }
  }
  const unread = members.filter((row) => !hasBore(row))
  // A hole type is never `''`: its key is its type.
  const sections = boreSections(key, members)
  return {
    key: `t:${key}`,
    level: 'type',
    type,
    label,
    rows: unread,
    sections,
    tags: [...sections.flatMap((section) => section.tags), ...tagsOf(unread)],
  }
}

/**
 * A hole type's rows with a bore read, one section per bore — per group of identical holes, where
 * their shapes are read — smallest first, then shallowest.
 */
const boreSections = (
  type: string,
  members: ReadonlyArray<PlanFeatureRow>,
): Array<FeatureSectionView> =>
  [...rowsByBore(members)]
    .sort(([, a], [, b]) => byBoreSize(a.bore, b.bore))
    .map(([bore, at]): FeatureSectionView => ({
      key: `t:${type}:${bore}`,
      level: 'bore',
      type,
      label: at.bore.label,
      rows: at.rows,
      sections: [],
      tags: tagsOf(at.rows),
    }))

/** A row whose bore has been read. */
type BoredRow = PlanFeatureRow & { bore: FeatureBore }

/** Whether a row's bore has been read. */
const hasBore = (row: PlanFeatureRow): row is BoredRow => Boolean(row.bore)

/** One bore of a hole type, and its rows. */
interface BoreRows {
  bore: FeatureBore
  rows: Array<PlanFeatureRow>
}

/** The rows with a bore read, by `boreKey`: each bore as first met, its rows in their order. */
const rowsByBore = (rows: ReadonlyArray<PlanFeatureRow>): Map<string, BoreRows> => {
  const byBore = new Map<string, BoreRows>()
  const keyOf = holeKeyer()
  for (const row of rows) {
    if (!hasBore(row)) {
      continue
    }
    const key = boreKey(row.bore, keyOf)
    const at = byBore.get(key)
    if (at) {
      at.rows.push(row)
    } else {
      byBore.set(key, { bore: row.bore, rows: [row] })
    }
  }
  return byBore
}

/** Every setup and frame of the tree, in tree order. */
export const allViews = <T extends PlanSetupView>(views: ReadonlyArray<T>): Array<T> =>
  views.flatMap((view) => [view, ...allViews(view.frames as Array<T>)])

/** A view's rows as the tree lists them: its own orientations' (a 3+2 setup's are its frames'). */
export const rowsOf = (group: PlanSetupView): Array<PlanFeatureRow> =>
  group.orientations.flatMap((orientation) => orientation.features)

/** Whether a view lists a feature among its rows, its tag spelled in any case. */
export const listsTag = (group: PlanSetupView, tag: string): boolean => {
  const key = tagKey(tag)
  return rowsOf(group).some((row) => tagKey(row.tag) === key)
}

/** A frame's name with its setup's: `Setup 1 › Frame 2`. */
export const viewPath = (setups: ReadonlyArray<PlanSetupView>, groupId: string): string => {
  const groups = allViews(setups)
  const names: Array<string> = []
  let at = groups.find((group) => group.id === groupId)
  while (at) {
    names.unshift(at.name)
    const parentId = at.parentId
    at = parentId ? groups.find((group) => group.id === parentId) : undefined
  }
  return names.join(' › ')
}

export { featureTypeLabel }

/**
 * A plan's count of holds and of the directions they are machined from (FLD60): a setup is one
 * hold — a 3+2 one however many tilts it turns to — and each direction it is cut from is one
 * orientation.
 */
export const planCounts = (
  setups: ReadonlyArray<PlanSetupView>,
): { setups: number; orientations: number } => ({
  setups: setups.length,
  orientations: allViews(setups).reduce((sum, view) => sum + view.orientations.length, 0),
})

/**
 * A colour on one feature, and how strongly — the viewer's `FeatureHighlight` (the DFM view's
 * paint).
 */
export interface PlanHighlight {
  tag: string
  color: number
  weight: number
}

/**
 * A direction a face is shown in: the direction, and its place among the part's candidates. The app
 * gives each direction its colour.
 */
export type FaceDirection = Pick<PlanOrientationView, 'direction' | 'directionIndex'>

/**
 * How one face shows on the part, as a kind the app gives a colour and a strength:
 *
 * - `direction`: a frame's direction machines it — assigned there, or Toolpath's setup — shown in
 *   that direction's colour; `setupId` names the setup whose row it is (a frame's its setup's),
 *   which tells apart two setups cutting it from one direction.
 * - `otherDirection`: with a setup or frame open, only other directions take it.
 * - `atShape`: the part's stock body leaves it at its final surface, so nothing cuts it.
 * - `done`: marked done, so left alone.
 * - `notMachined`: nothing machines it.
 *
 * An open face — left to Toolpath — is not listed: it shows bare.
 */
export type ShownFace =
  | ({ region: number; kind: 'direction'; setupId?: string } & FaceDirection)
  | { region: number; kind: 'otherDirection' | 'atShape' | 'done' | 'notMachined' }

/**
 * Another direction that takes a face too, and the setup whose row it is (`setupId`), so two setups
 * cutting it from one direction are each listed: the app draws it across the face, in the
 * direction's colour.
 */
export type SharedFace = { region: number; setupId?: string } & FaceDirection

/**
 * What the face kinds read of the plan: which setup or frame is open, and who lists each feature.
 */
interface ShownFacesInput {
  faces: Coverage['faces']
  setups: ReadonlyArray<PlanSetupView>
  /** The open setup's or frame's id; null with none open. */
  openId: string | null
  /** Direction colours on: every frame shows. Off, only the open setup's or frame's. */
  everyFrame?: boolean
}

/** A frame's direction listing a feature, its setup, and whether it is selected. */
interface OwnerRow {
  direction: FaceDirection
  setupId: string
  selected: boolean
}

/**
 * The rows of a face's owners — each the direction of a frame listing it, and whether that is
 * selected — and the setup or frame open.
 */
const ownerRows = ({ setups, openId }: ShownFacesInput) => {
  const groups = allViews(setups)
  const open = groups.find((group) => group.id === openId)
  const rows = ownerRowsByTag(groups, selectedIn(open))
  return {
    open,
    rowsOf: (face: Face) => face.owners.flatMap((tag) => rows.get(tagKey(tag)) ?? []),
  }
}

/**
 * Whether a direction is selected: every frame of the open setup's, the open frame's, or — open, a
 * setup of Toolpath's turned to several — its first. Every other — another frame of an indexed
 * setup, another way a 3+2 setup turns to — is another direction. With nothing open, none is.
 */
const selectedIn = (
  open: PlanSetupView | undefined,
): ((group: PlanSetupView, orientation: PlanOrientationView) => boolean) => {
  const inOpen = new Set(open ? allViews([open]) : [])
  return (group, orientation) =>
    inOpen.has(group) && (group !== open || orientation === open.orientations[0])
}

/** Each feature's rows, by its tag's key: the direction of each view listing it. */
const ownerRowsByTag = (
  groups: ReadonlyArray<PlanSetupView>,
  isSelected: (group: PlanSetupView, orientation: PlanOrientationView) => boolean,
): Map<string, Array<OwnerRow>> => {
  const rows = new Map<string, Array<OwnerRow>>()
  const orientations = groups.flatMap((group) =>
    group.orientations.map((orientation) => ({ group, orientation })),
  )
  for (const { group, orientation } of orientations) {
    const selected = isSelected(group, orientation)
    const direction = faceDirection(orientation)
    const { setupId } = group
    for (const feature of orientation.features) {
      const key = tagKey(feature.tag)
      rows.set(key, [...(rows.get(key) ?? []), { direction, setupId, selected }])
    }
  }
  return rows
}

/** An orientation's direction, as a face shows it: without its features. */
const faceDirection = ({ direction, directionIndex }: FaceDirection): FaceDirection => ({
  direction,
  directionIndex,
})

/**
 * How each face shows, as `classifyFaces` reads the plan — the one rule for what machines each
 * face, in either view. An assigned face shows in its frame's direction, and so does a face
 * Toolpath machines, in its setup's; a face at shape in its stock body is `atShape`, and a done face
 * `done`; an open face — left to Toolpath — is not listed; a Not machined face is `notMachined`.
 * With nothing open every frame shows, the other directions of a shared face in `sharedFaces`; with
 * a setup or frame open, only its selected directions do (`selectedIn`). A face only other
 * directions take is `otherDirection`; `sharedFaces` lists those directions. With direction
 * colours off (MAP73), only the selected directions show.
 */
export const shownFaces = ({
  uncovered = true,
  ...input
}: ShownFacesInput & {
  /** List what no frame covers — Not machined. Off where the app shows something else there. */
  uncovered?: boolean
}): Array<ShownFace> => {
  const { faces, everyFrame = true } = input
  const { open, rowsOf } = ownerRows(input)
  const showing = { anyOpen: open !== undefined, everyFrame }
  const fromFrame = (face: Face): Array<ShownFace> => faceOf(face, rowsOf(face), showing)
  return [
    ...faces.assigned.flatMap(fromFrame),
    ...faces.machined.flatMap(fromFrame),
    ...faces.atShape.map((face) => ({ region: face.region, kind: 'atShape' as const })),
    ...faces.done.map((face) => ({ region: face.region, kind: 'done' as const })),
    ...(uncovered
      ? faces.notMachined.map((face) => ({ region: face.region, kind: 'notMachined' as const }))
      : []),
  ]
}

/**
 * How a face shows from the rows of its owners (`own`): in the selected direction first; with no
 * group open, the first met; with one open, `otherDirection` where only other directions take it.
 */
const faceOf = (
  face: Face,
  own: ReadonlyArray<OwnerRow>,
  { anyOpen, everyFrame }: { anyOpen: boolean; everyFrame: boolean },
): Array<ShownFace> => {
  const row = own.find((each) => each.selected) ?? own[0]
  if (!row) {
    return []
  }
  const inDirection: ShownFace = {
    region: face.region,
    kind: 'direction',
    ...row.direction,
    setupId: row.setupId,
  }
  if (!anyOpen) {
    return everyFrame ? [inDirection] : []
  }
  if (row.selected) {
    return [inDirection]
  }
  return everyFrame ? [{ region: face.region, kind: 'otherDirection' }] : []
}

/**
 * With a setup or frame open, the other directions that take a face: each face a feature of another
 * direction includes — another frame's, or another way a setup of Toolpath's turns to — lists that
 * direction, so a face touched from more than one direction shows each. With nothing open, the first owner's
 * direction shows the face (`shownFaces`), and the remaining directions are listed here. A
 * setup's direction once per face. Nothing with direction colours off.
 */
export const sharedFaces = (input: ShownFacesInput): Array<SharedFace> => {
  const { faces, everyFrame = true } = input
  const { open, rowsOf } = ownerRows(input)
  if (!everyFrame) {
    return []
  }
  const sharedOf = (face: Face): Array<SharedFace> => {
    const own = rowsOf(face)
    const first = own[0]
    const others = open
      ? own.filter((row) => !row.selected)
      : own.filter((row) => !first || !sameOwner(row, first))
    return uniqueOwners(others).map((row) => ({
      region: face.region,
      ...row.direction,
      setupId: row.setupId,
    }))
  }
  return [...faces.assigned.flatMap(sharedOf), ...faces.machined.flatMap(sharedOf)]
}

/** Two rows of one setup's one direction. */
const sameOwner = (a: OwnerRow, b: OwnerRow): boolean =>
  a.setupId === b.setupId && sameDirection(a.direction.direction, b.direction.direction)

/** Each setup's direction once, in the order first met. */
const uniqueOwners = (rows: ReadonlyArray<OwnerRow>): Array<OwnerRow> =>
  rows.filter((each, at) => rows.findIndex((other) => sameOwner(other, each)) === at)

/**
 * The draft as the page lays it out: its setups, in its order and with its names, each listing what
 * is stated in it in the order it was stated (MP-5) — a 3 axis setup as its one orientation, a 3+2
 * setup in its frames (`framesOf`). Nothing of Toolpath's: the constraints, and only those. An
 * assigned tag the latest plan (`plan`) trimmed reads as `planView` reads it, `Pocket (custom)`;
 * with no plan, as the part labels it. Only features of the part's are rows: a setup's own are the
 * app's to list (`customFeaturesOf`).
 */
export const draftView = (
  draft: Pick<Constraints, 'setups'>,
  part: PlanPart,
  plan: WithTrimmedFeatures = null,
): Array<PlanSetupView> => {
  const trimmedFeatures = trimmedByTag(plan, part)
  const orientation = (
    id: string,
    direction: PlanSetupView['orientations'][number]['direction'],
    features: ReadonlyArray<DraftFeature>,
  ) => ({
    id: `${id}-0`,
    direction,
    directionIndex: part.directionIndex(direction),
    features: unique(features.flatMap((each) => (isTagFeature(each) ? [each.tag] : []))).map(
      (tag) => featureRow(part, trimmedFeatures, tag),
    ),
  })
  return draft.setups.map((setup: DraftSetup): PlanSetupView => ({
    id: setup.id,
    name: setup.name,
    process: setup.process,
    orientations:
      setup.process === '3axis' ? [orientation(setup.id, setup.direction, setup.features)] : [],
    depth: 0,
    setupId: setup.id,
    parentId: null,
    isFrame: false,
    frames: framesOf(setup).map((frame) => ({
      id: frame.id,
      name: frame.name,
      process: setup.process,
      orientations: [orientation(frame.id, frame.direction, frame.features)],
      depth: 1,
      setupId: setup.id,
      parentId: setup.id,
      isFrame: true,
      frames: [],
    })),
  }))
}

/**
 * One statement Toolpath refused of a stated plan, as a kind for the app to word:
 *
 * - `staleRegions`: faces marked done on an analysis by another kernel, whose numbering is not
 *   this one's.
 * - `unknownRegions`: faces marked done that the part's analysis does not have, marked on an
 *   older analysis.
 * - `clause`: one of the clauses Toolpath lists, as it wrote it (`describeClause` names its setup
 *   and features). A refused plan spec's clause may name a setup, and a feature in it: `setup` and
 *   `feature` are their 0-based indexes in the spec as sent, which `planSpecOf`'s `sources` map
 *   back to the draft (`refusedSpecOf`).
 */
export type RefusalClause =
  | { kind: 'staleRegions' }
  | { kind: 'unknownRegions' }
  | { kind: 'clause'; text: string; setup?: number; feature?: number }

/** Where a plan spec's clause is: its setup, and its feature there, as Toolpath opens the clause. */
const SPEC_PLACE = /^setup (\d+):(?: feature (\d+)\b)?/

/**
 * The statements Toolpath refused of a stated plan, one per clause, from the error its job failed
 * with — or null when the job failed for some other reason. Toolpath lists the first few and says
 * how many more; that tail is kept as a clause of its own. A plan spec's clauses about the whole
 * spec, or a direction it adds, name no setup.
 */
export const refusalClauses = (error: string | null): Array<RefusalClause> | null => {
  if (error === null) {
    return null
  }
  if (error.startsWith('stale_regions:')) {
    return [{ kind: 'staleRegions' }]
  }
  if (error.startsWith('unknown_regions:')) {
    return [{ kind: 'unknownRegions' }]
  }
  const spec = error.startsWith('refused_plan_spec:')
  if (!spec && !error.startsWith('refused_user_plan:')) {
    return null
  }
  const listed = error.slice(error.indexOf('refused:') + 'refused:'.length)
  return listed
    .split(';')
    .map((clause) => clause.trim())
    .filter(Boolean)
    .map((text): RefusalClause => {
      const [, setup, feature] = (spec && SPEC_PLACE.exec(text)) || []
      return {
        kind: 'clause',
        text,
        ...(setup !== undefined ? { setup: Number(setup) } : {}),
        ...(feature !== undefined ? { feature: Number(feature) } : {}),
      }
    })
}

/**
 * The plan spec a refused clause is of, as Toolpath was sent it from `draft` (`planSpecOf`): its
 * setups, in the order of the spec's, and where each of their features came from (`sources`).
 * With no analysis to state it by (`spec` null), no feature's source is known.
 */
export const refusedSpecOf = (
  draft: SpecDraft,
  spec: { preparationId: string; features: ReadonlyArray<SpecFeature> } | null,
): { setups: Array<DraftSetup>; sources: Array<Array<SpecSource>> } => ({
  setups: draft.setups,
  sources: spec ? planSpecOf(draft, spec.preparationId, spec.features).sources : [],
})
