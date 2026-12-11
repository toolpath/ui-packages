from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar

from attrs import define as _attrs_define
from attrs import field as _attrs_field

if TYPE_CHECKING:
    from ..models.vec_3 import Vec3


T = TypeVar("T", bound="PlanSetupPinchPoint")


@_attrs_define
class PlanSetupPinchPoint:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    A pinch point of a feature a setup leaves unmachined, measured under that setup’s fixture.

        Attributes:
            feature_tag (str): Kernel feature tag (hex) of the feature, one of the setup’s `unmachined` — join to a part
                feature’s `featureTag` (from `GET /v1/parts/{id}`) or to the plan’s `trimmedFeatures`.
            point (Vec3):
            diameter (float): The clearance diameter there, in mm, to the tolerance it was measured at: at the tightest
                place, the feature’s minimum clearance diameter.
    """

    feature_tag: str
    point: Vec3
    diameter: float
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        feature_tag = self.feature_tag

        point = self.point.to_dict()

        diameter = self.diameter

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "featureTag": feature_tag,
                "point": point,
                "diameter": diameter,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.vec_3 import Vec3

        d = dict(src_dict)
        feature_tag = d.pop("featureTag")

        point = Vec3.from_dict(d.pop("point"))

        diameter = d.pop("diameter")

        plan_setup_pinch_point = cls(
            feature_tag=feature_tag,
            point=point,
            diameter=diameter,
        )

        plan_setup_pinch_point.additional_properties = d
        return plan_setup_pinch_point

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
