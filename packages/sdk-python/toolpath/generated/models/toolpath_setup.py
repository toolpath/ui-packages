from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

if TYPE_CHECKING:
    from ..models.toolpath_action import ToolpathAction


T = TypeVar("T", bound="ToolpathSetup")


@_attrs_define
class ToolpathSetup:
    """
    Attributes:
        idx (int): Position of this item in machining order.
        actions (list[ToolpathAction]): Actions, in machining order.
        fixture_url (None | str): **Experimental.** Available now and still gaining functionality. It may change in
            breaking ways in a minor API release; each such change is listed in the release notes, so check them before
            upgrading.

            15-minute URL for what holds the part in this setup (GLB, part coordinates, mm): the fixture its features were
            measured under, one node per mesh, named by position (`fixture 1`, `fixture 2`, …) in no particular order. Null
            in thin air, on a vacuum table, which has no mesh, where the model is unavailable, and for plans calculated
            before Engine API 1.53.0. A plain GLB, like `meshGlbUrl`: no glTF extension is needed to read it. It is stored
            gzipped and served with `Content-Encoding: gzip` whatever the request’s `Accept-Encoding`: browsers and `fetch`
            undo that on their own, but curl without `--compressed`, wget, Python’s `urllib`, and Java’s and .NET’s HTTP
            clients by default hand back the gzipped bytes, which must be gunzipped before the GLB is parsed.
    """

    idx: int
    actions: list[ToolpathAction]
    fixture_url: None | str
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        idx = self.idx

        actions = []
        for actions_item_data in self.actions:
            actions_item = actions_item_data.to_dict()
            actions.append(actions_item)

        fixture_url: None | str
        fixture_url = self.fixture_url

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "idx": idx,
                "actions": actions,
                "fixtureUrl": fixture_url,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.toolpath_action import ToolpathAction

        d = dict(src_dict)
        idx = d.pop("idx")

        actions = []
        _actions = d.pop("actions")
        for actions_item_data in _actions:
            actions_item = ToolpathAction.from_dict(actions_item_data)

            actions.append(actions_item)

        def _parse_fixture_url(data: object) -> None | str:
            if data is None:
                return data
            return cast(None | str, data)

        fixture_url = _parse_fixture_url(d.pop("fixtureUrl"))

        toolpath_setup = cls(
            idx=idx,
            actions=actions,
            fixture_url=fixture_url,
        )

        toolpath_setup.additional_properties = d
        return toolpath_setup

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
