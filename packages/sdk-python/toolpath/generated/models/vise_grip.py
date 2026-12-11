from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define

T = TypeVar("T", bound="ViseGrip")


@_attrs_define
class ViseGrip:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    How far a synthetic vise’s jaws reach up whatever they close on, stock or part, in mm.

        Attributes:
            min_ (float): How far the jaws reach up at the least, in mm, over 0.
            max_ (float): How far they may be raised to reach up, in mm, no less than `min`.
    """

    min_: float
    max_: float

    def to_dict(self) -> dict[str, Any]:
        min_ = self.min_

        max_ = self.max_

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "min": min_,
                "max": max_,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        min_ = d.pop("min")

        max_ = d.pop("max")

        vise_grip = cls(
            min_=min_,
            max_=max_,
        )

        return vise_grip
