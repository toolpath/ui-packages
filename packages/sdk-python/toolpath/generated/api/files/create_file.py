from http import HTTPStatus
from typing import Any

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.create_file_response import CreateFileResponse
from ...models.problem_details import ProblemDetails
from ...types import UNSET, Response


def _get_kwargs(
    *,
    filename: str,
) -> dict[str, Any]:

    params: dict[str, Any] = {}

    params["filename"] = filename

    params = {k: v for k, v in params.items() if v is not UNSET and v is not None}

    _kwargs: dict[str, Any] = {
        "method": "post",
        "url": "/v1/files",
        "params": params,
    }

    return _kwargs


def _parse_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> CreateFileResponse | ProblemDetails | None:
    if response.status_code == 201:
        response_201 = CreateFileResponse.from_dict(response.json())

        return response_201

    if response.status_code == 400:
        response_400 = ProblemDetails.from_dict(response.json())

        return response_400

    if response.status_code == 401:
        response_401 = ProblemDetails.from_dict(response.json())

        return response_401

    if response.status_code == 403:
        response_403 = ProblemDetails.from_dict(response.json())

        return response_403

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
) -> Response[CreateFileResponse | ProblemDetails]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    *,
    client: AuthenticatedClient | Client,
    filename: str,
) -> Response[CreateFileResponse | ProblemDetails]:
    """Upload a file

     Creates a CAD file and returns a short-lived URL for uploading it. Use a file rather than **Upload a
    part** when the file may hold more than one solid body — a part beside its stock, or several parts:
    upload it to the URL, run **Inspect a file** (`PATCH /v1/files/{id}`) to list its bodies, then
    **Make parts from a file** (`POST /v1/files/{id}/parts`). A file is one upload: uploading again once
    inspection has been asked for is not supported, even of the same file, and the next request may be
    refused with `file_source_changed`. Create a new file for a new upload.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        filename (str): Name of the CAD file you are about to upload. The extension selects the
            reader, so it must match the file you send: `.step`/`.stp`,
            `.x_t`/`.x_b`/`.xmt_txt`/`.xmt_bin`, `.sldprt`, `.catpart`, `.model` (CATIA V4,
            experimental), `.prt`, `.igs`/`.iges`, `.ipt`, `.par`, `.sat`/`.sab`, or `.3dm`. A name
            with no extension, or one no reader is chosen for, is refused. Example: assembly.step.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[CreateFileResponse | ProblemDetails]
    """

    kwargs = _get_kwargs(
        filename=filename,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    *,
    client: AuthenticatedClient | Client,
    filename: str,
) -> CreateFileResponse | ProblemDetails | None:
    """Upload a file

     Creates a CAD file and returns a short-lived URL for uploading it. Use a file rather than **Upload a
    part** when the file may hold more than one solid body — a part beside its stock, or several parts:
    upload it to the URL, run **Inspect a file** (`PATCH /v1/files/{id}`) to list its bodies, then
    **Make parts from a file** (`POST /v1/files/{id}/parts`). A file is one upload: uploading again once
    inspection has been asked for is not supported, even of the same file, and the next request may be
    refused with `file_source_changed`. Create a new file for a new upload.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        filename (str): Name of the CAD file you are about to upload. The extension selects the
            reader, so it must match the file you send: `.step`/`.stp`,
            `.x_t`/`.x_b`/`.xmt_txt`/`.xmt_bin`, `.sldprt`, `.catpart`, `.model` (CATIA V4,
            experimental), `.prt`, `.igs`/`.iges`, `.ipt`, `.par`, `.sat`/`.sab`, or `.3dm`. A name
            with no extension, or one no reader is chosen for, is refused. Example: assembly.step.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        CreateFileResponse | ProblemDetails
    """

    return sync_detailed(
        client=client,
        filename=filename,
    ).parsed


async def asyncio_detailed(
    *,
    client: AuthenticatedClient | Client,
    filename: str,
) -> Response[CreateFileResponse | ProblemDetails]:
    """Upload a file

     Creates a CAD file and returns a short-lived URL for uploading it. Use a file rather than **Upload a
    part** when the file may hold more than one solid body — a part beside its stock, or several parts:
    upload it to the URL, run **Inspect a file** (`PATCH /v1/files/{id}`) to list its bodies, then
    **Make parts from a file** (`POST /v1/files/{id}/parts`). A file is one upload: uploading again once
    inspection has been asked for is not supported, even of the same file, and the next request may be
    refused with `file_source_changed`. Create a new file for a new upload.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        filename (str): Name of the CAD file you are about to upload. The extension selects the
            reader, so it must match the file you send: `.step`/`.stp`,
            `.x_t`/`.x_b`/`.xmt_txt`/`.xmt_bin`, `.sldprt`, `.catpart`, `.model` (CATIA V4,
            experimental), `.prt`, `.igs`/`.iges`, `.ipt`, `.par`, `.sat`/`.sab`, or `.3dm`. A name
            with no extension, or one no reader is chosen for, is refused. Example: assembly.step.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[CreateFileResponse | ProblemDetails]
    """

    kwargs = _get_kwargs(
        filename=filename,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    *,
    client: AuthenticatedClient | Client,
    filename: str,
) -> CreateFileResponse | ProblemDetails | None:
    """Upload a file

     Creates a CAD file and returns a short-lived URL for uploading it. Use a file rather than **Upload a
    part** when the file may hold more than one solid body — a part beside its stock, or several parts:
    upload it to the URL, run **Inspect a file** (`PATCH /v1/files/{id}`) to list its bodies, then
    **Make parts from a file** (`POST /v1/files/{id}/parts`). A file is one upload: uploading again once
    inspection has been asked for is not supported, even of the same file, and the next request may be
    refused with `file_source_changed`. Create a new file for a new upload.

    **Experimental.** Available now and still gaining functionality. It may change in breaking ways in a
    minor API release; each such change is listed in the release notes, so check them before upgrading.

    Args:
        filename (str): Name of the CAD file you are about to upload. The extension selects the
            reader, so it must match the file you send: `.step`/`.stp`,
            `.x_t`/`.x_b`/`.xmt_txt`/`.xmt_bin`, `.sldprt`, `.catpart`, `.model` (CATIA V4,
            experimental), `.prt`, `.igs`/`.iges`, `.ipt`, `.par`, `.sat`/`.sab`, or `.3dm`. A name
            with no extension, or one no reader is chosen for, is refused. Example: assembly.step.

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        CreateFileResponse | ProblemDetails
    """

    return (
        await asyncio_detailed(
            client=client,
            filename=filename,
        )
    ).parsed
