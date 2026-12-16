import { activeDirectionOf } from '../model/directions.js'
import type { PartModel } from '../model/types.js'
import type { RegionHighlight } from './paint.js'
import { featureTypeRank } from './selection.js'
import { directionColor } from './theme.js'

/**
 * A stable direction wash, optionally scoped to one direction (`activeDirectionOf`: a candidate,
 * or past them a tilt direction). Unscoped, it washes the candidate directions alone, as a report
 * without tilt directions is washed. Shared faces take the most specific owner, then direction
 * order and tag. Unknown directions remain unpainted; no invented machining direction.
 */
export function directionHighlights(
  model: PartModel,
  activeDirection: number | null = null,
): readonly RegionHighlight[] {
  const candidates = model.candidateDirections.length
  const features = model.features
    .map((feature) => ({
      feature,
      index: activeDirectionOf(model, feature.machiningDirection) ?? -1,
    }))
    .filter(({ index }) =>
      activeDirection === null ? index >= 0 && index < candidates : index === activeDirection,
    )
    .sort(
      (a, b) =>
        featureTypeRank(a.feature.featureType) - featureTypeRank(b.feature.featureType) ||
        a.index - b.index ||
        (a.feature.tag < b.feature.tag ? -1 : a.feature.tag > b.feature.tag ? 1 : 0),
    )
  const colors = new Map<number, RegionHighlight>()
  for (const { feature, index } of features) {
    for (const region of model.regionIndex.regionsForFeature(feature.tag)) {
      if (!colors.has(region)) colors.set(region, { region, color: directionColor(index) })
    }
  }
  return [...colors.values()].sort((a, b) => a.region - b.region)
}
