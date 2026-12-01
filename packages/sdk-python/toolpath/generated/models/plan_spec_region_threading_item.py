from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define

if TYPE_CHECKING:
    from ..models.plan_spec_region_threading_item_threading_type_0 import PlanSpecRegionThreadingItemThreadingType0


T = TypeVar("T", bound="PlanSpecRegionThreadingItem")


@_attrs_define
class PlanSpecRegionThreadingItem:
    """
    Attributes:
        region (int):
        threading (None | PlanSpecRegionThreadingItemThreadingType0): The thread the region is to receive and the
            process to cut it, or null for none.
    """

    region: int
    threading: None | PlanSpecRegionThreadingItemThreadingType0

    def to_dict(self) -> dict[str, Any]:
        from ..models.plan_spec_region_threading_item_threading_type_0 import PlanSpecRegionThreadingItemThreadingType0

        region = self.region

        threading: dict[str, Any] | None
        if isinstance(self.threading, PlanSpecRegionThreadingItemThreadingType0):
            threading = self.threading.to_dict()
        else:
            threading = self.threading

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "region": region,
                "threading": threading,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.plan_spec_region_threading_item_threading_type_0 import PlanSpecRegionThreadingItemThreadingType0

        d = dict(src_dict)
        region = d.pop("region")

        def _parse_threading(data: object) -> None | PlanSpecRegionThreadingItemThreadingType0:
            if data is None:
                return data
            try:
                if not isinstance(data, dict):
                    raise TypeError()
                threading_type_0 = PlanSpecRegionThreadingItemThreadingType0.from_dict(data)

                return threading_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | PlanSpecRegionThreadingItemThreadingType0, data)

        threading = _parse_threading(d.pop("threading"))

        plan_spec_region_threading_item = cls(
            region=region,
            threading=threading,
        )

        return plan_spec_region_threading_item
