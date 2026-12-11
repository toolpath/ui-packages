from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define

from ..models.plan_spec_setups_item_workholding import PlanSpecSetupsItemWorkholding
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.fusion_tool_library import FusionToolLibrary
    from ..models.implicit_tool_library import ImplicitToolLibrary
    from ..models.plan_spec_setups_item_direction import PlanSpecSetupsItemDirection
    from ..models.plan_spec_setups_item_features_item import PlanSpecSetupsItemFeaturesItem
    from ..models.plan_spec_setups_item_machine import PlanSpecSetupsItemMachine
    from ..models.vise_grip import ViseGrip


T = TypeVar("T", bound="PlanSpecSetupsItem")


@_attrs_define
class PlanSpecSetupsItem:
    """
    Attributes:
        direction (PlanSpecSetupsItemDirection): The direction the part is set up along, which the setup machines from
            with its tool straight: one of the part’s `candidateDirections`, passed back exactly as served. On a machine
            that tilts its tool (`machine.maxTiltDeg`, experimental), the setup also machines directions within that tilt of
            it.
        exclusive_regions (list[int] | Unset): Regions no other setup may machine. That is all they say: they do not
            make this setup machine them, and one no feature of the setup’s direction, or of one it tilts its tool to, holds
            is refused, since the setup cannot reach it. A region the plan skips — in `skippedRegions`, or left at size by
            the job’s stock body — is the exception: it stays skipped, and naming it here changes nothing. A feature of
            another direction holding one is planned as what is left of it. Omit for none.
        features (list[PlanSpecSetupsItemFeaturesItem] | Unset): Features the setup must machine, whether or not a tool
            cuts them: a floor, not a ceiling, so the setup machines what else it can. Omit for none.
        machine (PlanSpecSetupsItemMachine | Unset): **Experimental.** Available now and still gaining functionality. It
            may change in breaking ways in a minor API release; each such change is listed in the release notes, so check
            them before upgrading.

            The machine this setup runs on, as the request’s `machine`. Omit to take the request’s, else the plan’s on a
            recalculation, else the default. Consecutive setups whose settings all match form a group. Adjacent groups are
            planned together, balancing work across their setups, unless a change of tool crib, fallback tools or the
            machine’s `maxRpm`, or a direction stated again, starts a new planning job, planned in order over what the
            setups before it leave. Setups Toolpath adds take the last stated setup’s settings, but tilt as far as any setup
            of their planning job does. A stated setup with nothing to machine is left out of the plan.
        tool_crib (list[FusionToolLibrary | ImplicitToolLibrary] | Unset): **Experimental.** Available now and still
            gaining functionality. It may change in breaking ways in a minor API release; each such change is listed in the
            release notes, so check them before upgrading.

            The tool crib this setup’s tools come from, as the request’s `toolCrib`. The request’s cribs name at most 16
            Fusion libraries in all. Omit to take the request’s, else the plan’s on a recalculation, else the default.
            Consecutive setups whose settings all match form a group. Adjacent groups are planned together, balancing work
            across their setups, unless a change of tool crib, fallback tools or the machine’s `maxRpm`, or a direction
            stated again, starts a new planning job, planned in order over what the setups before it leave. Setups Toolpath
            adds take the last stated setup’s settings, but tilt as far as any setup of their planning job does. A stated
            setup with nothing to machine is left out of the plan.
        fallback_tools (bool | Unset): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            Whether this setup plans what its crib cannot with fallback tools, as the request’s `fallbackTools`. Omit to
            take the request’s, else false: a recalculation does not keep the plan’s. Consecutive setups whose settings all
            match form a group. Adjacent groups are planned together, balancing work across their setups, unless a change of
            tool crib, fallback tools or the machine’s `maxRpm`, or a direction stated again, starts a new planning job,
            planned in order over what the setups before it leave. Setups Toolpath adds take the last stated setup’s
            settings, but tilt as far as any setup of their planning job does. A stated setup with nothing to machine is
            left out of the plan.
        workholding (PlanSpecSetupsItemWorkholding | Unset): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is listed in the release
            notes, so check them before upgrading.

            How this setup holds the part, as the request’s `workholding`. Omit to take the request’s, else the plan’s on a
            recalculation, else the default. Consecutive setups whose settings all match form a group. Adjacent groups are
            planned together, balancing work across their setups, unless a change of tool crib, fallback tools or the
            machine’s `maxRpm`, or a direction stated again, starts a new planning job, planned in order over what the
            setups before it leave. Setups Toolpath adds take the last stated setup’s settings, but tilt as far as any setup
            of their planning job does. A stated setup with nothing to machine is left out of the plan.
        spoilboard_height (float | Unset): **Experimental.** Available now and still gaining functionality. It may
            change in breaking ways in a minor API release; each such change is listed in the release notes, so check them
            before upgrading.

            The height of this setup’s vacuum table’s spoilboard, in mm. Only with a setup held on a `vacuumTable`;
            otherwise refused (`spoilboard_without_vacuum_table`). Omit to take the request’s where the request is held on
            one too, else none (0).
        vise_grip (ViseGrip | Unset): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            How far a synthetic vise’s jaws reach up whatever they close on, stock or part, in mm.
    """

    direction: PlanSpecSetupsItemDirection
    exclusive_regions: list[int] | Unset = UNSET
    features: list[PlanSpecSetupsItemFeaturesItem] | Unset = UNSET
    machine: PlanSpecSetupsItemMachine | Unset = UNSET
    tool_crib: list[FusionToolLibrary | ImplicitToolLibrary] | Unset = UNSET
    fallback_tools: bool | Unset = UNSET
    workholding: PlanSpecSetupsItemWorkholding | Unset = UNSET
    spoilboard_height: float | Unset = UNSET
    vise_grip: ViseGrip | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        from ..models.implicit_tool_library import ImplicitToolLibrary

        direction = self.direction.to_dict()

        exclusive_regions: list[int] | Unset = UNSET
        if not isinstance(self.exclusive_regions, Unset):
            exclusive_regions = self.exclusive_regions

        features: list[dict[str, Any]] | Unset = UNSET
        if not isinstance(self.features, Unset):
            features = []
            for features_item_data in self.features:
                features_item = features_item_data.to_dict()
                features.append(features_item)

        machine: dict[str, Any] | Unset = UNSET
        if not isinstance(self.machine, Unset):
            machine = self.machine.to_dict()

        tool_crib: list[dict[str, Any]] | Unset = UNSET
        if not isinstance(self.tool_crib, Unset):
            tool_crib = []
            for tool_crib_item_data in self.tool_crib:
                tool_crib_item: dict[str, Any]
                if isinstance(tool_crib_item_data, ImplicitToolLibrary):
                    tool_crib_item = tool_crib_item_data.to_dict()
                else:
                    tool_crib_item = tool_crib_item_data.to_dict()

                tool_crib.append(tool_crib_item)

        fallback_tools = self.fallback_tools

        workholding: str | Unset = UNSET
        if not isinstance(self.workholding, Unset):
            workholding = self.workholding.value

        spoilboard_height = self.spoilboard_height

        vise_grip: dict[str, Any] | Unset = UNSET
        if not isinstance(self.vise_grip, Unset):
            vise_grip = self.vise_grip.to_dict()

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "direction": direction,
            }
        )
        if exclusive_regions is not UNSET:
            field_dict["exclusiveRegions"] = exclusive_regions
        if features is not UNSET:
            field_dict["features"] = features
        if machine is not UNSET:
            field_dict["machine"] = machine
        if tool_crib is not UNSET:
            field_dict["toolCrib"] = tool_crib
        if fallback_tools is not UNSET:
            field_dict["fallbackTools"] = fallback_tools
        if workholding is not UNSET:
            field_dict["workholding"] = workholding
        if spoilboard_height is not UNSET:
            field_dict["spoilboardHeight"] = spoilboard_height
        if vise_grip is not UNSET:
            field_dict["viseGrip"] = vise_grip

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.fusion_tool_library import FusionToolLibrary
        from ..models.implicit_tool_library import ImplicitToolLibrary
        from ..models.plan_spec_setups_item_direction import PlanSpecSetupsItemDirection
        from ..models.plan_spec_setups_item_features_item import PlanSpecSetupsItemFeaturesItem
        from ..models.plan_spec_setups_item_machine import PlanSpecSetupsItemMachine
        from ..models.vise_grip import ViseGrip

        d = dict(src_dict)
        direction = PlanSpecSetupsItemDirection.from_dict(d.pop("direction"))

        exclusive_regions = cast(list[int], d.pop("exclusiveRegions", UNSET))

        _features = d.pop("features", UNSET)
        features: list[PlanSpecSetupsItemFeaturesItem] | Unset = UNSET
        if _features is not UNSET:
            features = []
            for features_item_data in _features:
                features_item = PlanSpecSetupsItemFeaturesItem.from_dict(features_item_data)

                features.append(features_item)

        _machine = d.pop("machine", UNSET)
        machine: PlanSpecSetupsItemMachine | Unset
        if isinstance(_machine, Unset):
            machine = UNSET
        else:
            machine = PlanSpecSetupsItemMachine.from_dict(_machine)

        _tool_crib = d.pop("toolCrib", UNSET)
        tool_crib: list[FusionToolLibrary | ImplicitToolLibrary] | Unset = UNSET
        if _tool_crib is not UNSET:
            tool_crib = []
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

        fallback_tools = d.pop("fallbackTools", UNSET)

        _workholding = d.pop("workholding", UNSET)
        workholding: PlanSpecSetupsItemWorkholding | Unset
        if isinstance(_workholding, Unset):
            workholding = UNSET
        else:
            workholding = PlanSpecSetupsItemWorkholding(_workholding)

        spoilboard_height = d.pop("spoilboardHeight", UNSET)

        _vise_grip = d.pop("viseGrip", UNSET)
        vise_grip: ViseGrip | Unset
        if isinstance(_vise_grip, Unset):
            vise_grip = UNSET
        else:
            vise_grip = ViseGrip.from_dict(_vise_grip)

        plan_spec_setups_item = cls(
            direction=direction,
            exclusive_regions=exclusive_regions,
            features=features,
            machine=machine,
            tool_crib=tool_crib,
            fallback_tools=fallback_tools,
            workholding=workholding,
            spoilboard_height=spoilboard_height,
            vise_grip=vise_grip,
        )

        return plan_spec_setups_item
