// Engine integrations should import from `@toolpath/viewer/engine`, which keeps
// the generic scene API and the Engine adapter boundary explicit. The root
// re-exports the adapter's entry points for callers that only ever render a
// report.
export { EnginePart, normalizePartReport, smoothRegionNormals } from './engine/index.js'
export type { NormalizePartReportOptions } from './engine/index.js'
export { keyFor, regionAdjacency } from './render/adjacency.js'
export { featureTriangles } from './render/feature-triangles.js'
export { PartMesh } from './part-mesh.js'
export { createExplodeAmount } from './model/explode-amount.js'
export type { ExplodeAmount } from './model/explode-amount.js'
export { createExplodeMotion } from './model/explode-motion.js'
export type {
  ExplodeMotion,
  ExplodeMotionOptions,
  ExplodeMotionSnapshot,
} from './model/explode-motion.js'
export { EXPLODE_LIMITS, explodeFits, explodeLayout } from './render/explode-layout.js'
export { ExplodedPart } from './exploded-part.js'
export type { ExplodedPartProps } from './exploded-part.js'
export type {
  ExplodeAssignment,
  ExplodeGroup,
  ExplodeGroupIds,
  ExplodeInput,
  ExplodePick,
  ExplodeRegionColors,
} from './model/explode.js'
export { VisibilityGroup } from './visibility-group.js'
export type { VisibilityGroupProps } from './visibility-group.js'
export { usePartContext } from './part-context.js'
export { HoverCard } from './hover-card.js'
export { ViewerToolbar, ViewerToolbarProvider, useViewerToolbar } from './viewer-toolbar.js'
export { assemblyControl } from './viewer-toolbar-context.js'
export type {
  ViewerToolbarControl,
  ViewerToolbarControls,
  ViewerToolbarControlsProps,
  ViewerToolbarProps,
} from './viewer-toolbar.js'
export { TOOLBAR_ICONS } from './toolbar-icon-shapes.js'
export type { ToolbarIconName, ToolbarIconShape } from './toolbar-icon-shapes.js'
export { viewerToolGroups } from './viewer-tools.js'
export type {
  ViewerTool,
  ViewerToolGroup,
  ViewerToolGroupId,
  ViewerToolGroupOptions,
} from './viewer-tools.js'
export { Stock } from './stock.js'
export type { StockProps, StockSource, StockAppearanceProps } from './stock.js'
export { Banana } from './banana.js'
export { BANANA_MODEL_URL } from './banana-asset.js'
export { boxStockBounds, fixedBoxStockBounds } from './render/stock.js'
export type {
  CylinderStockFigure,
  BoxStockFigure,
  BoxStockInput,
  BoxStockPreview,
  CylinderStockInput,
  CylinderStockPreview,
  StockAllowance,
  StockPosition,
} from './render/stock.js'
export { directionHighlights } from './render/direction-highlights.js'
export type { PartDisplay } from './render/part.js'
export { Axes, Grid, ViewCube } from './primitives.js'
export { DirectionArrows } from './direction-arrows.js'
export { SectionView, resolveSectionPlane } from './section-view.js'
export { SectionTool } from './section-tool.js'
export { MeasureTool } from './measure-tool.js'
export { dropLastPick } from './render/measure-picks.js'
export { ToolMarks } from './tool-marks.js'
export { SceneLabel } from './scene-label.js'
export {
  ANGLE_ARC_FRACTION,
  AXIS_COLORS,
  ANGLE_ARC_SEGMENTS,
  DELTA_DASH_PIXELS,
  MEASURE_HINT_CLASS,
  MEASURE_LABEL_CLASS,
  MEASURE_LINE_PIXELS,
  MEASURE_MARKER_PIXELS,
  MEASURE_RENDER_ORDER,
  POINTS_PER_MEASUREMENT,
  SNAP_MARKER_PIXELS,
  SNAP_PIXELS,
  angleArc,
  angleArcRadius,
  angleAt,
  deltaBetween,
  deltaLegs,
  distanceBetween,
  formatDegrees,
  formatMillimetres,
  lockToAxis,
  measurementFromPoints,
  measurementLabel,
  measurementLabelAnchor,
  midpoint,
  nextMeasurementId,
  screenPoint,
  snapAt,
} from './render/measure.js'
export {
  AXES_PLANE_OFFSET,
  AXES_PLANE_SCALE,
  CAP_HATCH,
  DEFAULT_SECTION_NORMAL,
  DISABLED_SECTION,
  HANDLE_PIXELS,
  OUTLINE_SCALE,
  PICKED_SURFACE_LABEL,
  PREVIEW_SCALE,
  SECTION_RENDER_ORDER,
  SECTION_GIZMO_FRAME_SCALE,
  axesPlanes,
  dragPlane,
  hitUnderRay,
  pickedStartDepth,
  sectionAnchor,
  sectionBounds,
  sectionConstant,
  sectionDepth,
  sectionDepthConstant,
  sectionDepthRange,
  sectionFromPick,
  sectionOffset,
  sectionMeasurement,
  sectionOptionsFromState,
  sectionPlane,
  surfaceUnderRay,
} from './render/section.js'
export { createSectionStore } from './render/section-store.js'
export {
  capHit,
  clipSegments,
  pointInContour,
  sampleSection,
  sectionContour,
} from './render/resample.js'
export type { SectionSample } from './render/resample.js'
export {
  applyCapTheme,
  createCapMaterial,
  createMaskMaterial,
  createMaskTarget,
  createStencilMaterials,
} from './render/section-cap.js'
export { arrowPlacement } from './render/directions.js'
export { useContentBox } from './content-box.js'
export { useTapGuard } from './tap.js'
export { DOUBLE_TAP_MS, TAP_SLOP, movedFar, trackDoubleTaps, trackTaps } from './render/tap.js'
export {
  CHAMFER,
  VIEW_CUBE_HALF_PX,
  VIEW_NAMES,
  VIEW_SIGNS,
  cubeOutlineGeometry,
  cubeZones,
  labelGeometry,
  panelGeometry,
  squaredUp,
  viewKind,
  viewUp,
  viewVector,
} from './render/view-cube.js'
export { labelTexture } from './render/label-texture.js'
export { gridGeometry, gridSpec } from './render/grid.js'
export { BANANA_GAP, bananaFrameBounds, bananaPosition } from './render/banana.js'
export { regionEdgesGeometry } from './render/edges.js'
export { findSharpCorners, sharpCornerPositions, surfaceCreases } from './render/sharp-corners.js'
export type { SharpCorner, SharpCornerOptions, SurfaceCreases } from './render/sharp-corners.js'
export type { ThreadMark, ThreadOptions } from './render/threads.js'
export { visualSurfaces } from './model/surfaces.js'
export { CadCameraControls } from './camera.js'
export {
  CAD_CAMERA_UP,
  DEFAULT_FIT_MARGIN,
  EXCLUDE_FROM_FRAME,
  MAX_FRAME_RATIO,
  MIN_FRAME_RATIO,
  PERSPECTIVE_FOV,
  adaptedUp,
  applyProjection,
  aspectRatio,
  boundsFromBox,
  cadViewDirections,
  cameraLimits,
  contentBounds,
  currentViewDirection,
  excludedFromFrame,
  defaultBounds,
  fitDistance,
  orthographicHalfHeight,
  perspectiveFitDistance,
  screenLength,
  startPosition,
  targetBoundary,
  threeQuarterDirection,
} from './render/camera.js'
export { ExtendedCameraControls } from './render/controls.js'
export { CONTROL_SCHEME_OPTIONS } from './render/control-schemes.js'
export { useRetarget, useSectionStore, useViewerControls, Viewer } from './viewer.js'
export { PartReportFormatError, UnsupportedKernelVersionError } from './model/errors.js'
export { buildRegionIndex } from './model/region-index.js'
export { withoutFeatures } from './model/without-features.js'
export {
  activeDirectionOf,
  directionAt,
  directionIndexOf,
  directionLabel,
  groupByDirection,
  sameDirection,
} from './model/directions.js'
export { regionNormals } from './model/normals.js'
export {
  DEFAULT_LABELS,
  DEFAULT_THEME,
  DIRECTION_COLORS,
  HIGHLIGHT_COLORS,
  directionColor,
  resolveTheme,
  themesEqual,
} from './render/theme.js'
export {
  FEATURE_TYPE_RANKS,
  bestOwner,
  cycleOwner,
  featureTypeRank,
  rankOwners,
} from './render/selection.js'
export {
  REGION_ATTRIBUTE,
  buildRegionAttribute,
  buildRegionTexels,
  createPart,
} from './render/part.js'
export {
  CANDIDATE_WEIGHT,
  HIGHLIGHT_WEIGHT,
  HOVER_WEIGHT,
  applyHighlightLayers,
} from './render/paint.js'
export { NO_MODIFIERS, buildPick, focusForPick, viewDirection } from './render/picking.js'
export { retargetPose } from './render/retarget.js'
export type { RetargetPose } from './render/retarget.js'
export {
  ORBIT_TARGET_COLOR,
  ORBIT_TARGET_FADE_MS,
  ORBIT_TARGET_FLASH_MS,
  ORBIT_TARGET_PIXELS,
  ORBIT_TARGET_RING_COLOR,
  ORBIT_TARGET_RING_OPACITY,
  ORBIT_TARGET_RING_PIXELS,
  ORBIT_TARGET_RING_WIDTH,
  orbitTargetOpacity,
} from './render/target.js'
export type { BuildPickInput, PartPick, PickModifiers, PointerLocation } from './render/picking.js'
export type { FaceAxis } from './render/face-axis.js'
export type { FrameBoxOptions, ViewerControls, ViewerHandle, ViewerView } from './types.js'
export type {
  Axis2,
  FeatureTag,
  FeatureType,
  KnownFeatureType,
  KnownShapeKind,
  PartMeshRefs,
  PartModel,
  PartModelFeature,
  PartModelRegion,
  RegionIndex,
  ShapeKind,
  TriangleRange,
  Vec3,
} from './model/types.js'
export type { DirectionGroup } from './model/directions.js'
export type { SurfaceOf } from './model/surfaces.js'
export type { RankingContext } from './render/selection.js'
export type { PartObject, RegionPaint } from './render/part.js'
export type {
  FeatureHighlight,
  HighlightLayers,
  PaintTarget,
  RegionHighlight,
} from './render/paint.js'
export type { FocusOptions } from './render/focus.js'
export type { ViewerTheme } from './render/theme.js'
export type { PartMeshProps } from './part-mesh.js'
export type { PartContextValue } from './part-context.js'
export type { FeatureTriangles } from './render/feature-triangles.js'
export type { BananaProps } from './banana.js'
export type { HoverCardProps } from './hover-card.js'
export type { AxesProps, GridProps, ViewCubeProps } from './primitives.js'
export type { CubeZone, ViewKind, ViewName } from './render/view-cube.js'
export type { DirectionArrowsProps, NamedDirection } from './direction-arrows.js'
export type { ArrowPlacement } from './render/directions.js'
export type {
  AxesPlane,
  SectionAnchor,
  SectionBounds,
  SectionOptions,
  SectionPlacement,
  SectionState,
  SurfaceHit,
} from './render/section.js'
export type { SectionStore } from './render/section-store.js'
export type { CapMaterial, CapUniforms } from './render/section-cap.js'
export type { SectionToolProps } from './section-tool.js'
export type { MeasureToolProps } from './measure-tool.js'
export type { MeasureLabelKind } from './render/measure.js'
export type { MeasureGroup, MeasurePick, MeasuredPoint } from './render/measure-picks.js'
export type { MeasuredFace } from './render/face-measure.js'
export type { ToolMarksProps } from './tool-marks.js'
export type { SceneLabelProps } from './scene-label.js'
export type { ToolMark, ToolProfilePoint } from './render/tool-marks.js'
export type {
  AngleMeasurement,
  Axis,
  AxisLock,
  DeltaLeg,
  DistanceMeasurement,
  MeasureMode,
  Measurement,
  Snap,
  SnapEdges,
  SnapHit,
  SnapKind,
} from './render/measure.js'
export type { GridSpec } from './render/grid.js'
export type { DoubleTapPoint, DoubleTapTracker, TapPoint, TapTracker } from './render/tap.js'
export type { PointerLike } from './render/pointer.js'
export type { CadCameraControlsProps } from './camera.js'
export type {
  CameraLimits,
  Projection,
  SceneBounds,
  ViewerCamera,
  ViewportSize,
} from './render/camera.js'
export type { ExtendedCameraControlsOptions } from './render/controls.js'
export type { ControlScheme, ControlSchemeOption } from './render/control-schemes.js'
export type { Retarget, ViewerProps } from './viewer.js'
export {
  ASSEMBLY_APPEARANCE,
  ASSEMBLY_DEPTH_LAYER,
  PartCollection,
  collectionItemProps,
} from './part-collection.js'
export type {
  AssemblyAppearance,
  PartCollectionAssembly,
  PartCollectionExplode,
  PartCollectionItem,
  PartCollectionProps,
} from './part-collection.js'
export {
  collectionBounds,
  collectionExplodeOffsets,
  collectionItemAnchor,
} from './model/collection.js'
export type { CollectionBoundsOptions, CollectionExplodeOptions } from './model/collection.js'
export { BODY_PALETTE, bodyColors } from './render/body-colors.js'
