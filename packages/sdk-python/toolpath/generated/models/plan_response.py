from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast
from uuid import UUID

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..models.plan_response_level import PlanResponseLevel
from ..models.plan_response_material import PlanResponseMaterial
from ..models.plan_response_workholding import PlanResponseWorkholding

if TYPE_CHECKING:
    from ..models.plan_issue import PlanIssue
    from ..models.plan_response_done_regions_type_0 import PlanResponseDoneRegionsType0
    from ..models.plan_response_setup_plan_type_0 import PlanResponseSetupPlanType0
    from ..models.plan_response_stock import PlanResponseStock
    from ..models.plan_response_tools_type_0 import PlanResponseToolsType0
    from ..models.plan_setup import PlanSetup
    from ..models.plan_spec import PlanSpec
    from ..models.plan_tool_library import PlanToolLibrary
    from ..models.trimmed_feature import TrimmedFeature


T = TypeVar("T", bound="PlanResponse")


@_attrs_define
class PlanResponse:
    """
    Attributes:
        part_id (UUID): Identifier of this part.
        plan_id (UUID): Identifier of this plan.
        job_id (UUID): Identifier of the job that produced this plan. A toolpath calculation records itself here as soon
            as it has planned the part, while it cuts; a `toolpathed` plan keeps the job of its last result until a
            recalculation completes. Compare it with the job you queued.
        kernel_version (str): Version of the Toolpath kernel that produced this plan.
        material (PlanResponseMaterial): The material this plan was synthesized for. Its tools’ feeds and speeds — and
            so every machining time here — are the kernel’s for it. `Aluminum` on plans made before it was recorded.
        stock (PlanResponseStock): The saved stock input and the initial geometry the kernel resolved from it.
        workholding (PlanResponseWorkholding): How the plan’s job held the part, which a recalculation that names none
            holds it by. `thinAir` for plans made before Engine API 1.24.0. `vacuumTable` is experimental.
        spoilboard_height (float | None): **Experimental.** Available now and still gaining functionality. It may change
            in breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            The height of the spoilboard the plan’s vacuum table carried, in mm, 0 for none, which a recalculation held on a
            vacuum table that names none keeps. Null under any other workholding.
        tool_libraries (list[PlanToolLibrary]): The Fusion tool libraries the plan’s job read, in the crib’s order. Each
            tool the plan uses names its library and entry in `tools[key].source`. Empty for a crib of implicit libraries
            alone.

            **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
            release; each such change is listed in the release notes, so check them before upgrading.
        tools (None | PlanResponseToolsType0): **Experimental.** Available now and still gaining functionality. It may
            change in breaking ways in a minor API release; each such change is listed in the release notes, so check them
            before upgrading.

            Each tool the plan’s actions use, by its key (an action’s `toolKey`), as `@toolpath/tool-support` models it: a
            Fusion library tool as its library states it, in its holder, with its stickout and tool number, and a tool the
            plan made as the Engine made it, its shaft up to the holder’s nose, its overall length, `guid` and holder not
            known (see `PlanToolSourceSynthesized`). `tools` is the authoritative description of each tool a plan uses: look
            an action’s tool up here by `action.toolKey`. `action.tool` is the kernel’s summary of the tool and is kept for
            backwards compatibility. A library tool’s record can differ from that summary (see `PlanTool.assembly`). A
            Fusion library tool names its library entry in `source`. A tool the Engine could not model is left out. Empty
            for a plan with no actions; null for a plan made before Engine API 1.47.0, and for one whose tools the Engine
            could not record.
        level (PlanResponseLevel): Fidelity of this plan: `planned` (setups and action-specs only) or `toolpathed`
            (toolpaths also calculated — fetch them at /plans/{planId}/toolpaths). A plan is readable at `planned` as soon
            as a calculation has planned the part, while `jobId` names the job cutting it. A `toolpathed` plan keeps its
            last result while it is recalculated. After a failed calculation the plan stays as its last successful run left
            it, or `planned` under the failed job.
        issues (list[PlanIssue]): The plan’s coverage shortfalls — what it leaves uncut, each with its area (mm²). Empty
            when the plan machines everything it owes; gate a quote on this rather than on cut coverage alone.
        setups (list[PlanSetup]): Setups, in machining order.
        setup_plan (None | PlanResponseSetupPlanType0): The plan’s own statement of itself, in the shape a request’s
            `setupPlan` takes: every setup in order, its direction, and the features planned from it. Sent back with the
            same `doneRegions`, tool crib, material and machine, under the same `kernelVersion`, it plans the same on a
            machine that does not tilt its tool. On one that does (`machine.maxTiltDeg`, experimental), every setup and
            feature it states is kept, but the planner may add a setup where that plans better. It is what a caller edits to
            restate the plan. Its tags belong to this plan’s `kernelVersion`. Null for a plan with no setup, for a plan
            whose `planSpec.setups` make more than one group of settings, which a setup plan cannot state, and for plans
            made before it was recorded.
        plan_spec (None | PlanSpec): The plan’s own statement of itself by region index, in the shape a request’s
            `planSpec` takes: the spec it was planned from — a request’s `planSpec`, or its `setupPlan` and `doneRegions` —
            with every choice the plan made stated, every field written out and every feature’s type stated, and a feature’s
            `direction` where it is not its setup’s: one a machine that tilts its tool machines it from (experimental). Sent
            back with the same tool crib, material, machine, stock and workholding, it plans the same on a machine that does
            not tilt its tool. On one that does (`machine.maxTiltDeg`, experimental), every setup and feature it states is
            kept, each feature from the direction stated, but the planner may add a setup where that plans better. A setup
            Toolpath added that tilts further than the last stated setup, as an earlier setup of its planning job does, is
            restated with the `machine` it was planned on, so this spec sent back, or kept by a recalculation after, under
            another `machine` keeps that setup’s. It is what a caller edits to restate the plan. Its regions are those of
            its `preparationId`. Null for plans made before Engine API 1.41.0, and for one whose completed spec is more than
            a request takes. **Experimental.** Available now and still gaining functionality. It may change in breaking ways
            in a minor API release; each such change is listed in the release notes, so check them before upgrading.
        done_regions (None | PlanResponseDoneRegionsType0): The regions this plan was told are already at their final
            surface, and the kernel version they were read under — or null for none. They are left out of `issues`, of
            machining times and of toolpaths: a plan whose `issues` are empty machines everything it owes *except* these,
            which the caller vouched for.
        trimmed_features (list[TrimmedFeature] | None): The features of the part as this plan reads it — after its
            skipped regions, its stated features and the planner trim it — that are not among the part’s features as
            analyzed, whether or not a setup names them. A part feature holding a region the plan skips — a done region, or
            one its stock body already leaves at size — a region of a feature the job’s `setupPlan` or `planSpec` states, or
            one its `planSpec` makes exclusive to a setup of another direction, is read as what is left of it, under a tag
            of its own, which the plan’s `setupPlan`, `featureTags` and `unmachined` may name; so is one the planner trims
            itself, a plan stating nothing included: where two setups would machine one region, one feature keeps it and the
            other is read without it. Each such feature is here, with the part feature it was cut from, and a `setupPlan`
            naming its tag can be sent back. On a machine that tilts its tool (`machine.maxTiltDeg`, experimental), a
            feature of a direction the plan added for a setup to tilt to is here too, cut from no part feature
            (`fromFeatureTag` null), even where a part result made with a `maxTiltDeg` lists it under the same tag. Empty
            where nothing trimmed a feature; null for plans made before Engine API 1.47.0 whose statement named no region,
            and for plans made before Engine API 1.30.0. Also null where the Engine could not read them, when a tag the plan
            names may be listed nowhere.
    """

    part_id: UUID
    plan_id: UUID
    job_id: UUID
    kernel_version: str
    material: PlanResponseMaterial
    stock: PlanResponseStock
    workholding: PlanResponseWorkholding
    spoilboard_height: float | None
    tool_libraries: list[PlanToolLibrary]
    tools: None | PlanResponseToolsType0
    level: PlanResponseLevel
    issues: list[PlanIssue]
    setups: list[PlanSetup]
    setup_plan: None | PlanResponseSetupPlanType0
    plan_spec: None | PlanSpec
    done_regions: None | PlanResponseDoneRegionsType0
    trimmed_features: list[TrimmedFeature] | None
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        from ..models.plan_response_done_regions_type_0 import PlanResponseDoneRegionsType0
        from ..models.plan_response_setup_plan_type_0 import PlanResponseSetupPlanType0
        from ..models.plan_response_tools_type_0 import PlanResponseToolsType0
        from ..models.plan_spec import PlanSpec

        part_id = str(self.part_id)

        plan_id = str(self.plan_id)

        job_id = str(self.job_id)

        kernel_version = self.kernel_version

        material = self.material.value

        stock = self.stock.to_dict()

        workholding = self.workholding.value

        spoilboard_height: float | None
        spoilboard_height = self.spoilboard_height

        tool_libraries = []
        for tool_libraries_item_data in self.tool_libraries:
            tool_libraries_item = tool_libraries_item_data.to_dict()
            tool_libraries.append(tool_libraries_item)

        tools: dict[str, Any] | None
        if isinstance(self.tools, PlanResponseToolsType0):
            tools = self.tools.to_dict()
        else:
            tools = self.tools

        level = self.level.value

        issues = []
        for issues_item_data in self.issues:
            issues_item = issues_item_data.to_dict()
            issues.append(issues_item)

        setups = []
        for setups_item_data in self.setups:
            setups_item = setups_item_data.to_dict()
            setups.append(setups_item)

        setup_plan: dict[str, Any] | None
        if isinstance(self.setup_plan, PlanResponseSetupPlanType0):
            setup_plan = self.setup_plan.to_dict()
        else:
            setup_plan = self.setup_plan

        plan_spec: dict[str, Any] | None
        if isinstance(self.plan_spec, PlanSpec):
            plan_spec = self.plan_spec.to_dict()
        else:
            plan_spec = self.plan_spec

        done_regions: dict[str, Any] | None
        if isinstance(self.done_regions, PlanResponseDoneRegionsType0):
            done_regions = self.done_regions.to_dict()
        else:
            done_regions = self.done_regions

        trimmed_features: list[dict[str, Any]] | None
        if isinstance(self.trimmed_features, list):
            trimmed_features = []
            for trimmed_features_type_0_item_data in self.trimmed_features:
                trimmed_features_type_0_item = trimmed_features_type_0_item_data.to_dict()
                trimmed_features.append(trimmed_features_type_0_item)

        else:
            trimmed_features = self.trimmed_features

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "partId": part_id,
                "planId": plan_id,
                "jobId": job_id,
                "kernelVersion": kernel_version,
                "material": material,
                "stock": stock,
                "workholding": workholding,
                "spoilboardHeight": spoilboard_height,
                "toolLibraries": tool_libraries,
                "tools": tools,
                "level": level,
                "issues": issues,
                "setups": setups,
                "setupPlan": setup_plan,
                "planSpec": plan_spec,
                "doneRegions": done_regions,
                "trimmedFeatures": trimmed_features,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.plan_issue import PlanIssue
        from ..models.plan_response_done_regions_type_0 import PlanResponseDoneRegionsType0
        from ..models.plan_response_setup_plan_type_0 import PlanResponseSetupPlanType0
        from ..models.plan_response_stock import PlanResponseStock
        from ..models.plan_response_tools_type_0 import PlanResponseToolsType0
        from ..models.plan_setup import PlanSetup
        from ..models.plan_spec import PlanSpec
        from ..models.plan_tool_library import PlanToolLibrary
        from ..models.trimmed_feature import TrimmedFeature

        d = dict(src_dict)
        part_id = UUID(d.pop("partId"))

        plan_id = UUID(d.pop("planId"))

        job_id = UUID(d.pop("jobId"))

        kernel_version = d.pop("kernelVersion")

        material = PlanResponseMaterial(d.pop("material"))

        stock = PlanResponseStock.from_dict(d.pop("stock"))

        workholding = PlanResponseWorkholding(d.pop("workholding"))

        def _parse_spoilboard_height(data: object) -> float | None:
            if data is None:
                return data
            return cast(float | None, data)

        spoilboard_height = _parse_spoilboard_height(d.pop("spoilboardHeight"))

        tool_libraries = []
        _tool_libraries = d.pop("toolLibraries")
        for tool_libraries_item_data in _tool_libraries:
            tool_libraries_item = PlanToolLibrary.from_dict(tool_libraries_item_data)

            tool_libraries.append(tool_libraries_item)

        def _parse_tools(data: object) -> None | PlanResponseToolsType0:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                tools_type_0 = PlanResponseToolsType0.from_dict(data)

                return tools_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanResponseToolsType0, data)

        tools = _parse_tools(d.pop("tools"))

        level = PlanResponseLevel(d.pop("level"))

        issues = []
        _issues = d.pop("issues")
        for issues_item_data in _issues:
            issues_item = PlanIssue.from_dict(issues_item_data)

            issues.append(issues_item)

        setups = []
        _setups = d.pop("setups")
        for setups_item_data in _setups:
            setups_item = PlanSetup.from_dict(setups_item_data)

            setups.append(setups_item)

        def _parse_setup_plan(data: object) -> None | PlanResponseSetupPlanType0:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                setup_plan_type_0 = PlanResponseSetupPlanType0.from_dict(data)

                return setup_plan_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanResponseSetupPlanType0, data)

        setup_plan = _parse_setup_plan(d.pop("setupPlan"))

        def _parse_plan_spec(data: object) -> None | PlanSpec:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                plan_spec_type_0 = PlanSpec.from_dict(data)

                return plan_spec_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanSpec, data)

        plan_spec = _parse_plan_spec(d.pop("planSpec"))

        def _parse_done_regions(data: object) -> None | PlanResponseDoneRegionsType0:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                done_regions_type_0 = PlanResponseDoneRegionsType0.from_dict(data)

                return done_regions_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanResponseDoneRegionsType0, data)

        done_regions = _parse_done_regions(d.pop("doneRegions"))

        def _parse_trimmed_features(data: object) -> list[TrimmedFeature] | None:
            if data is None:
                return data
            try:
                if not isinstance(data, list):
                    raise TypeError()
                trimmed_features_type_0 = []
                _trimmed_features_type_0 = data
                for trimmed_features_type_0_item_data in _trimmed_features_type_0:
                    trimmed_features_type_0_item = TrimmedFeature.from_dict(trimmed_features_type_0_item_data)

                    trimmed_features_type_0.append(trimmed_features_type_0_item)

                return trimmed_features_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(list[TrimmedFeature] | None, data)

        trimmed_features = _parse_trimmed_features(d.pop("trimmedFeatures"))

        plan_response = cls(
            part_id=part_id,
            plan_id=plan_id,
            job_id=job_id,
            kernel_version=kernel_version,
            material=material,
            stock=stock,
            workholding=workholding,
            spoilboard_height=spoilboard_height,
            tool_libraries=tool_libraries,
            tools=tools,
            level=level,
            issues=issues,
            setups=setups,
            setup_plan=setup_plan,
            plan_spec=plan_spec,
            done_regions=done_regions,
            trimmed_features=trimmed_features,
        )

        plan_response.additional_properties = d
        return plan_response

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
