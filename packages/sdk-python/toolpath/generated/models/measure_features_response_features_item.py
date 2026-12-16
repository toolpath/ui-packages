from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar
from uuid import UUID

from attrs import define as _attrs_define
from attrs import field as _attrs_field

T = TypeVar("T", bound="MeasureFeaturesResponseFeaturesItem")


@_attrs_define
class MeasureFeaturesResponseFeaturesItem:
    """
    Attributes:
        id (UUID): Identifier of the measured feature.
        spec_key (str): The feature’s identity as stated, in its part’s region space: a hash of its direction, its
            regions in any order, and its stated type or none. The same statement answers the same measured feature.
    """

    id: UUID
    spec_key: str
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        id = str(self.id)

        spec_key = self.spec_key

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "id": id,
                "specKey": spec_key,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        id = UUID(d.pop("id"))

        spec_key = d.pop("specKey")

        measure_features_response_features_item = cls(
            id=id,
            spec_key=spec_key,
        )

        measure_features_response_features_item.additional_properties = d
        return measure_features_response_features_item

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
