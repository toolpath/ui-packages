"""Contains all the data models used in inputs/outputs"""

from .automatic_flat_bar_stock import AutomaticFlatBarStock
from .automatic_flat_bar_stock_mode import AutomaticFlatBarStockMode
from .automatic_round_stock import AutomaticRoundStock
from .automatic_round_stock_mode import AutomaticRoundStockMode
from .axial_direction import AxialDirection
from .axis_source import AxisSource
from .bevel_facts import BevelFacts
from .body_stock import BodyStock
from .body_stock_mode import BodyStockMode
from .boss_facts import BossFacts
from .bullnose_curve import BullnoseCurve
from .cd_bounds import CdBounds
from .cd_data import CdData
from .chamfer_curve import ChamferCurve
from .chamfer_facts import ChamferFacts
from .circular_wall_facts import CircularWallFacts
from .collet import Collet
from .cone import Cone
from .contour_arc import ContourArc
from .contour_segment import ContourSegment
from .create_file_parts_request import CreateFilePartsRequest
from .create_file_parts_response import CreateFilePartsResponse
from .create_file_parts_response_parts_item import CreateFilePartsResponsePartsItem
from .create_file_response import CreateFileResponse
from .create_holder_response import CreateHolderResponse
from .create_part_response import CreatePartResponse
from .create_tool_library_response import CreateToolLibraryResponse
from .demo_session_request import DemoSessionRequest
from .demo_session_response import DemoSessionResponse
from .direction_z_bounds import DirectionZBounds
from .dovetail_facts import DovetailFacts
from .download_holder_fusion_format import DownloadHolderFusionFormat
from .download_holder_fusion_trim import DownloadHolderFusionTrim
from .export_fusion_holder_library_trim import ExportFusionHolderLibraryTrim
from .extension import Extension
from .face_facts import FaceFacts
from .feature_datasheet import FeatureDatasheet
from .feature_type import FeatureType
from .feed_speed import FeedSpeed
from .file_body import FileBody
from .file_body_bounding_box import FileBodyBoundingBox
from .file_mesh_response import FileMeshResponse
from .file_response import FileResponse
from .file_shape import FileShape
from .file_shape_placement import FileShapePlacement
from .file_shape_placement_placement import FileShapePlacementPlacement
from .file_thumbnail import FileThumbnail
from .file_thumbnails_response import FileThumbnailsResponse
from .fixed_box_stock import FixedBoxStock
from .fixed_box_stock_dimensions import FixedBoxStockDimensions
from .fixed_box_stock_mode import FixedBoxStockMode
from .fixed_box_stock_position import FixedBoxStockPosition
from .fixed_cylinder_stock import FixedCylinderStock
from .fixed_cylinder_stock_mode import FixedCylinderStockMode
from .fixed_cylinder_stock_position import FixedCylinderStockPosition
from .fusion_tool_library import FusionToolLibrary
from .fusion_tool_library_kind import FusionToolLibraryKind
from .health_response import HealthResponse
from .health_response_db import HealthResponseDb
from .health_response_status import HealthResponseStatus
from .holder import Holder
from .holder_response import HolderResponse
from .holder_response_options import HolderResponseOptions
from .holder_response_taper_family_type_1 import HolderResponseTaperFamilyType1
from .holder_response_taper_family_type_2_type_1 import HolderResponseTaperFamilyType2Type1
from .holder_response_taper_family_type_3_type_1 import HolderResponseTaperFamilyType3Type1
from .holder_units import HolderUnits
from .holder_units_angle import HolderUnitsAngle
from .holder_units_length import HolderUnitsLength
from .holder_vec_3 import HolderVec3
from .hole_bottom import HoleBottom
from .hole_facts import HoleFacts
from .hole_process import HoleProcess
from .hole_step import HoleStep
from .hole_thread import HoleThread
from .implicit_tool_library import ImplicitToolLibrary
from .implicit_tool_library_ball_endmill import ImplicitToolLibraryBallEndmill
from .implicit_tool_library_ball_endmill_inch import ImplicitToolLibraryBallEndmillInch
from .implicit_tool_library_ball_endmill_metric import ImplicitToolLibraryBallEndmillMetric
from .implicit_tool_library_bull_nose import ImplicitToolLibraryBullNose
from .implicit_tool_library_bull_nose_inch import ImplicitToolLibraryBullNoseInch
from .implicit_tool_library_bull_nose_metric import ImplicitToolLibraryBullNoseMetric
from .implicit_tool_library_chamfer import ImplicitToolLibraryChamfer
from .implicit_tool_library_chamfer_inch import ImplicitToolLibraryChamferInch
from .implicit_tool_library_chamfer_metric import ImplicitToolLibraryChamferMetric
from .implicit_tool_library_corner_rounding import ImplicitToolLibraryCornerRounding
from .implicit_tool_library_corner_rounding_inch import ImplicitToolLibraryCornerRoundingInch
from .implicit_tool_library_corner_rounding_metric import ImplicitToolLibraryCornerRoundingMetric
from .implicit_tool_library_drill import ImplicitToolLibraryDrill
from .implicit_tool_library_drill_inch import ImplicitToolLibraryDrillInch
from .implicit_tool_library_drill_metric import ImplicitToolLibraryDrillMetric
from .implicit_tool_library_face_mill import ImplicitToolLibraryFaceMill
from .implicit_tool_library_face_mill_inch import ImplicitToolLibraryFaceMillInch
from .implicit_tool_library_face_mill_metric import ImplicitToolLibraryFaceMillMetric
from .implicit_tool_library_flat_endmill import ImplicitToolLibraryFlatEndmill
from .implicit_tool_library_flat_endmill_inch import ImplicitToolLibraryFlatEndmillInch
from .implicit_tool_library_flat_endmill_metric import ImplicitToolLibraryFlatEndmillMetric
from .implicit_tool_library_keyseat import ImplicitToolLibraryKeyseat
from .implicit_tool_library_keyseat_inch import ImplicitToolLibraryKeyseatInch
from .implicit_tool_library_keyseat_metric import ImplicitToolLibraryKeyseatMetric
from .implicit_tool_library_kind import ImplicitToolLibraryKind
from .implicit_tool_library_tap import ImplicitToolLibraryTap
from .implicit_tool_library_tap_inch import ImplicitToolLibraryTapInch
from .implicit_tool_library_tap_metric import ImplicitToolLibraryTapMetric
from .insert_tool import InsertTool
from .insert_tool_body import InsertToolBody
from .insert_tool_insert import InsertToolInsert
from .insert_tool_type import InsertToolType
from .job_detail import JobDetail
from .job_detail_bodies_item import JobDetailBodiesItem
from .job_detail_bodies_item_bounding_box import JobDetailBodiesItemBoundingBox
from .job_detail_status import JobDetailStatus
from .job_summary import JobSummary
from .job_summary_status import JobSummaryStatus
from .key_validation_response import KeyValidationResponse
from .key_validation_response_status import KeyValidationResponseStatus
from .list_jobs_response import ListJobsResponse
from .list_jobs_status import ListJobsStatus
from .machining_time_action import MachiningTimeAction
from .machining_time_action_intent import MachiningTimeActionIntent
from .machining_time_response import MachiningTimeResponse
from .machining_time_response_stock import MachiningTimeResponseStock
from .machining_time_setup import MachiningTimeSetup
from .measure_features_request import MeasureFeaturesRequest
from .measure_features_request_features_item import MeasureFeaturesRequestFeaturesItem
from .measure_features_request_features_item_direction import MeasureFeaturesRequestFeaturesItemDirection
from .measure_features_request_features_item_feature_type import MeasureFeaturesRequestFeaturesItemFeatureType
from .measure_features_response import MeasureFeaturesResponse
from .measure_features_response_features_item import MeasureFeaturesResponseFeaturesItem
from .measured_feature import MeasuredFeature
from .measured_feature_refusal import MeasuredFeatureRefusal
from .measured_feature_refusal_kind import MeasuredFeatureRefusalKind
from .measured_feature_state import MeasuredFeatureState
from .measured_feature_tool_frame_type_0 import MeasuredFeatureToolFrameType0
from .measured_features_response import MeasuredFeaturesResponse
from .mounting_axis import MountingAxis
from .no_axis import NoAxis
from .no_axis_kind import NoAxisKind
from .offset_length import OffsetLength
from .open_api_document import OpenApiDocument
from .outline_point import OutlinePoint
from .part_feature import PartFeature
from .part_feature_entry import PartFeatureEntry
from .part_feature_entry_tool_frame_type_0 import PartFeatureEntryToolFrameType0
from .part_features_response import PartFeaturesResponse
from .part_job_request import PartJobRequest
from .part_job_request_done_regions_type_0 import PartJobRequestDoneRegionsType0
from .part_job_request_machine import PartJobRequestMachine
from .part_job_request_material import PartJobRequestMaterial
from .part_job_request_setup_plan_type_0 import PartJobRequestSetupPlanType0
from .part_job_request_setup_plan_type_0_setups_item import PartJobRequestSetupPlanType0SetupsItem
from .part_job_request_setup_plan_type_0_setups_item_orientations_item import (
    PartJobRequestSetupPlanType0SetupsItemOrientationsItem,
)
from .part_job_request_setup_plan_type_0_setups_item_orientations_item_direction import (
    PartJobRequestSetupPlanType0SetupsItemOrientationsItemDirection,
)
from .part_job_request_workholding import PartJobRequestWorkholding
from .part_mesh_job_response import PartMeshJobResponse
from .part_mesh_job_response_status import PartMeshJobResponseStatus
from .part_mesh_response import PartMeshResponse
from .part_response import PartResponse
from .part_response_bounding_box_type_0 import PartResponseBoundingBoxType0
from .pinch_point import PinchPoint
from .pipeline_readiness_problem import PipelineReadinessProblem
from .pipeline_readiness_problem_job_status_type_1 import PipelineReadinessProblemJobStatusType1
from .pipeline_readiness_problem_job_status_type_2_type_1 import PipelineReadinessProblemJobStatusType2Type1
from .pipeline_readiness_problem_job_status_type_3_type_1 import PipelineReadinessProblemJobStatusType3Type1
from .pipeline_readiness_problem_required_step import PipelineReadinessProblemRequiredStep
from .placed_box_stock import PlacedBoxStock
from .placed_box_stock_frame import PlacedBoxStockFrame
from .placed_box_stock_frame_axis import PlacedBoxStockFrameAxis
from .placed_box_stock_frame_location import PlacedBoxStockFrameLocation
from .placed_box_stock_frame_ref_direction import PlacedBoxStockFrameRefDirection
from .placed_box_stock_lower import PlacedBoxStockLower
from .placed_box_stock_mode import PlacedBoxStockMode
from .placed_box_stock_upper import PlacedBoxStockUpper
from .placed_cylinder_stock import PlacedCylinderStock
from .placed_cylinder_stock_axis import PlacedCylinderStockAxis
from .placed_cylinder_stock_mode import PlacedCylinderStockMode
from .placed_cylinder_stock_origin import PlacedCylinderStockOrigin
from .plan_action import PlanAction
from .plan_action_intent import PlanActionIntent
from .plan_action_tool_type_0 import PlanActionToolType0
from .plan_issue import PlanIssue
from .plan_issue_feature import PlanIssueFeature
from .plan_issue_kind import PlanIssueKind
from .plan_issue_summary import PlanIssueSummary
from .plan_issue_summary_kind import PlanIssueSummaryKind
from .plan_list_response import PlanListResponse
from .plan_response import PlanResponse
from .plan_response_done_regions_type_0 import PlanResponseDoneRegionsType0
from .plan_response_level import PlanResponseLevel
from .plan_response_material import PlanResponseMaterial
from .plan_response_setup_plan_type_0 import PlanResponseSetupPlanType0
from .plan_response_setup_plan_type_0_setups_item import PlanResponseSetupPlanType0SetupsItem
from .plan_response_setup_plan_type_0_setups_item_orientations_item import (
    PlanResponseSetupPlanType0SetupsItemOrientationsItem,
)
from .plan_response_setup_plan_type_0_setups_item_orientations_item_direction import (
    PlanResponseSetupPlanType0SetupsItemOrientationsItemDirection,
)
from .plan_response_stock import PlanResponseStock
from .plan_response_tools_type_0 import PlanResponseToolsType0
from .plan_response_workholding import PlanResponseWorkholding
from .plan_setup import PlanSetup
from .plan_setup_machine_type_0 import PlanSetupMachineType0
from .plan_setup_pinch_point import PlanSetupPinchPoint
from .plan_setup_workholding import PlanSetupWorkholding
from .plan_spec import PlanSpec
from .plan_spec_additional_directions_type_0_item import PlanSpecAdditionalDirectionsType0Item
from .plan_spec_region_threading_item import PlanSpecRegionThreadingItem
from .plan_spec_region_threading_item_threading_type_0 import PlanSpecRegionThreadingItemThreadingType0
from .plan_spec_region_threading_item_threading_type_0_process import PlanSpecRegionThreadingItemThreadingType0Process
from .plan_spec_region_threading_item_threading_type_0_spec import PlanSpecRegionThreadingItemThreadingType0Spec
from .plan_spec_region_threading_item_threading_type_0_spec_handedness import (
    PlanSpecRegionThreadingItemThreadingType0SpecHandedness,
)
from .plan_spec_region_threading_item_threading_type_0_spec_side import (
    PlanSpecRegionThreadingItemThreadingType0SpecSide,
)
from .plan_spec_setups_item import PlanSpecSetupsItem
from .plan_spec_setups_item_direction import PlanSpecSetupsItemDirection
from .plan_spec_setups_item_features_item import PlanSpecSetupsItemFeaturesItem
from .plan_spec_setups_item_features_item_direction import PlanSpecSetupsItemFeaturesItemDirection
from .plan_spec_setups_item_features_item_feature_type import PlanSpecSetupsItemFeaturesItemFeatureType
from .plan_spec_setups_item_machine import PlanSpecSetupsItemMachine
from .plan_spec_setups_item_workholding import PlanSpecSetupsItemWorkholding
from .plan_summary import PlanSummary
from .plan_summary_level import PlanSummaryLevel
from .plan_summary_material import PlanSummaryMaterial
from .plan_tool import PlanTool
from .plan_tool_library import PlanToolLibrary
from .plan_tool_source_fusion import PlanToolSourceFusion
from .plan_tool_source_fusion_kind import PlanToolSourceFusionKind
from .plan_tool_source_synthesized import PlanToolSourceSynthesized
from .plan_tool_source_synthesized_kind import PlanToolSourceSynthesizedKind
from .pocket_facts import PocketFacts
from .preset_map import PresetMap
from .problem_details import ProblemDetails
from .profile_facts import ProfileFacts
from .queue_part_job_response import QueuePartJobResponse
from .queue_part_job_response_done_regions_type_0 import QueuePartJobResponseDoneRegionsType0
from .queue_part_job_response_machine_type_0 import QueuePartJobResponseMachineType0
from .queue_part_job_response_material import QueuePartJobResponseMaterial
from .queue_part_job_response_setup_plan_type_0 import QueuePartJobResponseSetupPlanType0
from .queue_part_job_response_setup_plan_type_0_setups_item import QueuePartJobResponseSetupPlanType0SetupsItem
from .queue_part_job_response_setup_plan_type_0_setups_item_orientations_item import (
    QueuePartJobResponseSetupPlanType0SetupsItemOrientationsItem,
)
from .queue_part_job_response_setup_plan_type_0_setups_item_orientations_item_direction import (
    QueuePartJobResponseSetupPlanType0SetupsItemOrientationsItemDirection,
)
from .queue_part_job_response_status import QueuePartJobResponseStatus
from .queue_part_job_response_stock import QueuePartJobResponseStock
from .queue_part_job_response_workholding import QueuePartJobResponseWorkholding
from .reach_curve import ReachCurve
from .region import Region
from .report_units import ReportUnits
from .report_units_angle import ReportUnitsAngle
from .report_units_length import ReportUnitsLength
from .rotating_tool_assembly import RotatingToolAssembly
from .sink_facts import SinkFacts
from .slope_span import SlopeSpan
from .stock_body import StockBody
from .stock_body_shape import StockBodyShape
from .stock_box import StockBox
from .stock_box_frame import StockBoxFrame
from .stock_box_shape import StockBoxShape
from .stock_cylinder import StockCylinder
from .stock_cylinder_shape import StockCylinderShape
from .surface_areas import SurfaceAreas
from .surface_facts import SurfaceFacts
from .thread_handedness import ThreadHandedness
from .thread_process import ThreadProcess
from .thread_side import ThreadSide
from .thread_spec import ThreadSpec
from .threading import Threading
from .tolerance_band import ToleranceBand
from .tool import Tool
from .tool_fit_result import ToolFitResult
from .tool_library_response import ToolLibraryResponse
from .tool_thread import ToolThread
from .tool_thread_tip import ToolThreadTip
from .tool_type import ToolType
from .toolpath_action import ToolpathAction
from .toolpath_action_intent import ToolpathActionIntent
from .toolpath_cam_export import ToolpathCamExport
from .toolpath_setup import ToolpathSetup
from .toolpaths_response import ToolpathsResponse
from .trimmed_feature import TrimmedFeature
from .tslot_facts import TslotFacts
from .turned_axial_hole_facts import TurnedAxialHoleFacts
from .turned_face_facts import TurnedFaceFacts
from .turned_face_groove_facts import TurnedFaceGrooveFacts
from .turned_feature import TurnedFeature
from .turned_feature_type import TurnedFeatureType
from .turned_groove_facts import TurnedGrooveFacts
from .turned_outline_facts import TurnedOutlineFacts
from .turned_thread_facts import TurnedThreadFacts
from .turning_axis import TurningAxis
from .turning_axis_kind import TurningAxisKind
from .turning_below_threshold import TurningBelowThreshold
from .turning_below_threshold_kind import TurningBelowThresholdKind
from .turning_datasheet import TurningDatasheet
from .turning_frame import TurningFrame
from .turning_no_axis import TurningNoAxis
from .turning_no_axis_kind import TurningNoAxisKind
from .turning_not_requested import TurningNotRequested
from .turning_not_requested_kind import TurningNotRequestedKind
from .turning_spin_failed import TurningSpinFailed
from .turning_spin_failed_kind import TurningSpinFailedKind
from .turning_turned import TurningTurned
from .turning_turned_kind import TurningTurnedKind
from .update_file_response import UpdateFileResponse
from .update_file_response_status import UpdateFileResponseStatus
from .update_holder_fill_bays import UpdateHolderFillBays
from .update_holder_flipped import UpdateHolderFlipped
from .update_holder_response import UpdateHolderResponse
from .update_holder_response_status import UpdateHolderResponseStatus
from .update_part_feature_details import UpdatePartFeatureDetails
from .update_part_features_request import UpdatePartFeaturesRequest
from .update_part_features_response import UpdatePartFeaturesResponse
from .update_part_features_response_status import UpdatePartFeaturesResponseStatus
from .update_part_request import UpdatePartRequest
from .update_part_request_directions_item import UpdatePartRequestDirectionsItem
from .update_part_response import UpdatePartResponse
from .update_part_response_status import UpdatePartResponseStatus
from .vec_2 import Vec2
from .vec_3 import Vec3
from .vise_grip import ViseGrip
from .wall_facts import WallFacts

__all__ = (
    "AutomaticFlatBarStock",
    "AutomaticFlatBarStockMode",
    "AutomaticRoundStock",
    "AutomaticRoundStockMode",
    "AxialDirection",
    "AxisSource",
    "BevelFacts",
    "BodyStock",
    "BodyStockMode",
    "BossFacts",
    "BullnoseCurve",
    "CdBounds",
    "CdData",
    "ChamferCurve",
    "ChamferFacts",
    "CircularWallFacts",
    "Collet",
    "Cone",
    "ContourArc",
    "ContourSegment",
    "CreateFilePartsRequest",
    "CreateFilePartsResponse",
    "CreateFilePartsResponsePartsItem",
    "CreateFileResponse",
    "CreateHolderResponse",
    "CreatePartResponse",
    "CreateToolLibraryResponse",
    "DemoSessionRequest",
    "DemoSessionResponse",
    "DirectionZBounds",
    "DovetailFacts",
    "DownloadHolderFusionFormat",
    "DownloadHolderFusionTrim",
    "ExportFusionHolderLibraryTrim",
    "Extension",
    "FaceFacts",
    "FeatureDatasheet",
    "FeatureType",
    "FeedSpeed",
    "FileBody",
    "FileBodyBoundingBox",
    "FileMeshResponse",
    "FileResponse",
    "FileShape",
    "FileShapePlacement",
    "FileShapePlacementPlacement",
    "FileThumbnail",
    "FileThumbnailsResponse",
    "FixedBoxStock",
    "FixedBoxStockDimensions",
    "FixedBoxStockMode",
    "FixedBoxStockPosition",
    "FixedCylinderStock",
    "FixedCylinderStockMode",
    "FixedCylinderStockPosition",
    "FusionToolLibrary",
    "FusionToolLibraryKind",
    "HealthResponse",
    "HealthResponseDb",
    "HealthResponseStatus",
    "Holder",
    "HolderResponse",
    "HolderResponseOptions",
    "HolderResponseTaperFamilyType1",
    "HolderResponseTaperFamilyType2Type1",
    "HolderResponseTaperFamilyType3Type1",
    "HolderUnits",
    "HolderUnitsAngle",
    "HolderUnitsLength",
    "HolderVec3",
    "HoleBottom",
    "HoleFacts",
    "HoleProcess",
    "HoleStep",
    "HoleThread",
    "ImplicitToolLibrary",
    "ImplicitToolLibraryBallEndmill",
    "ImplicitToolLibraryBallEndmillInch",
    "ImplicitToolLibraryBallEndmillMetric",
    "ImplicitToolLibraryBullNose",
    "ImplicitToolLibraryBullNoseInch",
    "ImplicitToolLibraryBullNoseMetric",
    "ImplicitToolLibraryChamfer",
    "ImplicitToolLibraryChamferInch",
    "ImplicitToolLibraryChamferMetric",
    "ImplicitToolLibraryCornerRounding",
    "ImplicitToolLibraryCornerRoundingInch",
    "ImplicitToolLibraryCornerRoundingMetric",
    "ImplicitToolLibraryDrill",
    "ImplicitToolLibraryDrillInch",
    "ImplicitToolLibraryDrillMetric",
    "ImplicitToolLibraryFaceMill",
    "ImplicitToolLibraryFaceMillInch",
    "ImplicitToolLibraryFaceMillMetric",
    "ImplicitToolLibraryFlatEndmill",
    "ImplicitToolLibraryFlatEndmillInch",
    "ImplicitToolLibraryFlatEndmillMetric",
    "ImplicitToolLibraryKeyseat",
    "ImplicitToolLibraryKeyseatInch",
    "ImplicitToolLibraryKeyseatMetric",
    "ImplicitToolLibraryKind",
    "ImplicitToolLibraryTap",
    "ImplicitToolLibraryTapInch",
    "ImplicitToolLibraryTapMetric",
    "InsertTool",
    "InsertToolBody",
    "InsertToolInsert",
    "InsertToolType",
    "JobDetail",
    "JobDetailBodiesItem",
    "JobDetailBodiesItemBoundingBox",
    "JobDetailStatus",
    "JobSummary",
    "JobSummaryStatus",
    "KeyValidationResponse",
    "KeyValidationResponseStatus",
    "ListJobsResponse",
    "ListJobsStatus",
    "MachiningTimeAction",
    "MachiningTimeActionIntent",
    "MachiningTimeResponse",
    "MachiningTimeResponseStock",
    "MachiningTimeSetup",
    "MeasuredFeature",
    "MeasuredFeatureRefusal",
    "MeasuredFeatureRefusalKind",
    "MeasuredFeaturesResponse",
    "MeasuredFeatureState",
    "MeasuredFeatureToolFrameType0",
    "MeasureFeaturesRequest",
    "MeasureFeaturesRequestFeaturesItem",
    "MeasureFeaturesRequestFeaturesItemDirection",
    "MeasureFeaturesRequestFeaturesItemFeatureType",
    "MeasureFeaturesResponse",
    "MeasureFeaturesResponseFeaturesItem",
    "MountingAxis",
    "NoAxis",
    "NoAxisKind",
    "OffsetLength",
    "OpenApiDocument",
    "OutlinePoint",
    "PartFeature",
    "PartFeatureEntry",
    "PartFeatureEntryToolFrameType0",
    "PartFeaturesResponse",
    "PartJobRequest",
    "PartJobRequestDoneRegionsType0",
    "PartJobRequestMachine",
    "PartJobRequestMaterial",
    "PartJobRequestSetupPlanType0",
    "PartJobRequestSetupPlanType0SetupsItem",
    "PartJobRequestSetupPlanType0SetupsItemOrientationsItem",
    "PartJobRequestSetupPlanType0SetupsItemOrientationsItemDirection",
    "PartJobRequestWorkholding",
    "PartMeshJobResponse",
    "PartMeshJobResponseStatus",
    "PartMeshResponse",
    "PartResponse",
    "PartResponseBoundingBoxType0",
    "PinchPoint",
    "PipelineReadinessProblem",
    "PipelineReadinessProblemJobStatusType1",
    "PipelineReadinessProblemJobStatusType2Type1",
    "PipelineReadinessProblemJobStatusType3Type1",
    "PipelineReadinessProblemRequiredStep",
    "PlacedBoxStock",
    "PlacedBoxStockFrame",
    "PlacedBoxStockFrameAxis",
    "PlacedBoxStockFrameLocation",
    "PlacedBoxStockFrameRefDirection",
    "PlacedBoxStockLower",
    "PlacedBoxStockMode",
    "PlacedBoxStockUpper",
    "PlacedCylinderStock",
    "PlacedCylinderStockAxis",
    "PlacedCylinderStockMode",
    "PlacedCylinderStockOrigin",
    "PlanAction",
    "PlanActionIntent",
    "PlanActionToolType0",
    "PlanIssue",
    "PlanIssueFeature",
    "PlanIssueKind",
    "PlanIssueSummary",
    "PlanIssueSummaryKind",
    "PlanListResponse",
    "PlanResponse",
    "PlanResponseDoneRegionsType0",
    "PlanResponseLevel",
    "PlanResponseMaterial",
    "PlanResponseSetupPlanType0",
    "PlanResponseSetupPlanType0SetupsItem",
    "PlanResponseSetupPlanType0SetupsItemOrientationsItem",
    "PlanResponseSetupPlanType0SetupsItemOrientationsItemDirection",
    "PlanResponseStock",
    "PlanResponseToolsType0",
    "PlanResponseWorkholding",
    "PlanSetup",
    "PlanSetupMachineType0",
    "PlanSetupPinchPoint",
    "PlanSetupWorkholding",
    "PlanSpec",
    "PlanSpecAdditionalDirectionsType0Item",
    "PlanSpecRegionThreadingItem",
    "PlanSpecRegionThreadingItemThreadingType0",
    "PlanSpecRegionThreadingItemThreadingType0Process",
    "PlanSpecRegionThreadingItemThreadingType0Spec",
    "PlanSpecRegionThreadingItemThreadingType0SpecHandedness",
    "PlanSpecRegionThreadingItemThreadingType0SpecSide",
    "PlanSpecSetupsItem",
    "PlanSpecSetupsItemDirection",
    "PlanSpecSetupsItemFeaturesItem",
    "PlanSpecSetupsItemFeaturesItemDirection",
    "PlanSpecSetupsItemFeaturesItemFeatureType",
    "PlanSpecSetupsItemMachine",
    "PlanSpecSetupsItemWorkholding",
    "PlanSummary",
    "PlanSummaryLevel",
    "PlanSummaryMaterial",
    "PlanTool",
    "PlanToolLibrary",
    "PlanToolSourceFusion",
    "PlanToolSourceFusionKind",
    "PlanToolSourceSynthesized",
    "PlanToolSourceSynthesizedKind",
    "PocketFacts",
    "PresetMap",
    "ProblemDetails",
    "ProfileFacts",
    "QueuePartJobResponse",
    "QueuePartJobResponseDoneRegionsType0",
    "QueuePartJobResponseMachineType0",
    "QueuePartJobResponseMaterial",
    "QueuePartJobResponseSetupPlanType0",
    "QueuePartJobResponseSetupPlanType0SetupsItem",
    "QueuePartJobResponseSetupPlanType0SetupsItemOrientationsItem",
    "QueuePartJobResponseSetupPlanType0SetupsItemOrientationsItemDirection",
    "QueuePartJobResponseStatus",
    "QueuePartJobResponseStock",
    "QueuePartJobResponseWorkholding",
    "ReachCurve",
    "Region",
    "ReportUnits",
    "ReportUnitsAngle",
    "ReportUnitsLength",
    "RotatingToolAssembly",
    "SinkFacts",
    "SlopeSpan",
    "StockBody",
    "StockBodyShape",
    "StockBox",
    "StockBoxFrame",
    "StockBoxShape",
    "StockCylinder",
    "StockCylinderShape",
    "SurfaceAreas",
    "SurfaceFacts",
    "ThreadHandedness",
    "Threading",
    "ThreadProcess",
    "ThreadSide",
    "ThreadSpec",
    "ToleranceBand",
    "Tool",
    "ToolFitResult",
    "ToolLibraryResponse",
    "ToolpathAction",
    "ToolpathActionIntent",
    "ToolpathCamExport",
    "ToolpathSetup",
    "ToolpathsResponse",
    "ToolThread",
    "ToolThreadTip",
    "ToolType",
    "TrimmedFeature",
    "TslotFacts",
    "TurnedAxialHoleFacts",
    "TurnedFaceFacts",
    "TurnedFaceGrooveFacts",
    "TurnedFeature",
    "TurnedFeatureType",
    "TurnedGrooveFacts",
    "TurnedOutlineFacts",
    "TurnedThreadFacts",
    "TurningAxis",
    "TurningAxisKind",
    "TurningBelowThreshold",
    "TurningBelowThresholdKind",
    "TurningDatasheet",
    "TurningFrame",
    "TurningNoAxis",
    "TurningNoAxisKind",
    "TurningNotRequested",
    "TurningNotRequestedKind",
    "TurningSpinFailed",
    "TurningSpinFailedKind",
    "TurningTurned",
    "TurningTurnedKind",
    "UpdateFileResponse",
    "UpdateFileResponseStatus",
    "UpdateHolderFillBays",
    "UpdateHolderFlipped",
    "UpdateHolderResponse",
    "UpdateHolderResponseStatus",
    "UpdatePartFeatureDetails",
    "UpdatePartFeaturesRequest",
    "UpdatePartFeaturesResponse",
    "UpdatePartFeaturesResponseStatus",
    "UpdatePartRequest",
    "UpdatePartRequestDirectionsItem",
    "UpdatePartResponse",
    "UpdatePartResponseStatus",
    "Vec2",
    "Vec3",
    "ViseGrip",
    "WallFacts",
)
