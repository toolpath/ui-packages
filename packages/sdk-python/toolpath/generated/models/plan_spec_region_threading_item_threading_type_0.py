from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar

from attrs import define as _attrs_define

from ..models.plan_spec_region_threading_item_threading_type_0_process import (
    PlanSpecRegionThreadingItemThreadingType0Process,
)
from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.plan_spec_region_threading_item_threading_type_0_spec import (
        PlanSpecRegionThreadingItemThreadingType0Spec,
    )


T = TypeVar("T", bound="PlanSpecRegionThreadingItemThreadingType0")


@_attrs_define
class PlanSpecRegionThreadingItemThreadingType0:
    """The thread the region is to receive and the process to cut it, or null for none.

    Attributes:
        spec (PlanSpecRegionThreadingItemThreadingType0Spec): The thread’s dimensions.
        process (PlanSpecRegionThreadingItemThreadingType0Process | Unset): How the thread is cut: `CutTap`, `FormTap`
            or `ThreadMill`. Absent, Toolpath chooses: a cutting tap where one fits, a thread mill otherwise, never a
            forming tap. An external thread is milled: a tap stated for one is refused.
    """

    spec: PlanSpecRegionThreadingItemThreadingType0Spec
    process: PlanSpecRegionThreadingItemThreadingType0Process | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        spec = self.spec.to_dict()

        process: str | Unset = UNSET
        if not isinstance(self.process, Unset):
            process = self.process.value

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "spec": spec,
            }
        )
        if process is not UNSET:
            field_dict["process"] = process

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.plan_spec_region_threading_item_threading_type_0_spec import (
            PlanSpecRegionThreadingItemThreadingType0Spec,
        )

        d = dict(src_dict)
        spec = PlanSpecRegionThreadingItemThreadingType0Spec.from_dict(d.pop("spec"))

        _process = d.pop("process", UNSET)
        process: PlanSpecRegionThreadingItemThreadingType0Process | Unset
        if isinstance(_process, Unset):
            process = UNSET
        else:
            process = PlanSpecRegionThreadingItemThreadingType0Process(_process)

        plan_spec_region_threading_item_threading_type_0 = cls(
            spec=spec,
            process=process,
        )

        return plan_spec_region_threading_item_threading_type_0
