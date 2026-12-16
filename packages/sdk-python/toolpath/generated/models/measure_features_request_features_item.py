from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define

from ..models.measure_features_request_features_item_feature_type import MeasureFeaturesRequestFeaturesItemFeatureType
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.measure_features_request_features_item_direction import MeasureFeaturesRequestFeaturesItemDirection


T = TypeVar("T", bound="MeasureFeaturesRequestFeaturesItem")


@_attrs_define
class MeasureFeaturesRequestFeaturesItem:
    """A feature to measure, named by its direction, its regions and, optionally, its type.

    Attributes:
        regions (list[int]): The feature’s regions, as indices into the part’s `regions`, in any order.
        direction (MeasureFeaturesRequestFeaturesItemDirection): The direction the feature is machined from, passed back
            exactly as served: one of the part’s `candidateDirections` or `tiltDirections`, or any other unit vector, which
            the part is analyzed from first.
        feature_type (MeasureFeaturesRequestFeaturesItemFeatureType | Unset): The type the regions are read as, in the
            snake_case of a part feature’s `featureType`. State it to restate a feature as it is listed — by the part, or by
            a plan’s `planSpec` — since a type can say more than its regions do: a profile’s regions alone read as a wall.
            Leave it out for regions of your own, such as a listed feature’s regions edited, and they are read as the
            narrowest type they make. Regions that are not the type stated fail the job.
    """

    regions: list[int]
    direction: MeasureFeaturesRequestFeaturesItemDirection
    feature_type: MeasureFeaturesRequestFeaturesItemFeatureType | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        regions = self.regions

        direction = self.direction.to_dict()

        feature_type: str | Unset = UNSET
        if not isinstance(self.feature_type, Unset):
            feature_type = self.feature_type.value

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "regions": regions,
                "direction": direction,
            }
        )
        if feature_type is not UNSET:
            field_dict["featureType"] = feature_type

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.measure_features_request_features_item_direction import (
            MeasureFeaturesRequestFeaturesItemDirection,
        )

        d = dict(src_dict)
        regions = cast(list[int], d.pop("regions"))

        direction = MeasureFeaturesRequestFeaturesItemDirection.from_dict(d.pop("direction"))

        _feature_type = d.pop("featureType", UNSET)
        feature_type: MeasureFeaturesRequestFeaturesItemFeatureType | Unset
        if isinstance(_feature_type, Unset):
            feature_type = UNSET
        else:
            feature_type = MeasureFeaturesRequestFeaturesItemFeatureType(_feature_type)

        measure_features_request_features_item = cls(
            regions=regions,
            direction=direction,
            feature_type=feature_type,
        )

        return measure_features_request_features_item
