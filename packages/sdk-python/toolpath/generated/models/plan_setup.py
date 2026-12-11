from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..models.plan_setup_workholding import PlanSetupWorkholding
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.fusion_tool_library import FusionToolLibrary
    from ..models.implicit_tool_library import ImplicitToolLibrary
    from ..models.plan_action import PlanAction
    from ..models.plan_setup_machine_type_0 import PlanSetupMachineType0
    from ..models.plan_setup_pinch_point import PlanSetupPinchPoint
    from ..models.vec_3 import Vec3
    from ..models.vise_grip import ViseGrip


T = TypeVar("T", bound="PlanSetup")


@_attrs_define
class PlanSetup:
    """
    Attributes:
        idx (int): Position of this item in machining order.
        direction (None | Vec3): The direction the part is set up along, which the setup machines from with its tool
            straight (its tool axis on a machine that does not tilt its tool), or null when none is exposed. On a machine
            that tilts its tool (`machine.maxTiltDeg`, experimental), the setup also machines features of other directions
            within that tilt, with the tool tilted to each.
        machine (None | PlanSetupMachineType0): **Experimental.** Available now and still gaining functionality. It may
            change in breaking ways in a minor API release; each such change is listed in the release notes, so check them
            before upgrading.

            The machine the setup was planned on, or null for none. Its stated setup’s, else the request’s that made the
            plan (on a recalculation stating none, the plan’s), else the default; a setup Toolpath added takes the last
            stated setup’s. Where the plan did not record how each setup was planned (a plan made before Engine API 1.53.0,
            say), the plan’s own.
        tool_crib (list[FusionToolLibrary | ImplicitToolLibrary]): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is listed in the release
            notes, so check them before upgrading.

            The tool crib the setup’s tools came from. Its stated setup’s, else the request’s that made the plan (on a
            recalculation stating none, the plan’s), else the default; a setup Toolpath added takes the last stated setup’s.
            Where the plan did not record how each setup was planned (a plan made before Engine API 1.53.0, say), the plan’s
            own.
        workholding (PlanSetupWorkholding): **Experimental.** Available now and still gaining functionality. It may
            change in breaking ways in a minor API release; each such change is listed in the release notes, so check them
            before upgrading.

            How the setup held the part. Its stated setup’s, else the request’s that made the plan (on a recalculation
            stating none, the plan’s), else the default; a setup Toolpath added takes the last stated setup’s. Where the
            plan did not record how each setup was planned (a plan made before Engine API 1.53.0, say), the plan’s own.
        spoilboard_height (float | None): **Experimental.** Available now and still gaining functionality. It may change
            in breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            The height of the spoilboard under the setup’s vacuum table, in mm, 0 for none; null under any other
            workholding. Its stated setup’s, else the request’s that made the plan (on a recalculation stating none, the
            plan’s), else the default; a setup Toolpath added takes the last stated setup’s. Where the plan did not record
            how each setup was planned (a plan made before Engine API 1.53.0, say), the plan’s own.
        vise_grip (None | ViseGrip): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            How far the setup’s vise’s jaws reached up what they closed on, in mm; null under any other workholding. Its
            stated setup’s, else the request’s that made the plan, else the default, 3 to 10 mm — a recalculation keeps its
            kept plan spec’s setups’ own, but not the request’s; a setup Toolpath added takes the last stated setup’s. The
            default in a vise where the plan did not record how each setup was planned (a plan made before Engine API
            1.53.0, say).
        actions (list[PlanAction]): Action-specs, in machining order.
        unmachined (list[str]): Feature tags (hex) this setup was meant to machine that its passes leave short: a
            feature no pass cuts, or one roughed but owed its finish, such as a hole drilled under size where no stocked
            drill lands in its tolerance. Empty when the setup machines everything assigned.
        pinch_points (list[PlanSetupPinchPoint]): **Experimental.** Available now and still gaining functionality. It
            may change in breaking ways in a minor API release; each such change is listed in the release notes, so check
            them before upgrading.

            The pinch points of the features this setup leaves unmachined (`unmachined`), as the setup measured them, under
            its fixture: where each is at its tightest, in part coordinates, mm, with the clearance there. A feature can
            have several, or none. Empty when there are none, and for plans made before Engine API 1.53.0.
        stated_setup (int | Unset): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            The stated setup this setup was planned from, by its index in the `planSpec.setups` of the request that made the
            plan (or the plan spec a recalculation kept). Absent on a setup Toolpath added, and where the plan did not
            record it (a plan made before Engine API 1.53.0, say).
        fallback_tools (bool | Unset): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            Whether the setup planned what its crib cannot with fallback tools: its stated setup’s, else the request’s that
            made the plan, else false — a recalculation does not keep the plan’s; a setup Toolpath added takes the last
            stated setup’s. Absent where the plan did not record it (a plan made before Engine API 1.53.0, say).
    """

    idx: int
    direction: None | Vec3
    machine: None | PlanSetupMachineType0
    tool_crib: list[FusionToolLibrary | ImplicitToolLibrary]
    workholding: PlanSetupWorkholding
    spoilboard_height: float | None
    vise_grip: None | ViseGrip
    actions: list[PlanAction]
    unmachined: list[str]
    pinch_points: list[PlanSetupPinchPoint]
    stated_setup: int | Unset = UNSET
    fallback_tools: bool | Unset = UNSET
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        from ..models.implicit_tool_library import ImplicitToolLibrary
        from ..models.plan_setup_machine_type_0 import PlanSetupMachineType0
        from ..models.vec_3 import Vec3
        from ..models.vise_grip import ViseGrip

        idx = self.idx

        direction: dict[str, Any] | None
        if isinstance(self.direction, Vec3):
            direction = self.direction.to_dict()
        else:
            direction = self.direction

        machine: dict[str, Any] | None
        if isinstance(self.machine, PlanSetupMachineType0):
            machine = self.machine.to_dict()
        else:
            machine = self.machine

        tool_crib = []
        for tool_crib_item_data in self.tool_crib:
            tool_crib_item: dict[str, Any]
            if isinstance(tool_crib_item_data, ImplicitToolLibrary):
                tool_crib_item = tool_crib_item_data.to_dict()
            else:
                tool_crib_item = tool_crib_item_data.to_dict()

            tool_crib.append(tool_crib_item)

        workholding = self.workholding.value

        spoilboard_height: float | None
        spoilboard_height = self.spoilboard_height

        vise_grip: dict[str, Any] | None
        if isinstance(self.vise_grip, ViseGrip):
            vise_grip = self.vise_grip.to_dict()
        else:
            vise_grip = self.vise_grip

        actions = []
        for actions_item_data in self.actions:
            actions_item = actions_item_data.to_dict()
            actions.append(actions_item)

        unmachined = self.unmachined

        pinch_points = []
        for pinch_points_item_data in self.pinch_points:
            pinch_points_item = pinch_points_item_data.to_dict()
            pinch_points.append(pinch_points_item)

        stated_setup = self.stated_setup

        fallback_tools = self.fallback_tools

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "idx": idx,
                "direction": direction,
                "machine": machine,
                "toolCrib": tool_crib,
                "workholding": workholding,
                "spoilboardHeight": spoilboard_height,
                "viseGrip": vise_grip,
                "actions": actions,
                "unmachined": unmachined,
                "pinchPoints": pinch_points,
            }
        )
        if stated_setup is not UNSET:
            field_dict["statedSetup"] = stated_setup
        if fallback_tools is not UNSET:
            field_dict["fallbackTools"] = fallback_tools

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.fusion_tool_library import FusionToolLibrary
        from ..models.implicit_tool_library import ImplicitToolLibrary
        from ..models.plan_action import PlanAction
        from ..models.plan_setup_machine_type_0 import PlanSetupMachineType0
        from ..models.plan_setup_pinch_point import PlanSetupPinchPoint
        from ..models.vec_3 import Vec3
        from ..models.vise_grip import ViseGrip

        d = dict(src_dict)
        idx = d.pop("idx")

        def _parse_direction(data: object) -> None | Vec3:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                direction_type_0 = Vec3.from_dict(data)

                return direction_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | Vec3, data)

        direction = _parse_direction(d.pop("direction"))

        def _parse_machine(data: object) -> None | PlanSetupMachineType0:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                machine_type_0 = PlanSetupMachineType0.from_dict(data)

                return machine_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanSetupMachineType0, data)

        machine = _parse_machine(d.pop("machine"))

        tool_crib = []
        _tool_crib = d.pop("toolCrib")
        for tool_crib_item_data in _tool_crib:

            def _parse_tool_crib_item(data: object) -> FusionToolLibrary | ImplicitToolLibrary:
                try:
                    if not isinstance(data, dict):
                        raise TypeError()
                    tool_crib_item_type_0 = ImplicitToolLibrary.from_dict(data)

                    return tool_crib_item_type_0
                except (TypeError, ValueError, AttributeError, KeyError):
                    pass
                if not isinstance(data, dict):
                    raise TypeError()
                tool_crib_item_type_1 = FusionToolLibrary.from_dict(data)

                return tool_crib_item_type_1

            tool_crib_item = _parse_tool_crib_item(tool_crib_item_data)

            tool_crib.append(tool_crib_item)

        workholding = PlanSetupWorkholding(d.pop("workholding"))

        def _parse_spoilboard_height(data: object) -> float | None:
            if data is None:
                return data
            return cast(float | None, data)

        spoilboard_height = _parse_spoilboard_height(d.pop("spoilboardHeight"))

        def _parse_vise_grip(data: object) -> None | ViseGrip:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                vise_grip_type_0 = ViseGrip.from_dict(data)

                return vise_grip_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | ViseGrip, data)

        vise_grip = _parse_vise_grip(d.pop("viseGrip"))

        actions = []
        _actions = d.pop("actions")
        for actions_item_data in _actions:
            actions_item = PlanAction.from_dict(actions_item_data)

            actions.append(actions_item)

        unmachined = cast(list[str], d.pop("unmachined"))

        pinch_points = []
        _pinch_points = d.pop("pinchPoints")
        for pinch_points_item_data in _pinch_points:
            pinch_points_item = PlanSetupPinchPoint.from_dict(pinch_points_item_data)

            pinch_points.append(pinch_points_item)

        stated_setup = d.pop("statedSetup", UNSET)

        fallback_tools = d.pop("fallbackTools", UNSET)

        plan_setup = cls(
            idx=idx,
            direction=direction,
            machine=machine,
            tool_crib=tool_crib,
            workholding=workholding,
            spoilboard_height=spoilboard_height,
            vise_grip=vise_grip,
            actions=actions,
            unmachined=unmachined,
            pinch_points=pinch_points,
            stated_setup=stated_setup,
            fallback_tools=fallback_tools,
        )

        plan_setup.additional_properties = d
        return plan_setup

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
