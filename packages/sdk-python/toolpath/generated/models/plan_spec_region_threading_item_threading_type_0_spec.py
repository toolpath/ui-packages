from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define

from ..models.plan_spec_region_threading_item_threading_type_0_spec_handedness import (
    PlanSpecRegionThreadingItemThreadingType0SpecHandedness,
)
from ..models.plan_spec_region_threading_item_threading_type_0_spec_side import (
    PlanSpecRegionThreadingItemThreadingType0SpecSide,
)
from ..types import UNSET, Unset

T = TypeVar("T", bound="PlanSpecRegionThreadingItemThreadingType0Spec")


@_attrs_define
class PlanSpecRegionThreadingItemThreadingType0Spec:
    """The thread’s dimensions.

    Attributes:
        basic_diameter (float): Nominal major diameter of the thread, in mm.
        thread_pitch (float): Distance between thread crests, in mm.
        min_minor_diameter (float): Smallest allowed minor diameter, in mm.
        max_minor_diameter (float): Largest allowed minor diameter, in mm.
        min_major_diameter (float): Smallest allowed major diameter, in mm.
        thread_percentage (float): How much of the theoretical thread depth is formed, as a percentage, above 0 and at
            most 100: how far below the major diameter a hole is drilled before its thread is cut.
        side (PlanSpecRegionThreadingItemThreadingType0SpecSide | Unset): Which side of the thread the part is:
            `Internal`, a hole, or `External`, a stud. Absent, internal.
        max_major_diameter (float | Unset): Largest allowed major diameter, in mm; absent, `minMajorDiameter`.
        handedness (PlanSpecRegionThreadingItemThreadingType0SpecHandedness | Unset): Which way the thread turns;
            absent, right-hand.
        thread_profile_deg (float | Unset): The included angle between the thread’s flanks, in degrees, strictly between
            0 and 180; absent, 60.
        thread_taper_deg (float | Unset): The half angle between the thread’s pitch cone and its axis, in degrees, at
            least 0 and below 90; absent, 0, a straight thread.
    """

    basic_diameter: float
    thread_pitch: float
    min_minor_diameter: float
    max_minor_diameter: float
    min_major_diameter: float
    thread_percentage: float
    side: PlanSpecRegionThreadingItemThreadingType0SpecSide | Unset = UNSET
    max_major_diameter: float | Unset = UNSET
    handedness: PlanSpecRegionThreadingItemThreadingType0SpecHandedness | Unset = UNSET
    thread_profile_deg: float | Unset = UNSET
    thread_taper_deg: float | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        basic_diameter = self.basic_diameter

        thread_pitch = self.thread_pitch

        min_minor_diameter = self.min_minor_diameter

        max_minor_diameter = self.max_minor_diameter

        min_major_diameter = self.min_major_diameter

        thread_percentage = self.thread_percentage

        side: str | Unset = UNSET
        if not isinstance(self.side, Unset):
            side = self.side.value

        max_major_diameter = self.max_major_diameter

        handedness: str | Unset = UNSET
        if not isinstance(self.handedness, Unset):
            handedness = self.handedness.value

        thread_profile_deg = self.thread_profile_deg

        thread_taper_deg = self.thread_taper_deg

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "basicDiameter": basic_diameter,
                "threadPitch": thread_pitch,
                "minMinorDiameter": min_minor_diameter,
                "maxMinorDiameter": max_minor_diameter,
                "minMajorDiameter": min_major_diameter,
                "threadPercentage": thread_percentage,
            }
        )
        if side is not UNSET:
            field_dict["side"] = side
        if max_major_diameter is not UNSET:
            field_dict["maxMajorDiameter"] = max_major_diameter
        if handedness is not UNSET:
            field_dict["handedness"] = handedness
        if thread_profile_deg is not UNSET:
            field_dict["threadProfileDeg"] = thread_profile_deg
        if thread_taper_deg is not UNSET:
            field_dict["threadTaperDeg"] = thread_taper_deg

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        basic_diameter = d.pop("basicDiameter")

        thread_pitch = d.pop("threadPitch")

        min_minor_diameter = d.pop("minMinorDiameter")

        max_minor_diameter = d.pop("maxMinorDiameter")

        min_major_diameter = d.pop("minMajorDiameter")

        thread_percentage = d.pop("threadPercentage")

        _side = d.pop("side", UNSET)
        side: PlanSpecRegionThreadingItemThreadingType0SpecSide | Unset
        if isinstance(_side, Unset):
            side = UNSET
        else:
            side = PlanSpecRegionThreadingItemThreadingType0SpecSide(_side)

        max_major_diameter = d.pop("maxMajorDiameter", UNSET)

        _handedness = d.pop("handedness", UNSET)
        handedness: PlanSpecRegionThreadingItemThreadingType0SpecHandedness | Unset
        if isinstance(_handedness, Unset):
            handedness = UNSET
        else:
            handedness = PlanSpecRegionThreadingItemThreadingType0SpecHandedness(_handedness)

        thread_profile_deg = d.pop("threadProfileDeg", UNSET)

        thread_taper_deg = d.pop("threadTaperDeg", UNSET)

        plan_spec_region_threading_item_threading_type_0_spec = cls(
            basic_diameter=basic_diameter,
            thread_pitch=thread_pitch,
            min_minor_diameter=min_minor_diameter,
            max_minor_diameter=max_minor_diameter,
            min_major_diameter=min_major_diameter,
            thread_percentage=thread_percentage,
            side=side,
            max_major_diameter=max_major_diameter,
            handedness=handedness,
            thread_profile_deg=thread_profile_deg,
            thread_taper_deg=thread_taper_deg,
        )

        return plan_spec_region_threading_item_threading_type_0_spec
