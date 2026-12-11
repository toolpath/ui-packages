from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define

T = TypeVar("T", bound="PlanSpecSetupsItemDirection")


@_attrs_define
class PlanSpecSetupsItemDirection:
    """The direction the part is set up along, which the setup machines from with its tool straight: one of the part’s
    `candidateDirections`, passed back exactly as served. On a machine that tilts its tool (`machine.maxTiltDeg`,
    experimental), the setup also machines directions within that tilt of it.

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

        plan_spec_setups_item_direction = cls(
            x=x,
            y=y,
            z=z,
        )

        return plan_spec_setups_item_direction
