from http import HTTPStatus
from typing import Any
from urllib.parse import quote

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.measured_features_response import MeasuredFeaturesResponse
from ...models.problem_details import ProblemDetails
from ...types import UNSET, Response, Unset


def _get_kwargs(
    id: str,
    *,
    ids: str | Unset = UNSET,
    tags: str | Unset = UNSET,
    include: str | Unset = UNSET,
) -> dict[str, Any]:

    params: dict[str, Any] = {}

    params["ids"] = ids

    params["tags"] = tags

    params["include"] = include

    params = {k: v for k, v in params.items() if v is not UNSET and v is not None}

    _kwargs: dict[str, Any] = {
        "method": "get",
        "url": "/v1/parts/{id}/measured-features".format(
            id=quote(str(id), safe=""),
        ),
        "params": params,
    }

    return _kwargs


def _parse_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> MeasuredFeaturesResponse | ProblemDetails | None:
    if response.status_code == 200:
        response_200 = MeasuredFeaturesResponse.from_dict(response.json())

        return response_200

    if response.status_code == 400:
        response_400 = ProblemDetails.from_dict(response.json())

        return response_400

    if response.status_code == 401:
        response_401 = ProblemDetails.from_dict(response.json())

        return response_401

    if response.status_code == 403:
        response_403 = ProblemDetails.from_dict(response.json())

        return response_403

    if response.status_code == 404:
        response_404 = ProblemDetails.from_dict(response.json())

        return response_404

    if response.status_code == 410:
        response_410 = ProblemDetails.from_dict(response.json())

        return response_410

    if response.status_code == 500:
        response_500 = ProblemDetails.from_dict(response.json())

        return response_500

    if response.status_code == 503:
        response_503 = ProblemDetails.from_dict(response.json())

        return response_503

    if client.raise_on_unexpected_status:
        raise errors.UnexpectedStatus(response.status_code, response.content)
    else:
        return None


def _build_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> Response[MeasuredFeaturesResponse | ProblemDetails]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    ids: str | Unset = UNSET,
    tags: str | Unset = UNSET,
    include: str | Unset = UNSET,
) -> Response[MeasuredFeaturesResponse | ProblemDetails]:
    """Get measured features

     Returns measured features of the part, by the ids **Measure features** (`POST
    /v1/parts/{id}/measured-features`) answered, or by the feature tags a plan names: each with where
    its measuring stands, its tag, and its datasheet or why it has none. A plan measures the features it
    names that the part does not list, so each such tag is found here once its plan succeeds. Pass
    `include=contours` for each feature’s plan-view outline as well.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        ids (str | Unset): Comma-separated measured feature ids, as a measure request answered
            them.
        tags (str | Unset): Comma-separated feature tags, in lowercase hex, as a plan names them.
        include (str | Unset): Comma-separated extras to return beside each datasheet. `contours`
            adds each feature’s `contours`, `wallContours`, and the `toolFrame` they are in. Example:
            contours.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[MeasuredFeaturesResponse | ProblemDetails]
    """

    kwargs = _get_kwargs(
        id=id,
        ids=ids,
        tags=tags,
        include=include,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    ids: str | Unset = UNSET,
    tags: str | Unset = UNSET,
    include: str | Unset = UNSET,
) -> MeasuredFeaturesResponse | ProblemDetails | None:
    """Get measured features

     Returns measured features of the part, by the ids **Measure features** (`POST
    /v1/parts/{id}/measured-features`) answered, or by the feature tags a plan names: each with where
    its measuring stands, its tag, and its datasheet or why it has none. A plan measures the features it
    names that the part does not list, so each such tag is found here once its plan succeeds. Pass
    `include=contours` for each feature’s plan-view outline as well.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        ids (str | Unset): Comma-separated measured feature ids, as a measure request answered
            them.
        tags (str | Unset): Comma-separated feature tags, in lowercase hex, as a plan names them.
        include (str | Unset): Comma-separated extras to return beside each datasheet. `contours`
            adds each feature’s `contours`, `wallContours`, and the `toolFrame` they are in. Example:
            contours.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        MeasuredFeaturesResponse | ProblemDetails
    """

    return sync_detailed(
        id=id,
        client=client,
        ids=ids,
        tags=tags,
        include=include,
    ).parsed


async def asyncio_detailed(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    ids: str | Unset = UNSET,
    tags: str | Unset = UNSET,
    include: str | Unset = UNSET,
) -> Response[MeasuredFeaturesResponse | ProblemDetails]:
    """Get measured features

     Returns measured features of the part, by the ids **Measure features** (`POST
    /v1/parts/{id}/measured-features`) answered, or by the feature tags a plan names: each with where
    its measuring stands, its tag, and its datasheet or why it has none. A plan measures the features it
    names that the part does not list, so each such tag is found here once its plan succeeds. Pass
    `include=contours` for each feature’s plan-view outline as well.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        ids (str | Unset): Comma-separated measured feature ids, as a measure request answered
            them.
        tags (str | Unset): Comma-separated feature tags, in lowercase hex, as a plan names them.
        include (str | Unset): Comma-separated extras to return beside each datasheet. `contours`
            adds each feature’s `contours`, `wallContours`, and the `toolFrame` they are in. Example:
            contours.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[MeasuredFeaturesResponse | ProblemDetails]
    """

    kwargs = _get_kwargs(
        id=id,
        ids=ids,
        tags=tags,
        include=include,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    ids: str | Unset = UNSET,
    tags: str | Unset = UNSET,
    include: str | Unset = UNSET,
) -> MeasuredFeaturesResponse | ProblemDetails | None:
    """Get measured features

     Returns measured features of the part, by the ids **Measure features** (`POST
    /v1/parts/{id}/measured-features`) answered, or by the feature tags a plan names: each with where
    its measuring stands, its tag, and its datasheet or why it has none. A plan measures the features it
    names that the part does not list, so each such tag is found here once its plan succeeds. Pass
    `include=contours` for each feature’s plan-view outline as well.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        ids (str | Unset): Comma-separated measured feature ids, as a measure request answered
            them.
        tags (str | Unset): Comma-separated feature tags, in lowercase hex, as a plan names them.
        include (str | Unset): Comma-separated extras to return beside each datasheet. `contours`
            adds each feature’s `contours`, `wallContours`, and the `toolFrame` they are in. Example:
            contours.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        MeasuredFeaturesResponse | ProblemDetails
    """

    return (
        await asyncio_detailed(
            id=id,
            client=client,
            ids=ids,
            tags=tags,
            include=include,
        )
    ).parsed
