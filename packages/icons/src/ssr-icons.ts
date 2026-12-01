/** Every icon, reading no context, for React Server Components. */
import { createSsrIcon } from './lib/icon-base'
import * as feature from './lib/feature-drawings'
import * as tool from './lib/tool-drawings'

/* Cutting tools. */

export const DrillIcon = createSsrIcon('DrillIcon', tool.drill)
export const EndmillIcon = createSsrIcon('EndmillIcon', tool.endmill)
export const FacemillIcon = createSsrIcon('FacemillIcon', tool.facemill)
export const ChamferMillIcon = createSsrIcon('ChamferMillIcon', tool.chamferMill)
export const TapIcon = createSsrIcon('TapIcon', tool.tap)

/* Feature types. */

export const BlindHoleIcon = createSsrIcon('BlindHoleIcon', feature.blindHole)
export const ThroughHoleIcon = createSsrIcon('ThroughHoleIcon', feature.throughHole)
export const FilletedHoleIcon = createSsrIcon('FilletedHoleIcon', feature.filletedHole)
export const PocketIcon = createSsrIcon('PocketIcon', feature.pocket)
export const OpenPocketIcon = createSsrIcon('OpenPocketIcon', feature.openPocket)
export const ThroughPocketIcon = createSsrIcon('ThroughPocketIcon', feature.throughPocket)
export const FilletedPocketIcon = createSsrIcon('FilletedPocketIcon', feature.filletedPocket)
export const WallIcon = createSsrIcon('WallIcon', feature.wall)
export const BossIcon = createSsrIcon('BossIcon', feature.boss)
export const FilletedBossIcon = createSsrIcon('FilletedBossIcon', feature.filletedBoss)
export const CircularWallIcon = createSsrIcon('CircularWallIcon', feature.circularWall)
export const FaceIcon = createSsrIcon('FaceIcon', feature.face)
export const ProfileIcon = createSsrIcon('ProfileIcon', feature.profile)
export const ChamferIcon = createSsrIcon('ChamferIcon', feature.chamfer)
export const SlantedFaceIcon = createSsrIcon('SlantedFaceIcon', feature.slantedFace)
export const SinkIcon = createSsrIcon('SinkIcon', feature.sink)
export const TslotIcon = createSsrIcon('TslotIcon', feature.tslot)
export const FilletedTslotIcon = createSsrIcon('FilletedTslotIcon', feature.filletedTslot)
export const DovetailIcon = createSsrIcon('DovetailIcon', feature.dovetail)
export const InnerFilletIcon = createSsrIcon('InnerFilletIcon', feature.innerFillet)
export const OuterFilletIcon = createSsrIcon('OuterFilletIcon', feature.outerFillet)
export const ContourSurfaceIcon = createSsrIcon('ContourSurfaceIcon', feature.contourSurface)
export const OtherFeatureIcon = createSsrIcon('OtherFeatureIcon', feature.otherFeature)
