from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast
from uuid import UUID

from attrs import define as _attrs_define
from attrs import field as _attrs_field

if TYPE_CHECKING:
    from ..models.measure_features_response_features_item import MeasureFeaturesResponseFeaturesItem


T = TypeVar("T", bound="MeasureFeaturesResponse")


@_attrs_define
class MeasureFeaturesResponse:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    The measured features a request names, and the job measuring them.

        Attributes:
            job_id (None | UUID): Identifier of the queued measuring job, or null where nothing was queued: each feature
                stated is measured or refused already, or another request’s job is still measuring it. Read their states with
                **Get measured features**.
            features (list[MeasureFeaturesResponseFeaturesItem]): One entry per feature stated, at its index.
    """

    job_id: None | UUID
    features: list[MeasureFeaturesResponseFeaturesItem]
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        job_id: None | str
        if isinstance(self.job_id, UUID):
            job_id = str(self.job_id)
        else:
            job_id = self.job_id

        features = []
        for features_item_data in self.features:
            features_item = features_item_data.to_dict()
            features.append(features_item)

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "jobId": job_id,
                "features": features,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.measure_features_response_features_item import MeasureFeaturesResponseFeaturesItem

        d = dict(src_dict)

        def _parse_job_id(data: object) -> None | UUID:
            if data is None:
                return data
            try:
                if not isinstance(data, str):
                    raise TypeError()
                job_id_type_0 = UUID(data)

                return job_id_type_0
            except (TypeError, ValueError, AttributeError, KeyError):
                pass
            return cast(None | UUID, data)

        job_id = _parse_job_id(d.pop("jobId"))

        features = []
        _features = d.pop("features")
        for features_item_data in _features:
            features_item = MeasureFeaturesResponseFeaturesItem.from_dict(features_item_data)

            features.append(features_item)

        measure_features_response = cls(
            job_id=job_id,
            features=features,
        )

        measure_features_response.additional_properties = d
        return measure_features_response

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
