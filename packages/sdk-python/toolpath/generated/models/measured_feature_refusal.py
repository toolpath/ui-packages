from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, cast

from attrs import define as _attrs_define

from ..models.measured_feature_refusal_kind import MeasuredFeatureRefusalKind
from ..types import UNSET, Unset

T = TypeVar("T", bound="MeasuredFeatureRefusal")


@_attrs_define
class MeasuredFeatureRefusal:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    Why a measured feature has no datasheet, as the kernel said it.

        Attributes:
            kind (MeasuredFeatureRefusalKind): The kernel’s verdict.
            regions (list[int] | Unset): The regions the refusal names, ascending: a `RefusedType` rule’s, or those
                withheld.
            detail (str | Unset): Why, as the kernel says it: a `RefusedType` rule’s, or the error’s message.
            code (str | Unset): An `Unmeasured`, `InvalidArgument` or `Unresolved` refusal’s category.
    """

    kind: MeasuredFeatureRefusalKind
    regions: list[int] | Unset = UNSET
    detail: str | Unset = UNSET
    code: str | Unset = UNSET

    def to_dict(self) -> dict[str, Any]:
        kind = self.kind.value

        regions: list[int] | Unset = UNSET
        if not isinstance(self.regions, Unset):
            regions = self.regions

        detail = self.detail

        code = self.code

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "kind": kind,
            }
        )
        if regions is not UNSET:
            field_dict["regions"] = regions
        if detail is not UNSET:
            field_dict["detail"] = detail
        if code is not UNSET:
            field_dict["code"] = code

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        kind = MeasuredFeatureRefusalKind(d.pop("kind"))

        regions = cast(list[int], d.pop("regions", UNSET))

        detail = d.pop("detail", UNSET)

        code = d.pop("code", UNSET)

        measured_feature_refusal = cls(
            kind=kind,
            regions=regions,
            detail=detail,
            code=code,
        )

        return measured_feature_refusal
