from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar

from attrs import define as _attrs_define

from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.update_part_request_directions_item import UpdatePartRequestDirectionsItem


T = TypeVar("T", bound="UpdatePartRequest")


@_attrs_define
class UpdatePartRequest:
    """
    Attributes:
        directions (list[UpdatePartRequestDirectionsItem] | Unset): Directions to analyze the part from beyond those the
            directions analysis chose — usually ones from the part’s `discoveredDirections`, passed back exactly as served,
            though any vector within 0.0001 of unit length is taken and normalized. They are added to the part for good:
            this analysis and every later one, and every plan and toolpath calculation, analyze the part from them too, so a
            `setupPlan` or a `planSpec` can state a setup in one and name its features. Each follows the part’s
            `candidateDirections` in the order added, and every feature the part had keeps its `featureTag`. A direction
            within 0.1° of one the part has adds nothing, and nor does one whose analysis fails; either is missing from the
            result’s `candidateDirections`. One within 0.1° of the exact opposite of a direction the part has is added as
            that exact opposite: read it back off `candidateDirections` rather than matching the direction sent. A part
            takes at most 12 added directions in all, and there is no removing one. Omit to analyze the part from the
            directions it has. Example: [{'x': 1, 'y': 0, 'z': 0}].
        max_tilt_deg (float | Unset): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            How far a machine the part may be machined on tilts its tool, in degrees, 0 to 180, as a plan’s
            `machine.maxTiltDeg` states it: the analysis also lists the features of the directions such a machine would tilt
            to from the part’s `candidateDirections` (the result’s `tiltDirections`), so a `planSpec` can state one with
            that `direction`. Kept on the part like `directions`: every later analysis reads them too until a request sets
            another tilt, and 0 sets none. Omit to keep the part’s. The list is not trimmed for any setup: a feature a setup
            would stand the part on is still listed, and stated in a plan it is planned as stated. Such a feature has no
            datasheet yet. Tilt directions are not added directions and do not count toward the 12, and the analysis is
            metered as one, as without a tilt.
    """

    directions: list[UpdatePartRequestDirectionsItem] | Unset = UNSET
    max_tilt_deg: float | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        directions: list[dict[str, Any]] | Unset = UNSET
        if not isinstance(self.directions, Unset):
            directions = []
            for directions_item_data in self.directions:
                directions_item = directions_item_data.to_dict()
                directions.append(directions_item)

        max_tilt_deg = self.max_tilt_deg

        field_dict: dict[str, Any] = {}

        field_dict.update({})
        if directions is not UNSET:
            field_dict["directions"] = directions
        if max_tilt_deg is not UNSET:
            field_dict["maxTiltDeg"] = max_tilt_deg

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.update_part_request_directions_item import UpdatePartRequestDirectionsItem

        d = dict(src_dict)
        _directions = d.pop("directions", UNSET)
        directions: list[UpdatePartRequestDirectionsItem] | Unset = UNSET
        if _directions is not UNSET:
            directions = []
            for directions_item_data in _directions:
                directions_item = UpdatePartRequestDirectionsItem.from_dict(directions_item_data)

                directions.append(directions_item)

        max_tilt_deg = d.pop("maxTiltDeg", UNSET)

        update_part_request = cls(
            directions=directions,
            max_tilt_deg=max_tilt_deg,
        )

        return update_part_request
