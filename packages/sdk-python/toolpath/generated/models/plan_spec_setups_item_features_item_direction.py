from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define

T = TypeVar("T", bound="PlanSpecSetupsItemFeaturesItemDirection")


@_attrs_define
class PlanSpecSetupsItemFeaturesItemDirection:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    The direction the feature is machined from: one of the part’s `candidateDirections`, or one a plan’s `planSpec`
    states for a feature, passed back exactly as served. Omit for the setup’s own, which it must be unless the setup’s
    machine tilts its tool (`machine.maxTiltDeg`) and the setup is not held on a vacuum table: then it may be any within
    that tilt of the setup’s but the opposite, and the setup machines the feature with its tool tilted to it. One the
    setup does not reach fails the job (`refused_plan_spec:`).

        Attributes:
            x (float):
            y (float):
            z (float):
    """

    x: float
    y: float
    z: float

    def to_dict(self) -> dict[str, Any]:
        x = self.x

        y = self.y

        z = self.z

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "x": x,
                "y": y,
                "z": z,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        x = d.pop("x")

        y = d.pop("y")

        z = d.pop("z")

        plan_spec_setups_item_features_item_direction = cls(
            x=x,
            y=y,
            z=z,
        )

        return plan_spec_setups_item_features_item_direction
