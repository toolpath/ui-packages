/** Every icon, reading its defaults from `IconContext`. */
import { createIcon } from './lib/icon-base'
import * as feature from './lib/feature-drawings'
import * as tool from './lib/tool-drawings'

/* Cutting tools. */

export const DrillIcon = createIcon('DrillIcon', tool.drill)
export const EndmillIcon = createIcon('EndmillIcon', tool.endmill)
export const FacemillIcon = createIcon('FacemillIcon', tool.facemill)
export const ChamferMillIcon = createIcon('ChamferMillIcon', tool.chamferMill)
export const TapIcon = createIcon('TapIcon', tool.tap)

/* Feature types. */

export const BlindHoleIcon = createIcon('BlindHoleIcon', feature.blindHole)
export const ThroughHoleIcon = createIcon('ThroughHoleIcon', feature.throughHole)
export const FilletedHoleIcon = createIcon('FilletedHoleIcon', feature.filletedHole)
export const PocketIcon = createIcon('PocketIcon', feature.pocket)
export const OpenPocketIcon = createIcon('OpenPocketIcon', feature.openPocket)
export const ThroughPocketIcon = createIcon('ThroughPocketIcon', feature.throughPocket)
export const FilletedPocketIcon = createIcon('FilletedPocketIcon', feature.filletedPocket)
export const WallIcon = createIcon('WallIcon', feature.wall)
export const BossIcon = createIcon('BossIcon', feature.boss)
export const FilletedBossIcon = createIcon('FilletedBossIcon', feature.filletedBoss)
export const CircularWallIcon = createIcon('CircularWallIcon', feature.circularWall)
export const FaceIcon = createIcon('FaceIcon', feature.face)
export const ProfileIcon = createIcon('ProfileIcon', feature.profile)
export const ChamferIcon = createIcon('ChamferIcon', feature.chamfer)
export const SlantedFaceIcon = createIcon('SlantedFaceIcon', feature.slantedFace)
export const SinkIcon = createIcon('SinkIcon', feature.sink)
export const TslotIcon = createIcon('TslotIcon', feature.tslot)
export const FilletedTslotIcon = createIcon('FilletedTslotIcon', feature.filletedTslot)
export const DovetailIcon = createIcon('DovetailIcon', feature.dovetail)
export const InnerFilletIcon = createIcon('InnerFilletIcon', feature.innerFillet)
export const OuterFilletIcon = createIcon('OuterFilletIcon', feature.outerFillet)
export const ContourSurfaceIcon = createIcon('ContourSurfaceIcon', feature.contourSurface)
export const OtherFeatureIcon = createIcon('OtherFeatureIcon', feature.otherFeature)
