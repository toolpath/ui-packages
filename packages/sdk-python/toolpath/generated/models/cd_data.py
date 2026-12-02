from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar

from attrs import define as _attrs_define

from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.cd_bounds import CdBounds


T = TypeVar("T", bound="CdData")


@_attrs_define
class CdData:
    """Clearance-diameter bounds per tolerance regime, plus the flags derived with them.

    Attributes:
        ignore (CdBounds): How wide a tool a feature admits — two upper bounds, differing in how much of the
            feature the tool has to reach. `min` is the largest tool that reaches every part of the
            feature, `max` the largest that fits somewhere; `min <= max`, an absent bound counting as
            unbounded, so `min` is absent only where `max` is. Both bounds are absent where nothing
            encloses the feature, as for a facing pass. Both are zero where no tool fits, and
            wherever `CdData.measurementFailed` is set.
        deviate (CdBounds): How wide a tool a feature admits — two upper bounds, differing in how much of the
            feature the tool has to reach. `min` is the largest tool that reaches every part of the
            feature, `max` the largest that fits somewhere; `min <= max`, an absent bound counting as
            unbounded, so `min` is absent only where `max` is. Both bounds are absent where nothing
            encloses the feature, as for a facing pass. Both are zero where no tool fits, and
            wherever `CdData.measurementFailed` is set.
        effective_adaptive (CdBounds): How wide a tool a feature admits — two upper bounds, differing in how much of the
            feature the tool has to reach. `min` is the largest tool that reaches every part of the
            feature, `max` the largest that fits somewhere; `min <= max`, an absent bound counting as
            unbounded, so `min` is absent only where `max` is. Both bounds are absent where nothing
            encloses the feature, as for a facing pass. Both are zero where no tool fits, and
            wherever `CdData.measurementFailed` is set.
        limit (CdBounds | Unset): How wide a tool a feature admits — two upper bounds, differing in how much of the
            feature the tool has to reach. `min` is the largest tool that reaches every part of the
            feature, `max` the largest that fits somewhere; `min <= max`, an absent bound counting as
            unbounded, so `min` is absent only where `max` is. Both bounds are absent where nothing
            encloses the feature, as for a facing pass. Both are zero where no tool fits, and
            wherever `CdData.measurementFailed` is set.
        terminal_corner_radius (float | Unset): The corner radius a terminal tool must not exceed, in mm, but for a ball
            on a surface,
            which may carry up to half of `limit`'s minimum where that is wider than `ignore`'s;
            absent where no corner radius is too large. On a surface that is where nothing bounds a
            ball; on every other kind, where no blend calls for a corner.
        measurement_failed (bool | Unset): The clearance measurement was owed and failed, so every regime reads zero and
            no tool
            is offered on its strength. Never set on a hole, whose clearance is written down rather
            than measured, or on a facing pass, which owes none. A three-dimensional surface sets it
            when its tool fit could not be attempted. On a chamfer it is the surface
            half's: the tools that follow the bevel as a surface are refused, and a cone riding the
            bevel, which the bevel bounds, is still offered and planned.
    """

    ignore: CdBounds
    deviate: CdBounds
    effective_adaptive: CdBounds
    limit: CdBounds | Unset = UNSET
    terminal_corner_radius: float | Unset = UNSET
    measurement_failed: bool | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        ignore = self.ignore.to_dict()

        deviate = self.deviate.to_dict()

        effective_adaptive = self.effective_adaptive.to_dict()

        limit: dict[str, Any] | Unset = UNSET
        if not isinstance(self.limit, Unset):
            limit = self.limit.to_dict()

        terminal_corner_radius = self.terminal_corner_radius

        measurement_failed = self.measurement_failed

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "ignore": ignore,
                "deviate": deviate,
                "effectiveAdaptive": effective_adaptive,
            }
        )
        if limit is not UNSET:
            field_dict["limit"] = limit
        if terminal_corner_radius is not UNSET:
            field_dict["terminalCornerRadius"] = terminal_corner_radius
        if measurement_failed is not UNSET:
            field_dict["measurementFailed"] = measurement_failed

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.cd_bounds import CdBounds

        d = dict(src_dict)
        ignore = CdBounds.from_dict(d.pop("ignore"))

        deviate = CdBounds.from_dict(d.pop("deviate"))

        effective_adaptive = CdBounds.from_dict(d.pop("effectiveAdaptive"))

        _limit = d.pop("limit", UNSET)
        limit: CdBounds | Unset
        if isinstance(_limit, Unset):
            limit = UNSET
        else:
            limit = CdBounds.from_dict(_limit)

        terminal_corner_radius = d.pop("terminalCornerRadius", UNSET)

        measurement_failed = d.pop("measurementFailed", UNSET)

        cd_data = cls(
            ignore=ignore,
            deviate=deviate,
            effective_adaptive=effective_adaptive,
            limit=limit,
            terminal_corner_radius=terminal_corner_radius,
            measurement_failed=measurement_failed,
        )

        return cd_data
