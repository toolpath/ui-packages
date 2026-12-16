from http import HTTPStatus
from typing import Any
from urllib.parse import quote

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.measure_features_request import MeasureFeaturesRequest
from ...models.measure_features_response import MeasureFeaturesResponse
from ...models.problem_details import ProblemDetails
from ...types import UNSET, Response, Unset


def _get_kwargs(
    id: str,
    *,
    body: MeasureFeaturesRequest | Unset = UNSET,
    idempotency_key: str | Unset = UNSET,
) -> dict[str, Any]:
    headers: dict[str, Any] = {}
    if not isinstance(idempotency_key, Unset):
        headers["Idempotency-Key"] = idempotency_key

    _kwargs: dict[str, Any] = {
        "method": "post",
        "url": "/v1/parts/{id}/measured-features".format(
            id=quote(str(id), safe=""),
        ),
    }

    if not isinstance(body, Unset):
        _kwargs["json"] = body.to_dict()

    headers["Content-Type"] = "application/json"

    _kwargs["headers"] = headers
    return _kwargs


def _parse_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> MeasureFeaturesResponse | ProblemDetails | None:
    if response.status_code == 202:
        response_202 = MeasureFeaturesResponse.from_dict(response.json())

        return response_202

    if response.status_code == 400:
        response_400 = ProblemDetails.from_dict(response.json())

        return response_400

    if response.status_code == 401:
        response_401 = ProblemDetails.from_dict(response.json())

        return response_401

    if response.status_code == 402:
        response_402 = ProblemDetails.from_dict(response.json())

        return response_402

    if response.status_code == 403:
        response_403 = ProblemDetails.from_dict(response.json())

        return response_403

    if response.status_code == 404:
        response_404 = ProblemDetails.from_dict(response.json())

        return response_404

    if response.status_code == 409:
        response_409 = ProblemDetails.from_dict(response.json())

        return response_409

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
) -> Response[MeasureFeaturesResponse | ProblemDetails]:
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
    body: MeasureFeaturesRequest | Unset = UNSET,
    idempotency_key: str | Unset = UNSET,
) -> Response[MeasureFeaturesResponse | ProblemDetails]:
    """Measure features

     Queues detailed machining datasheets for features stated by their direction, regions and,
    optionally, type, which the part need not list: features of your own, read as the kernel reads them.
    Answers one measured feature per feature stated, in order; read them with **Get measured features**
    (`GET /v1/parts/{id}/measured-features`). A feature stated before is the same measured feature: one
    already measured or refused, or being measured by a job still queued or running, is answered as it
    is, and a request of only such features queues nothing and is not metered (`jobId` null). A refusal
    that says nothing about the feature is not kept: one refused as `PreparationMismatch`, or as
    `Unresolved` with the code `fallback_budget_spent`, is measured again when stated again. Where a job
    is queued, wait for it with **Stream job updates** (`GET /v1/jobs/{id}/events`). A metered request
    counts as one DFM use, whatever its number of features. A request repeated with its Idempotency-Key
    answers its first job, however the part or its features have changed since.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        idempotency_key (str | Unset):  Example: measure-123.
        body (MeasureFeaturesRequest | Unset): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is
            listed in the release notes, so check them before upgrading.

            Features of a part, stated by region index, to measure without planning: a datasheet and
            contours for each, as a part feature has. At most 5000 features, of at most 100
            directions, holding at most 20,000 region indices in all.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[MeasureFeaturesResponse | ProblemDetails]
    """

    kwargs = _get_kwargs(
        id=id,
        body=body,
        idempotency_key=idempotency_key,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    body: MeasureFeaturesRequest | Unset = UNSET,
    idempotency_key: str | Unset = UNSET,
) -> MeasureFeaturesResponse | ProblemDetails | None:
    """Measure features

     Queues detailed machining datasheets for features stated by their direction, regions and,
    optionally, type, which the part need not list: features of your own, read as the kernel reads them.
    Answers one measured feature per feature stated, in order; read them with **Get measured features**
    (`GET /v1/parts/{id}/measured-features`). A feature stated before is the same measured feature: one
    already measured or refused, or being measured by a job still queued or running, is answered as it
    is, and a request of only such features queues nothing and is not metered (`jobId` null). A refusal
    that says nothing about the feature is not kept: one refused as `PreparationMismatch`, or as
    `Unresolved` with the code `fallback_budget_spent`, is measured again when stated again. Where a job
    is queued, wait for it with **Stream job updates** (`GET /v1/jobs/{id}/events`). A metered request
    counts as one DFM use, whatever its number of features. A request repeated with its Idempotency-Key
    answers its first job, however the part or its features have changed since.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        idempotency_key (str | Unset):  Example: measure-123.
        body (MeasureFeaturesRequest | Unset): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is
            listed in the release notes, so check them before upgrading.

            Features of a part, stated by region index, to measure without planning: a datasheet and
            contours for each, as a part feature has. At most 5000 features, of at most 100
            directions, holding at most 20,000 region indices in all.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        MeasureFeaturesResponse | ProblemDetails
    """

    return sync_detailed(
        id=id,
        client=client,
        body=body,
        idempotency_key=idempotency_key,
    ).parsed


async def asyncio_detailed(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    body: MeasureFeaturesRequest | Unset = UNSET,
    idempotency_key: str | Unset = UNSET,
) -> Response[MeasureFeaturesResponse | ProblemDetails]:
    """Measure features

     Queues detailed machining datasheets for features stated by their direction, regions and,
    optionally, type, which the part need not list: features of your own, read as the kernel reads them.
    Answers one measured feature per feature stated, in order; read them with **Get measured features**
    (`GET /v1/parts/{id}/measured-features`). A feature stated before is the same measured feature: one
    already measured or refused, or being measured by a job still queued or running, is answered as it
    is, and a request of only such features queues nothing and is not metered (`jobId` null). A refusal
    that says nothing about the feature is not kept: one refused as `PreparationMismatch`, or as
    `Unresolved` with the code `fallback_budget_spent`, is measured again when stated again. Where a job
    is queued, wait for it with **Stream job updates** (`GET /v1/jobs/{id}/events`). A metered request
    counts as one DFM use, whatever its number of features. A request repeated with its Idempotency-Key
    answers its first job, however the part or its features have changed since.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        idempotency_key (str | Unset):  Example: measure-123.
        body (MeasureFeaturesRequest | Unset): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is
            listed in the release notes, so check them before upgrading.

            Features of a part, stated by region index, to measure without planning: a datasheet and
            contours for each, as a part feature has. At most 5000 features, of at most 100
            directions, holding at most 20,000 region indices in all.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[MeasureFeaturesResponse | ProblemDetails]
    """

    kwargs = _get_kwargs(
        id=id,
        body=body,
        idempotency_key=idempotency_key,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    id: str,
    *,
    client: AuthenticatedClient | Client,
    body: MeasureFeaturesRequest | Unset = UNSET,
    idempotency_key: str | Unset = UNSET,
) -> MeasureFeaturesResponse | ProblemDetails | None:
    """Measure features

     Queues detailed machining datasheets for features stated by their direction, regions and,
    optionally, type, which the part need not list: features of your own, read as the kernel reads them.
    Answers one measured feature per feature stated, in order; read them with **Get measured features**
    (`GET /v1/parts/{id}/measured-features`). A feature stated before is the same measured feature: one
    already measured or refused, or being measured by a job still queued or running, is answered as it
    is, and a request of only such features queues nothing and is not metered (`jobId` null). A refusal
    that says nothing about the feature is not kept: one refused as `PreparationMismatch`, or as
    `Unresolved` with the code `fallback_budget_spent`, is measured again when stated again. Where a job
    is queued, wait for it with **Stream job updates** (`GET /v1/jobs/{id}/events`). A metered request
    counts as one DFM use, whatever its number of features. A request repeated with its Idempotency-Key
    answers its first job, however the part or its features have changed since.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        id (str):  Example: 0195f02c-4b4a-7b5d-9b6e-8f139d5e2820.
        idempotency_key (str | Unset):  Example: measure-123.
        body (MeasureFeaturesRequest | Unset): **Experimental.** Available now and still gaining
            functionality. It may change in breaking ways in a minor API release; each such change is
            listed in the release notes, so check them before upgrading.

            Features of a part, stated by region index, to measure without planning: a datasheet and
            contours for each, as a part feature has. At most 5000 features, of at most 100
            directions, holding at most 20,000 region indices in all.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        MeasureFeaturesResponse | ProblemDetails
    """

    return (
        await asyncio_detailed(
            id=id,
            client=client,
            body=body,
            idempotency_key=idempotency_key,
        )
    ).parsed
