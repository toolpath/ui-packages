from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

T = TypeVar("T", bound="ToolpathCamExport")


@_attrs_define
class ToolpathCamExport:
    """**Experimental.** Available now and still gaining functionality. It may change in breaking ways in a minor API
    release; each such change is listed in the release notes, so check them before upgrading.

    One CAM export of a plan’s toolpaths.

        Attributes:
            url (str): 15-minute URL for the CAM export: a zip another CAM system rebuilds this planning job from in its own
                operations. `job.json` states the tools, the features, the setups in machining order and each action as its
                intent, tool, heights, feeds and the strategy the plan decided, a refused action with its reason; beside it are
                the part and the faces each action machines as STEP (AP214, mm), each that STEP can be written for, and each
                calculated action’s toolpath as binary columns; `job.json` names the model files written. Its format may change
                in any release. Each of the job’s setups is one export setup, and each action names its setup and its tool
                frame, the direction it is machined along, which on a machine that tilts its tool (`machine.maxTiltDeg`) need
                not be its setup’s. Unavailable where one of its toolpaths tilts the tool away from its own action’s direction,
                which it cannot state.
            setups (list[int]): The `idx` of each of the plan’s `setups` this export covers, in machining order: the setups
                of one planning job (`planSpec.setups` says where a new one starts).
    """

    url: str
    setups: list[int]
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        url = self.url

        setups = self.setups

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "url": url,
                "setups": setups,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        url = d.pop("url")

        setups = cast(list[int], d.pop("setups"))

        toolpath_cam_export = cls(
            url=url,
            setups=setups,
        )

        toolpath_cam_export.additional_properties = d
        return toolpath_cam_export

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
