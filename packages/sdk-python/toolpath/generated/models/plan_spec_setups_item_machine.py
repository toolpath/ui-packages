from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define

from ..types import UNSET, Unset

T = TypeVar("T", bound="PlanSpecSetupsItemMachine")


@_attrs_define
class PlanSpecSetupsItemMachine:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    The machine this setup runs on, as the request’s `machine`. Omit to take the request’s, else the plan’s on a
    recalculation, else the default. Consecutive setups whose settings all match form a group. Adjacent groups are
    planned together, balancing work across their setups, unless a change of tool crib, fallback tools or the machine’s
    `maxRpm`, or a direction stated again, starts a new planning job, planned in order over what the setups before it
    leave. Setups Toolpath adds take the last stated setup’s settings, but tilt as far as any setup of their planning
    job does. A stated setup with nothing to machine is left out of the plan.

        Attributes:
            name (str | Unset):
            max_rpm (int | Unset):
            tool_change_seconds (float | Unset):
            max_tilt_deg (float | Unset): **Experimental.** Available now and still gaining functionality. It may change in
                breaking ways in a minor API release; each such change is listed in the release notes, so check them before
                upgrading.

                How far the machine tilts its tool away from the direction a setup is set up along, in degrees, 0 to 180: 3+2
                machining, as a trunnion or a tilting head gives. Above 0, each setup also machines the part’s directions within
                this of its own, never the opposite one, with the tool held still at that tilt. Not on a vacuum table, where
                every setup machines along its own direction alone. What is planned for a tilting machine may change from one
                release to the next. Omit for 0: every setup machines along its own direction alone.
    """

    name: str | Unset = UNSET
    max_rpm: int | Unset = UNSET
    tool_change_seconds: float | Unset = UNSET
    max_tilt_deg: float | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        name = self.name

        max_rpm = self.max_rpm

        tool_change_seconds = self.tool_change_seconds

        max_tilt_deg = self.max_tilt_deg

        field_dict: dict[str, Any] = {}

        field_dict.update({})
        if name is not UNSET:
            field_dict["name"] = name
        if max_rpm is not UNSET:
            field_dict["maxRpm"] = max_rpm
        if tool_change_seconds is not UNSET:
            field_dict["toolChangeSeconds"] = tool_change_seconds
        if max_tilt_deg is not UNSET:
            field_dict["maxTiltDeg"] = max_tilt_deg

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        name = d.pop("name", UNSET)

        max_rpm = d.pop("maxRpm", UNSET)

        tool_change_seconds = d.pop("toolChangeSeconds", UNSET)

        max_tilt_deg = d.pop("maxTiltDeg", UNSET)

        plan_spec_setups_item_machine = cls(
            name=name,
            max_rpm=max_rpm,
            tool_change_seconds=tool_change_seconds,
            max_tilt_deg=max_tilt_deg,
        )

        return plan_spec_setups_item_machine
