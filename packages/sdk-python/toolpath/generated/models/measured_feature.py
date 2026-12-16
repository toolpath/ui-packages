from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast
from uuid import UUID

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..models.measured_feature_state import MeasuredFeatureState
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.contour_arc import ContourArc
    from ..models.contour_segment import ContourSegment
    from ..models.feature_datasheet import FeatureDatasheet
    from ..models.measured_feature_refusal import MeasuredFeatureRefusal
    from ..models.measured_feature_tool_frame_type_0 import MeasuredFeatureToolFrameType0


T = TypeVar("T", bound="MeasuredFeature")


@_attrs_define
class MeasuredFeature:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    A feature measured on its own, and where its measuring stands.

        Attributes:
            id (UUID): Identifier of the measured feature.
            spec_key (str): The feature’s identity as stated, in its part’s region space: a hash of its direction, its
                regions in any order, and its stated type or none. The same statement answers the same measured feature.
            state (MeasuredFeatureState): `pending` until its job lands; then `measured`, with a datasheet, or `refused`,
                where the kernel refused the feature or it would not measure.
            feature_tag (None | str): Kernel feature tag of what the statement built, in lowercase hexadecimal, or null
                while pending and where the kernel refused the statement (a `refusal` other than `Unmeasured`, whose feature was
                built).
            refusal (MeasuredFeatureRefusal | None): Why a `refused` feature has no datasheet, null otherwise. `kind` is the
                kernel’s verdict: `RefusedType` (its regions are not the type stated, `detail` saying why), `WithheldRegions`
                (`regions` the part withholds from its direction), `ReadsAsNothing` (no type stated, and its regions read as no
                feature), `UnpreparedDirection` (the part could not be read from its direction), `PreparationMismatch` (the part
                was prepared otherwise when measured, by another kernel release, say: state it again), `Unmeasured` (built, but
                it would not measure: `code` and `detail` say why), `InvalidArgument` (the kernel refused it as an argument,
                `detail` saying why), or `Unresolved` (the kernel refused it without a verdict on it, or, with the `code`
                `fallback_budget_spent`, its job ran out of time before reaching it: state it again). One stated again keeps its
                refusal until its new job lands.
            datasheet (FeatureDatasheet | None): Generated machining detail, or null unless `state` is `measured`.
            contours (list[list[ContourArc | ContourSegment]] | None | Unset): The feature’s plan-view outline, returned
                with `include=contours`, as a part feature’s is; null unless `state` is `measured`.
            wall_contours (list[list[ContourArc | ContourSegment]] | None | Unset): An open pocket’s walls, returned with
                `include=contours`, as a part feature’s are; null where `contours` is.
            tool_frame (MeasuredFeatureToolFrameType0 | None | Unset): The tool frame the contours are in, returned with
                `include=contours`; null where `contours` is.
    """

    id: UUID
    spec_key: str
    state: MeasuredFeatureState
    feature_tag: None | str
    refusal: MeasuredFeatureRefusal | None
    datasheet: FeatureDatasheet | None
    contours: list[list[ContourArc | ContourSegment]] | None | Unset = UNSET
    wall_contours: list[list[ContourArc | ContourSegment]] | None | Unset = UNSET
    tool_frame: MeasuredFeatureToolFrameType0 | None | Unset = UNSET
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        from ..models.contour_segment import ContourSegment
        from ..models.feature_datasheet import FeatureDatasheet
        from ..models.measured_feature_refusal import MeasuredFeatureRefusal
        from ..models.measured_feature_tool_frame_type_0 import MeasuredFeatureToolFrameType0

        id = str(self.id)

        spec_key = self.spec_key

        state = self.state.value

        feature_tag: None | str
        feature_tag = self.feature_tag

        refusal: dict[str, Any] | None
        if isinstance(self.refusal, MeasuredFeatureRefusal):
            refusal = self.refusal.to_dict()
        else:
            refusal = self.refusal

        datasheet: dict[str, Any] | None
        if isinstance(self.datasheet, FeatureDatasheet):
            datasheet = self.datasheet.to_dict()
        else:
            datasheet = self.datasheet

        contours: list[list[dict[str, Any]]] | None | Unset
        if isinstance(self.contours, Unset):
            contours = UNSET
        elif isinstance(self.contours, list):
            contours = []
            for contours_type_0_item_data in self.contours:
                contours_type_0_item = []
                for contours_type_0_item_item_data in contours_type_0_item_data:
                    contours_type_0_item_item: dict[str, Any]
                    if isinstance(contours_type_0_item_item_data, ContourSegment):
                        contours_type_0_item_item = contours_type_0_item_item_data.to_dict()
                    else:
                        contours_type_0_item_item = contours_type_0_item_item_data.to_dict()

                    contours_type_0_item.append(contours_type_0_item_item)

                contours.append(contours_type_0_item)

        else:
            contours = self.contours

        wall_contours: list[list[dict[str, Any]]] | None | Unset
        if isinstance(self.wall_contours, Unset):
            wall_contours = UNSET
        elif isinstance(self.wall_contours, list):
            wall_contours = []
            for wall_contours_type_0_item_data in self.wall_contours:
                wall_contours_type_0_item = []
                for wall_contours_type_0_item_item_data in wall_contours_type_0_item_data:
                    wall_contours_type_0_item_item: dict[str, Any]
                    if isinstance(wall_contours_type_0_item_item_data, ContourSegment):
                        wall_contours_type_0_item_item = wall_contours_type_0_item_item_data.to_dict()
                    else:
                        wall_contours_type_0_item_item = wall_contours_type_0_item_item_data.to_dict()

                    wall_contours_type_0_item.append(wall_contours_type_0_item_item)

                wall_contours.append(wall_contours_type_0_item)

        else:
            wall_contours = self.wall_contours

        tool_frame: dict[str, Any] | None | Unset
        if isinstance(self.tool_frame, Unset):
            tool_frame = UNSET
        elif isinstance(self.tool_frame, MeasuredFeatureToolFrameType0):
            tool_frame = self.tool_frame.to_dict()
        else:
            tool_frame = self.tool_frame

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "id": id,
                "specKey": spec_key,
                "state": state,
                "featureTag": feature_tag,
                "refusal": refusal,
                "datasheet": datasheet,
            }
        )
        if contours is not UNSET:
            field_dict["contours"] = contours
        if wall_contours is not UNSET:
            field_dict["wallContours"] = wall_contours
        if tool_frame is not UNSET:
            field_dict["toolFrame"] = tool_frame

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.contour_arc import ContourArc
        from ..models.contour_segment import ContourSegment
        from ..models.feature_datasheet import FeatureDatasheet
        from ..models.measured_feature_refusal import MeasuredFeatureRefusal
        from ..models.measured_feature_tool_frame_type_0 import MeasuredFeatureToolFrameType0

        d = dict(src_dict)
        id = UUID(d.pop("id"))

        spec_key = d.pop("specKey")

        state = MeasuredFeatureState(d.pop("state"))

        def _parse_feature_tag(data: object) -> None | str:
            if data is None:
                return data
            return cast(None | str, data)

        feature_tag = _parse_feature_tag(d.pop("featureTag"))

        def _parse_refusal(data: object) -> MeasuredFeatureRefusal | None:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                refusal_type_0 = MeasuredFeatureRefusal.from_dict(data)

                return refusal_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(MeasuredFeatureRefusal | None, data)

        refusal = _parse_refusal(d.pop("refusal"))

        def _parse_datasheet(data: object) -> FeatureDatasheet | None:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                datasheet_type_0 = FeatureDatasheet.from_dict(data)

                return datasheet_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(FeatureDatasheet | None, data)

        datasheet = _parse_datasheet(d.pop("datasheet"))

        def _parse_contours(data: object) -> list[list[ContourArc | ContourSegment]] | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, list):
                    raise TypeError()
                contours_type_0 = []
                _contours_type_0 = data
                for contours_type_0_item_data in _contours_type_0:
                    contours_type_0_item = []
                    _contours_type_0_item = contours_type_0_item_data
                    for contours_type_0_item_item_data in _contours_type_0_item:

                        def _parse_contours_type_0_item_item(data: object) -> ContourArc | ContourSegment:
                            try:
                                if not isinstance(data, dict):
                                    raise TypeError()
                                componentsschemas_contour_curve_type_0 = ContourSegment.from_dict(data)

                                return componentsschemas_contour_curve_type_0
                            except (TypeError, ValueError, AttributeError, KeyError):
                                pass
                            if not isinstance(data, dict):
                                raise TypeError()
                            componentsschemas_contour_curve_type_1 = ContourArc.from_dict(data)

                            return componentsschemas_contour_curve_type_1

                        contours_type_0_item_item = _parse_contours_type_0_item_item(contours_type_0_item_item_data)

                        contours_type_0_item.append(contours_type_0_item_item)

                    contours_type_0.append(contours_type_0_item)

                return contours_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(list[list[ContourArc | ContourSegment]] | None | Unset, data)

        contours = _parse_contours(d.pop("contours", UNSET))

        def _parse_wall_contours(data: object) -> list[list[ContourArc | ContourSegment]] | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, list):
                    raise TypeError()
                wall_contours_type_0 = []
                _wall_contours_type_0 = data
                for wall_contours_type_0_item_data in _wall_contours_type_0:
                    wall_contours_type_0_item = []
                    _wall_contours_type_0_item = wall_contours_type_0_item_data
                    for wall_contours_type_0_item_item_data in _wall_contours_type_0_item:

                        def _parse_wall_contours_type_0_item_item(data: object) -> ContourArc | ContourSegment:
                            try:
                                if not isinstance(data, dict):
                                    raise TypeError()
                                componentsschemas_contour_curve_type_0 = ContourSegment.from_dict(data)

                                return componentsschemas_contour_curve_type_0
                            except (TypeError, ValueError, AttributeError, KeyError):
                                pass
                            if not isinstance(data, dict):
                                raise TypeError()
                            componentsschemas_contour_curve_type_1 = ContourArc.from_dict(data)

                            return componentsschemas_contour_curve_type_1

                        wall_contours_type_0_item_item = _parse_wall_contours_type_0_item_item(
                            wall_contours_type_0_item_item_data
                        )

                        wall_contours_type_0_item.append(wall_contours_type_0_item_item)

                    wall_contours_type_0.append(wall_contours_type_0_item)

                return wall_contours_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(list[list[ContourArc | ContourSegment]] | None | Unset, data)

        wall_contours = _parse_wall_contours(d.pop("wallContours", UNSET))

        def _parse_tool_frame(data: object) -> MeasuredFeatureToolFrameType0 | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                tool_frame_type_0 = MeasuredFeatureToolFrameType0.from_dict(data)

                return tool_frame_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(MeasuredFeatureToolFrameType0 | None | Unset, data)

        tool_frame = _parse_tool_frame(d.pop("toolFrame", UNSET))

        measured_feature = cls(
            id=id,
            spec_key=spec_key,
            state=state,
            feature_tag=feature_tag,
            refusal=refusal,
            datasheet=datasheet,
            contours=contours,
            wall_contours=wall_contours,
            tool_frame=tool_frame,
        )

        measured_feature.additional_properties = d
        return measured_feature

    @property
    def additional_keys(self) -> list[str]:
        return list(self.additional_properties.keys())

    def __getitem__(self, key: str) -> Any:
        return self.additional_properties[key]

    def __setitem__(self, key: str, value: Any) -> None:
        self.additional_properties[key] = value

    def __delitem__(self, key: str) -> None:
        del self.additional_properties[key]

    def __contains__(self, key: str) -> bool:
        return key in self.additional_properties
