from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define

from ..models.plan_spec_setups_item_features_item_feature_type import PlanSpecSetupsItemFeaturesItemFeatureType
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.plan_spec_setups_item_features_item_direction import PlanSpecSetupsItemFeaturesItemDirection


T = TypeVar("T", bound="PlanSpecSetupsItemFeaturesItem")


@_attrs_define
class PlanSpecSetupsItemFeaturesItem:
    """A feature a setup must machine, named by its regions and, to restate one, its type.

    Attributes:
        regions (list[int]): The feature’s regions, as indices into the part’s `regions`, in any order.
        feature_type (PlanSpecSetupsItemFeaturesItemFeatureType | Unset): The type the regions are read as, in the
            snake_case of a part feature’s `featureType`. State it to restate a feature as it is listed — by the part, or by
            a plan’s `planSpec` — since a type can say more than its regions do: a profile’s regions alone read as a wall.
            Leave it out for regions of your own, such as a listed feature’s regions edited, and they are read as the
            narrowest type they make. Regions that are not the type stated fail the job.
        direction (PlanSpecSetupsItemFeaturesItemDirection | Unset): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is listed in the release
            notes, so check them before upgrading.

            The direction the feature is machined from: one of the part’s `candidateDirections`, or one a plan’s `planSpec`
            states for a feature, passed back exactly as served. Omit for the setup’s own, which it must be unless the
            setup’s machine tilts its tool (`machine.maxTiltDeg`) and the setup is not held on a vacuum table: then it may
            be any within that tilt of the setup’s but the opposite, and the setup machines the feature with its tool tilted
            to it. One the setup does not reach fails the job (`refused_plan_spec:`).
    """

    regions: list[int]
    feature_type: PlanSpecSetupsItemFeaturesItemFeatureType | Unset = UNSET
    direction: PlanSpecSetupsItemFeaturesItemDirection | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        regions = self.regions

        feature_type: str | Unset = UNSET
        if not isinstance(self.feature_type, Unset):
            feature_type = self.feature_type.value

        direction: dict[str, Any] | Unset = UNSET
        if not isinstance(self.direction, Unset):
            direction = self.direction.to_dict()

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "regions": regions,
            }
        )
        if feature_type is not UNSET:
            field_dict["featureType"] = feature_type
        if direction is not UNSET:
            field_dict["direction"] = direction

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.plan_spec_setups_item_features_item_direction import PlanSpecSetupsItemFeaturesItemDirection

        d = dict(src_dict)
        regions = cast(list[int], d.pop("regions"))

        _feature_type = d.pop("featureType", UNSET)
        feature_type: PlanSpecSetupsItemFeaturesItemFeatureType | Unset
        if isinstance(_feature_type, Unset):
            feature_type = UNSET
        else:
            feature_type = PlanSpecSetupsItemFeaturesItemFeatureType(_feature_type)

        _direction = d.pop("direction", UNSET)
        direction: PlanSpecSetupsItemFeaturesItemDirection | Unset
        if isinstance(_direction, Unset):
            direction = UNSET
        else:
            direction = PlanSpecSetupsItemFeaturesItemDirection.from_dict(_direction)

        plan_spec_setups_item_features_item = cls(
            regions=regions,
            feature_type=feature_type,
            direction=direction,
        )

        return plan_spec_setups_item_features_item
