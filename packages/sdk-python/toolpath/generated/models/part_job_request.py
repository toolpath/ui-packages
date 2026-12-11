from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define

from ..models.part_job_request_material import PartJobRequestMaterial
from ..models.part_job_request_workholding import PartJobRequestWorkholding
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.automatic_flat_bar_stock import AutomaticFlatBarStock
    from ..models.automatic_round_stock import AutomaticRoundStock
    from ..models.body_stock import BodyStock
    from ..models.fixed_box_stock import FixedBoxStock
    from ..models.fixed_cylinder_stock import FixedCylinderStock
    from ..models.fusion_tool_library import FusionToolLibrary
    from ..models.implicit_tool_library import ImplicitToolLibrary
    from ..models.part_job_request_done_regions_type_0 import PartJobRequestDoneRegionsType0
    from ..models.part_job_request_machine import PartJobRequestMachine
    from ..models.part_job_request_setup_plan_type_0 import PartJobRequestSetupPlanType0
    from ..models.placed_box_stock import PlacedBoxStock
    from ..models.placed_cylinder_stock import PlacedCylinderStock
    from ..models.plan_spec import PlanSpec
    from ..models.vise_grip import ViseGrip


T = TypeVar("T", bound="PartJobRequest")


@_attrs_define
class PartJobRequest:
    """
    Attributes:
        material (PartJobRequestMaterial | Unset): The material to synthesize tools and machining times for. Omit for
            aluminium, the default. Example: LowCarbonSteel.
        tool_crib (list[FusionToolLibrary | ImplicitToolLibrary] | Unset): Where tools come from: a tool crib of one to
            sixteen tool libraries, in priority order — each pass of the plan uses the first library with a tool for it.
            Each library has a `kind`: `implicit`, a library whose tools are synthesized from settings, or `fusion`
            (experimental), a shop’s own Fusion tool library uploaded with **Upload a tool library**, named by
            `toolLibraryId` and read under its `presets` map; each tool the plan uses from it names its entry
            (`tools[key].source`). An implicit library has an optional `name` (a label) and enables tool families (faceMill,
            flatEndmill, bullNose, ballEndmill, drill, chamfer, keyseat, tap, cornerRounding), and each family has its own
            settings for inch-sized tools and for metric ones — a face mill diameter, diameter ranges and a maximum length-
            over-diameter, in millimetres; any setting left out takes its default. A family left out is not made, and
            planning falls back where it can: without drills, holes are milled; without a face mill, facing uses a flat
            endmill; without chamfer mills, bevels are followed by a bullnose, then a ball. Endmill `minDiameter` is a hard
            minimum. Inch drills are the fractional, number and letter series, and metric drills the metric series; a
            library enabling both makes the nearest stocked size of either, one drill per hole, unless its two blocks state
            different `maxLengthOverDiameter`, when each system's drills are made separately. A drill block that states no
            `maxDiameter` stocks its whole series, to 4 1/4" and 57 mm. Corner-rounding diameters are the whole cutter.
            `tap` is every tool that cuts a thread — cutting and forming taps, and thread mills — each made only for a
            threaded hole or stud of the process its thread names, a tap at a standard thread size. A stud’s thread is
            milled, so with `tap` off every stud is planned without its thread. A thread with no tool for it is planned
            without its thread, which is reported owed. Omit for one implicit library with every family inch-sized at its
            defaults, corner rounders off, and drills in both systems with `maxDiameter` stated at 50.8 (2") and 50 — a
            part's units are not known before it is uploaded, so a hole takes the nearest stocked drill of either. Example:
            [{'kind': 'implicit', 'name': 'Inch endmills, drills in both', 'flatEndmill': {'enabled': True, 'inch':
            {'enabled': True, 'minDiameter': 3.175, 'maxDiameter': 19.05}}, 'drill': {'enabled': True, 'inch': {'enabled':
            True, 'maxDiameter': 50.8}, 'metric': {'enabled': True, 'maxDiameter': 50}}}].
        machine (PartJobRequestMachine | Unset): The machine the part is quoted on: `name`, `maxRpm` (the spindle's top
            speed, rev/min) and `toolChangeSeconds`. Recorded with the plan and echoed back, and carried over by a
            recalculation. `maxRpm` is applied: every tool is held under it, synthesized or a Fusion tool library’s, so
            machining times move for a machine that states one; without it a default ceiling of 15000 rev/min applies. Tool
            changes are never included in machining times; `toolChangeSeconds` is for the caller to price them. `maxTiltDeg`
            (experimental) is how far the machine tilts its tool, for 3+2 machining. Omit for none. Example: {'name': 'Haas
            VF-2', 'maxRpm': 8100, 'toolChangeSeconds': 4.2}.
        setup_plan (None | PartJobRequestSetupPlanType0 | Unset): The setup plan to extend: setups in machining order,
            each stated as one `orientations` entry — a setup machines from one direction — naming the features
            (`featureTag`, hex) to machine from its `direction`. A direction must be one of the part’s `candidateDirections`
            — the kernel’s choice, or one added with **Analyze a part** — passed back exactly as served (a unit vector), and
            a feature is named under its own direction. Only features of `candidateDirections` can be named: a feature of
            one of a part result’s `tiltDirections` (experimental) is stated in a `planSpec`, by its `regions` with its
            `direction`, and a tag of one here is refused. The plan made keeps these setups first, in this order, each
            holding at least the features named (and every other offered feature of its direction), and appends setups where
            the part needs more. A plan read serves its own `setupPlan`, which can be edited and sent back. Tags are stable
            only within one `kernelVersion`. A feature named is machined where it is named whatever it needs: one no tool in
            the crib cuts is planned all the same, its passes left `unmachined`. It also keeps its regions from every other
            feature, in every direction: a feature that shares one is planned as what is left of it, under a tag of its own
            that the plan’s `trimmedFeatures` describes, and the plan’s `setupPlan` may name that tag in turn. A statement
            the kernel cannot honor fails the job, whose `error` begins `refused_user_plan:` and gives one clause per
            refused statement. Omit or null for the kernel’s own plan; on **Calculate a plan’s toolpaths**, omit to keep the
            plan’s statement and null to clear it — a request stating a `planSpec` drops it, as a `planSpec` takes its
            place. Example: {'setups': [{'orientations': [{'direction': {'x': 0, 'y': 0, 'z': 1}, 'features':
            ['1f3a09c2']}]}, {'orientations': [{'direction': {'x': 0, 'y': 0, 'z': -1}, 'features': []}]}]}.
        done_regions (None | PartJobRequestDoneRegionsType0 | Unset): Regions already at their final surface — near-net
            stock, a face finished before the part arrives: `regions`, indices into the part report’s `regions`, and the
            `kernelVersion` of the report they were read from. Region indices are stable only within one kernel release, so
            a job planned by another fails, its `error` beginning `stale_regions:`; an index the part does not have fails it
            as `unknown_regions:`. A done region is left out of the plan’s `issues`, its machining times and its toolpaths,
            and no feature planned holds one: a part feature that does is planned as what is left of it, under a tag of its
            own that the plan’s `trimmedFeatures` describes, and one whose regions are all done is not planned. A
            `setupPlan` may still name such a feature by its part-report tag: what is left of it is stated in its place. A
            done region on the top of a direction turns off facing from that direction, and the part’s other top faces are
            machined one by one. The stock is unchanged: it is still the block around the part, so the simulation cuts air
            over a done region. Omit or null for none; on **Calculate a plan’s toolpaths**, omit to keep the plan’s and null
            to clear them — a request stating a `planSpec` drops them, as a `planSpec` takes their place. Example:
            {'kernelVersion': '0.18.0', 'regions': [12, 13]}.
        plan_spec (None | PlanSpec | Unset): The plan to make, stated by region index, in place of `setupPlan` and
            `doneRegions`, which are refused beside it (400). Its indices are into the `regions` of the response its
            `preparationId` was read from — the part, or a plan’s `planSpec` — and a job that prepares the part otherwise
            fails, its `error` beginning `stale_regions:`: analyze the part again and read its regions afresh. A part
            feature holding a region the spec names — a skipped one, one exclusive to a setup of another direction, or one
            of a stated feature — is planned as what is left of it, under a tag of its own that the plan’s `trimmedFeatures`
            describes. A statement the kernel cannot honor fails the job, whose `error` begins `refused_plan_spec:` and
            gives one clause per refused statement, each beginning with where it is: `setup 1:`, `setup 1: feature 0`,
            `additional direction 0:` or `the plan spec:`. A plan read serves the plan’s completed spec as `planSpec`, which
            can be edited and sent back. A stated setup may state its own `machine`, `toolCrib`, `fallbackTools`,
            `workholding`, `spoilboardHeight` and `viseGrip` (experimental), refused (400) where one states a spoilboard off
            a vacuum table (`spoilboard_without_vacuum_table`), a vise’s grip out of a vise (`vise_grip_without_vise`) or
            with its `min` over its `max` (`invalid_vise_grip`), where the request’s and the setups’ cribs name more than 16
            Fusion tool libraries in all (`too_many_tool_libraries`), and where the setups are planned as more than 16
            planning jobs, each setup setting saying what starts one (`too_many_setup_groups`). Omit or null for none; on
            **Calculate a plan’s toolpaths**, omit to keep the plan’s, whatever else the request changes, its setups’
            settings included, and null to clear it — a request stating a `planSpec` drops the plan’s `setupPlan` and
            `doneRegions`, and one stating either of those drops its `planSpec`. A plan whose spec can no longer be read is
            not recalculated without it (409 `saved_plan_spec_unreadable`): state a `planSpec`, null included, or a non-null
            `setupPlan` or `doneRegions`, to replace it. **Experimental.** Available now and still gaining functionality. It
            may change in breaking ways in a minor API release; each such change is listed in the release notes, so check
            them before upgrading. Example: {'preparationId': '9c1e5a07d3b2f418', 'skippedRegions': [12, 13], 'setups':
            [{'direction': {'x': 0, 'y': 0, 'z': 1}, 'features': [{'regions': [4, 5, 6]}, {'regions': [9], 'featureType':
            'through_hole'}]}, {'direction': {'x': 0, 'y': 0, 'z': -1}, 'exclusiveRegions': [20]}]}.
        stock (AutomaticFlatBarStock | AutomaticRoundStock | BodyStock | FixedBoxStock | FixedCylinderStock |
            PlacedBoxStock | PlacedCylinderStock | Unset): Initial stock settings. Omit stock to use automatic Flat Bar on a
            new plan or keep the saved input on a recalculation. The initial stock to cut from, all lengths mm, told apart
            by `mode`: automatic Flat Bar or Round Stock sized around the part, a fixed block or cylinder placed against it,
            a block or round stock given where it stands, or another body of the part’s own file. Omit it on a new plan for
            automatic Flat Bar at the default figures; omit it when recalculating a plan to reuse that plan’s own. Example:
            {'mode': 'automaticFlatBar', 'oversizeX': 1}.
        fallback_tools (bool | Unset): Plan what the tool crib cannot. A pass no tool of the crib can play — a hole
            deeper than its drills reach, a pocket past its endmills’ `maxLengthOverDiameter`, a head no library lists — is
            given a tool from a last, fallback tier with the reach limits lifted, so the part has a time for it. The crib
            comes first: a pass any crib tool can play keeps that tool. Each fallback tool is marked `outsideCrib` on the
            plan’s actions, with why the crib had none. Omit or false for today’s plans, which leave such passes
            `unmachined`. Not carried by a recalculation: state it on each request that wants it. Example: True.
        workholding (PartJobRequestWorkholding | Unset): How the part is held. `thinAir`, the default, holds it by
            nothing: the optimistic answer, since a fixture only ever takes reach away. `syntheticVise` holds it in a vise,
            its jaws along each setup’s y, so a jaw blocks the reach it would; the jaws are the same width in every setup,
            wide enough to span the part however the setup turns it. The first setup grips the initial stock, every later
            setup the part as cut; the jaws reach `viseGrip` up whatever they close on, by default 3 to 10 mm: from its
            `min`, raised toward its `max` until they stop just under the part where it would stand beside them, and never
            past half its height. `vacuumTable` (experimental) holds it down on a vacuum table: the first setup lays the
            initial stock on it, every later setup the part as cut. Nothing of it stands beside or above the part, so a
            setup reaches what it would in thin air but for a feature whose bottom lies within 0.254 mm of the table, such
            as a through hole or the outline with no stock left under the part, which is given no tool; the first setup
            reaches those with stock left under the part (`oversizeZBottom`, `gripStock`), and every setup over a spoilboard
            (`spoilboardHeight`). A setup with next to no flat face lying on the table cannot be held, and the plan takes a
            setup more rather than machine there. Held either way, the planner chooses the first setup among the directions
            the stock can be gripped in. Fixed stock is gripped only in the directions the part fits it squared up in; where
            it fits in none — or not in the direction a `setupPlan` or `planSpec` states its first setup in — the job fails,
            its `error` beginning `part_outside_initial_stock:` and naming each direction. With no first setup stated, a job
            whose initial stock the fixture can hold in none of those directions — round stock lying on a vacuum table, say
            — fails, its `error` beginning `unholdable_initial_stock:`; a stated first setup is planned all the same. A job
            the fixture holds in some such direction, but none of which has a first setup to plan, fails, its `error`
            beginning `invalid_argument: setup planning: no fixture on the initial stock holds a first setup`. A `setupPlan`
            or `planSpec` whose first setup cannot start fails as `refused_user_plan:` or `refused_plan_spec:`. Faces a jaw
            leaves out of reach are reported as the plan’s `issues`. Omit on **Calculate a plan’s toolpaths** to keep the
            plan’s. Example: syntheticVise.
        spoilboard_height (float | Unset): **Experimental.** Available now and still gaining functionality. It may
            change in breaking ways in a minor API release; each such change is listed in the release notes, so check them
            before upgrading.

            The height of the vacuum table’s spoilboard, in mm: a sacrificial sheet between the vacuum table and what lies
            on it, which a tool may cut into. The vacuum table lies this far below the initial stock in the first setup and
            below the part in every later one, so a feature running down to the part’s bottom — a through hole, the outline
            — is cut through into it, as plate bought to thickness needs; one thinner than the 0.254 mm fixture clearance
            gives such a feature no tool, as none does. On one thicker than that, the first setup separates the part from
            the initial stock: its roughs and its finish of the outline stop their axial stock to leave above the stock’s
            bottom, a skin that holds the part to the rest of the stock, and its last action, a second `FinishWall` of the
            outline, cuts through the skin into the spoilboard. With no axial stock to leave there is no skin, and that
            setup leaves the outline uncut, in its `unmachined`. Only with `workholding: vacuumTable`; anywhere else it is
            refused (`spoilboard_without_vacuum_table`). Omit for none (0), or on **Calculate a plan’s toolpaths** to keep
            the plan’s while its workholding stays a vacuum table. Example: 6.35.
        vise_grip (ViseGrip | Unset): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            How far a synthetic vise’s jaws reach up whatever they close on, stock or part, in mm.
    """

    material: PartJobRequestMaterial | Unset = UNSET
    tool_crib: list[FusionToolLibrary | ImplicitToolLibrary] | Unset = UNSET
    machine: PartJobRequestMachine | Unset = UNSET
    setup_plan: None | PartJobRequestSetupPlanType0 | Unset = UNSET
    done_regions: None | PartJobRequestDoneRegionsType0 | Unset = UNSET
    plan_spec: None | PlanSpec | Unset = UNSET
    stock: (
        AutomaticFlatBarStock
        | AutomaticRoundStock
        | BodyStock
        | FixedBoxStock
        | FixedCylinderStock
        | PlacedBoxStock
        | PlacedCylinderStock
        | Unset
    ) = UNSET
    fallback_tools: bool | Unset = UNSET
    workholding: PartJobRequestWorkholding | Unset = UNSET
    spoilboard_height: float | Unset = UNSET
    vise_grip: ViseGrip | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        from ..models.automatic_flat_bar_stock import AutomaticFlatBarStock
        from ..models.automatic_round_stock import AutomaticRoundStock
        from ..models.fixed_box_stock import FixedBoxStock
        from ..models.fixed_cylinder_stock import FixedCylinderStock
        from ..models.implicit_tool_library import ImplicitToolLibrary
        from ..models.part_job_request_done_regions_type_0 import PartJobRequestDoneRegionsType0
        from ..models.part_job_request_setup_plan_type_0 import PartJobRequestSetupPlanType0
        from ..models.placed_box_stock import PlacedBoxStock
        from ..models.placed_cylinder_stock import PlacedCylinderStock
        from ..models.plan_spec import PlanSpec

        material: str | Unset = UNSET
        if not isinstance(self.material, Unset):
            material = self.material.value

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

        machine: dict[str, Any] | Unset = UNSET
        if not isinstance(self.machine, Unset):
            machine = self.machine.to_dict()

        setup_plan: dict[str, Any] | None | Unset
        if isinstance(self.setup_plan, Unset):
            setup_plan = UNSET
        elif isinstance(self.setup_plan, PartJobRequestSetupPlanType0):
            setup_plan = self.setup_plan.to_dict()
        else:
            setup_plan = self.setup_plan

        done_regions: dict[str, Any] | None | Unset
        if isinstance(self.done_regions, Unset):
            done_regions = UNSET
        elif isinstance(self.done_regions, PartJobRequestDoneRegionsType0):
            done_regions = self.done_regions.to_dict()
        else:
            done_regions = self.done_regions

        plan_spec: dict[str, Any] | None | Unset
        if isinstance(self.plan_spec, Unset):
            plan_spec = UNSET
        elif isinstance(self.plan_spec, PlanSpec):
            plan_spec = self.plan_spec.to_dict()
        else:
            plan_spec = self.plan_spec

        stock: dict[str, Any] | Unset
        if isinstance(self.stock, Unset):
            stock = UNSET
        elif isinstance(self.stock, AutomaticFlatBarStock):
            stock = self.stock.to_dict()
        elif isinstance(self.stock, AutomaticRoundStock):
            stock = self.stock.to_dict()
        elif isinstance(self.stock, FixedBoxStock):
            stock = self.stock.to_dict()
        elif isinstance(self.stock, FixedCylinderStock):
            stock = self.stock.to_dict()
        elif isinstance(self.stock, PlacedBoxStock):
            stock = self.stock.to_dict()
        elif isinstance(self.stock, PlacedCylinderStock):
            stock = self.stock.to_dict()
        else:
            stock = self.stock.to_dict()

        fallback_tools = self.fallback_tools

        workholding: str | Unset = UNSET
        if not isinstance(self.workholding, Unset):
            workholding = self.workholding.value

        spoilboard_height = self.spoilboard_height

        vise_grip: dict[str, Any] | Unset = UNSET
        if not isinstance(self.vise_grip, Unset):
            vise_grip = self.vise_grip.to_dict()

        field_dict: dict[str, Any] = {}

        field_dict.update({})
        if material is not UNSET:
            field_dict["material"] = material
        if tool_crib is not UNSET:
            field_dict["toolCrib"] = tool_crib
        if machine is not UNSET:
            field_dict["machine"] = machine
        if setup_plan is not UNSET:
            field_dict["setupPlan"] = setup_plan
        if done_regions is not UNSET:
            field_dict["doneRegions"] = done_regions
        if plan_spec is not UNSET:
            field_dict["planSpec"] = plan_spec
        if stock is not UNSET:
            field_dict["stock"] = stock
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
        from ..models.automatic_flat_bar_stock import AutomaticFlatBarStock
        from ..models.automatic_round_stock import AutomaticRoundStock
        from ..models.body_stock import BodyStock
        from ..models.fixed_box_stock import FixedBoxStock
        from ..models.fixed_cylinder_stock import FixedCylinderStock
        from ..models.fusion_tool_library import FusionToolLibrary
        from ..models.implicit_tool_library import ImplicitToolLibrary
        from ..models.part_job_request_done_regions_type_0 import PartJobRequestDoneRegionsType0
        from ..models.part_job_request_machine import PartJobRequestMachine
        from ..models.part_job_request_setup_plan_type_0 import PartJobRequestSetupPlanType0
        from ..models.placed_box_stock import PlacedBoxStock
        from ..models.placed_cylinder_stock import PlacedCylinderStock
        from ..models.plan_spec import PlanSpec
        from ..models.vise_grip import ViseGrip

        d = dict(src_dict)
        _material = d.pop("material", UNSET)
        material: PartJobRequestMaterial | Unset
        if isinstance(_material, Unset):
            material = UNSET
        else:
            material = PartJobRequestMaterial(_material)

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

        _machine = d.pop("machine", UNSET)
        machine: PartJobRequestMachine | Unset
        if isinstance(_machine, Unset):
            machine = UNSET
        else:
            machine = PartJobRequestMachine.from_dict(_machine)

        def _parse_setup_plan(data: object) -> None | PartJobRequestSetupPlanType0 | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                setup_plan_type_0 = PartJobRequestSetupPlanType0.from_dict(data)

                return setup_plan_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PartJobRequestSetupPlanType0 | Unset, data)

        setup_plan = _parse_setup_plan(d.pop("setupPlan", UNSET))

        def _parse_done_regions(data: object) -> None | PartJobRequestDoneRegionsType0 | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                done_regions_type_0 = PartJobRequestDoneRegionsType0.from_dict(data)

                return done_regions_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PartJobRequestDoneRegionsType0 | Unset, data)

        done_regions = _parse_done_regions(d.pop("doneRegions", UNSET))

        def _parse_plan_spec(data: object) -> None | PlanSpec | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                plan_spec_type_0 = PlanSpec.from_dict(data)

                return plan_spec_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanSpec | Unset, data)

        plan_spec = _parse_plan_spec(d.pop("planSpec", UNSET))

        def _parse_stock(
            data: object,
        ) -> (
            AutomaticFlatBarStock
            | AutomaticRoundStock
            | BodyStock
            | FixedBoxStock
            | FixedCylinderStock
            | PlacedBoxStock
            | PlacedCylinderStock
            | Unset
        ):
            if isinstance(data, Unset):
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                stock_type_0 = AutomaticFlatBarStock.from_dict(data)

                return stock_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                stock_type_1 = AutomaticRoundStock.from_dict(data)

                return stock_type_1
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                stock_type_2 = FixedBoxStock.from_dict(data)

                return stock_type_2
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                stock_type_3 = FixedCylinderStock.from_dict(data)

                return stock_type_3
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                stock_type_4 = PlacedBoxStock.from_dict(data)

                return stock_type_4
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                stock_type_5 = PlacedCylinderStock.from_dict(data)

                return stock_type_5
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            if not isinstance(data, dict):
                raise TypeError()
            stock_type_6 = BodyStock.from_dict(data)

            return stock_type_6

        stock = _parse_stock(d.pop("stock", UNSET))

        fallback_tools = d.pop("fallbackTools", UNSET)

        _workholding = d.pop("workholding", UNSET)
        workholding: PartJobRequestWorkholding | Unset
        if isinstance(_workholding, Unset):
            workholding = UNSET
        else:
            workholding = PartJobRequestWorkholding(_workholding)

        spoilboard_height = d.pop("spoilboardHeight", UNSET)

        _vise_grip = d.pop("viseGrip", UNSET)
        vise_grip: ViseGrip | Unset
        if isinstance(_vise_grip, Unset):
            vise_grip = UNSET
        else:
            vise_grip = ViseGrip.from_dict(_vise_grip)

        part_job_request = cls(
            material=material,
            tool_crib=tool_crib,
            machine=machine,
            setup_plan=setup_plan,
            done_regions=done_regions,
            plan_spec=plan_spec,
            stock=stock,
            fallback_tools=fallback_tools,
            workholding=workholding,
            spoilboard_height=spoilboard_height,
            vise_grip=vise_grip,
        )

        return part_job_request
