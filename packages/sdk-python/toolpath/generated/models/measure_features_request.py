from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar

from attrs import define as _attrs_define

if TYPE_CHECKING:
    from ..models.measure_features_request_features_item import MeasureFeaturesRequestFeaturesItem


T = TypeVar("T", bound="MeasureFeaturesRequest")


@_attrs_define
class MeasureFeaturesRequest:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    Features of a part, stated by region index, to measure without planning: a datasheet and contours for each, as a
    part feature has. At most 5000 features, of at most 100 directions, holding at most 20,000 region indices in all.

        Attributes:
            preparation_id (str): The region space every index here is in: the `preparationId` of the part the indices were
                read from. One that is not the part’s current one is refused (409).
            features (list[MeasureFeaturesRequestFeaturesItem]): The features to measure. The response answers each at its
                index.
    """

    preparation_id: str
    features: list[MeasureFeaturesRequestFeaturesItem]

    def to_dict(self) -> dict[str, Any]:
        preparation_id = self.preparation_id

        features = []
        for features_item_data in self.features:
            features_item = features_item_data.to_dict()
            features.append(features_item)

        field_dict: dict[str, Any] = {}

        field_dict.update(
            {
                "preparationId": preparation_id,
                "features": features,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.measure_features_request_features_item import MeasureFeaturesRequestFeaturesItem

        d = dict(src_dict)
        preparation_id = d.pop("preparationId")

        features = []
        _features = d.pop("features")
        for features_item_data in _features:
            features_item = MeasureFeaturesRequestFeaturesItem.from_dict(features_item_data)

            features.append(features_item)

        measure_features_request = cls(
            preparation_id=preparation_id,
            features=features,
        )

        return measure_features_request
