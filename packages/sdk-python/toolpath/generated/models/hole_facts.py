from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, Literal, TypeVar, cast

from attrs import define as _attrs_define

from ..models.hole_process import HoleProcess
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.cd_data import CdData
    from ..models.threading import Threading
    from ..models.vec_3 import Vec3


T = TypeVar("T", bound="HoleFacts")


@_attrs_define
class HoleFacts:
    """A hole's facts.

    Attributes:
        kind (Literal['Hole']): Discriminant of a `FeatureFacts`; always `'Hole'` here.
        diameter (float): What the hole is actually drilled to, in mm: its `modeledDiameter` for a plain hole,
            and its thread's tap drill for a threaded one.
        full_cone_deg (float): Full apex angle of the cone at the hole bottom, degrees; 180 for a flat bottom.
        is_counterbore (bool): Whether this hole is a counterbore: a blind hole with a flat floor, pierced at its center
            by one narrower hole on its axis. The narrower hole below is not one.
        hole_process (HoleProcess): How the user wants a hole machined.
        cd (CdData): Clearance-diameter bounds per tolerance regime, plus the flags derived with them.
        max_drill_diameter (float): Largest drill diameter that leaves the hole within its permitted oversize, in mm.
        max_endmill_diameter (float): Largest end-mill diameter that can machine the hole, in mm.
        fillet_radius (float): Radius of the blend at the hole bottom, in mm; zero when sharp.
        fillet_height (float): Height of the bottom blend, in mm; zero when sharp.
        max_spot_diameter (float | None): Deprecated: the largest spot-drill diameter that reaches the hole without
            collision. Nothing ever computed it, so it has always read `null`, and tp-kernel 0.16.0 removed it. Removed in
            the next API major.
        modeled_diameter (float | Unset): The hole’s diameter as modeled, in mm: its wall’s, which a thread stated over
            it in a plan spec’s `regionThreading` is judged against. A modeled thread cut out of the hole on import leaves
            its wall at the thread’s minor diameter.
        threading (Threading | Unset): A thread a hole or stud is to receive, and how it is to be cut.
        min_drill_diameter (float | Unset): Smallest drill diameter that leaves the hole within its permitted undersize,
            in mm.
        min_drill_full_cone_deg (float | Unset): Smallest drill included cone angle permitted to finish this hole's
            bottom, in degrees.
        max_drill_full_cone_deg (float | Unset): Largest drill included cone angle permitted to finish this hole's
            bottom, in degrees.
        top_center (Vec3 | Unset):
    """

    kind: Literal["Hole"]
    diameter: float
    full_cone_deg: float
    is_counterbore: bool
    hole_process: HoleProcess
    cd: CdData
    max_drill_diameter: float
    max_endmill_diameter: float
    fillet_radius: float
    fillet_height: float
    max_spot_diameter: float | None
    modeled_diameter: float | Unset = UNSET
    threading: Threading | Unset = UNSET
    min_drill_diameter: float | Unset = UNSET
    min_drill_full_cone_deg: float | Unset = UNSET
    max_drill_full_cone_deg: float | Unset = UNSET
    top_center: Vec3 | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        kind = self.kind

        diameter = self.diameter

        full_cone_deg = self.full_cone_deg

        is_counterbore = self.is_counterbore

        hole_process = self.hole_process.value

        cd = self.cd.to_dict()

        max_drill_diameter = self.max_drill_diameter

        max_endmill_diameter = self.max_endmill_diameter

        fillet_radius = self.fillet_radius

        fillet_height = self.fillet_height

        max_spot_diameter: float | None
        max_spot_diameter = self.max_spot_diameter

        modeled_diameter = self.modeled_diameter

        threading: dict[str, Any] | Unset = UNSET
        if not isinstance(self.threading, Unset):
            threading = self.threading.to_dict()

        min_drill_diameter = self.min_drill_diameter

        min_drill_full_cone_deg = self.min_drill_full_cone_deg

        max_drill_full_cone_deg = self.max_drill_full_cone_deg

        top_center: dict[str, Any] | Unset = UNSET
        if not isinstance(self.top_center, Unset):
            top_center = self.top_center.to_dict()

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "kind": kind,
                "diameter": diameter,
                "fullConeDeg": full_cone_deg,
                "isCounterbore": is_counterbore,
                "holeProcess": hole_process,
                "cd": cd,
                "maxDrillDiameter": max_drill_diameter,
                "maxEndmillDiameter": max_endmill_diameter,
                "filletRadius": fillet_radius,
                "filletHeight": fillet_height,
                "maxSpotDiameter": max_spot_diameter,
            }
        )
        if modeled_diameter is not UNSET:
            field_dict["modeledDiameter"] = modeled_diameter
        if threading is not UNSET:
            field_dict["threading"] = threading
        if min_drill_diameter is not UNSET:
            field_dict["minDrillDiameter"] = min_drill_diameter
        if min_drill_full_cone_deg is not UNSET:
            field_dict["minDrillFullConeDeg"] = min_drill_full_cone_deg
        if max_drill_full_cone_deg is not UNSET:
            field_dict["maxDrillFullConeDeg"] = max_drill_full_cone_deg
        if top_center is not UNSET:
            field_dict["topCenter"] = top_center

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.cd_data import CdData
        from ..models.threading import Threading
        from ..models.vec_3 import Vec3

        d = dict(src_dict)
        kind = cast(Literal["Hole"], d.pop("kind"))
        if kind != "Hole":
            raise ValueError(f"kind must match const 'Hole', got '{kind}'")

        diameter = d.pop("diameter")

        full_cone_deg = d.pop("fullConeDeg")

        is_counterbore = d.pop("isCounterbore")

        hole_process = HoleProcess(d.pop("holeProcess"))

        cd = CdData.from_dict(d.pop("cd"))

        max_drill_diameter = d.pop("maxDrillDiameter")

        max_endmill_diameter = d.pop("maxEndmillDiameter")

        fillet_radius = d.pop("filletRadius")

        fillet_height = d.pop("filletHeight")

        def _parse_max_spot_diameter(data: object) -> float | None:
            if data is None:
                return data
            return cast(float | None, data)

        max_spot_diameter = _parse_max_spot_diameter(d.pop("maxSpotDiameter"))

        modeled_diameter = d.pop("modeledDiameter", UNSET)

        _threading = d.pop("threading", UNSET)
        threading: Threading | Unset
        if isinstance(_threading, Unset):
            threading = UNSET
        else:
            threading = Threading.from_dict(_threading)

        min_drill_diameter = d.pop("minDrillDiameter", UNSET)

        min_drill_full_cone_deg = d.pop("minDrillFullConeDeg", UNSET)

        max_drill_full_cone_deg = d.pop("maxDrillFullConeDeg", UNSET)

        _top_center = d.pop("topCenter", UNSET)
        top_center: Vec3 | Unset
        if isinstance(_top_center, Unset):
            top_center = UNSET
        else:
            top_center = Vec3.from_dict(_top_center)

        hole_facts = cls(
            kind=kind,
            diameter=diameter,
            full_cone_deg=full_cone_deg,
            is_counterbore=is_counterbore,
            hole_process=hole_process,
            cd=cd,
            max_drill_diameter=max_drill_diameter,
            max_endmill_diameter=max_endmill_diameter,
            fillet_radius=fillet_radius,
            fillet_height=fillet_height,
            max_spot_diameter=max_spot_diameter,
            modeled_diameter=modeled_diameter,
            threading=threading,
            min_drill_diameter=min_drill_diameter,
            min_drill_full_cone_deg=min_drill_full_cone_deg,
            max_drill_full_cone_deg=max_drill_full_cone_deg,
            top_center=top_center,
        )

        return hole_facts
