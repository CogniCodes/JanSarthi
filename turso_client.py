"""Small Turso HTTP client. Avoids a native libSQL binary on Vercel."""
import json
import os
import urllib.error
import urllib.request


class TursoError(RuntimeError):
    pass


def database_url():
    raw = os.environ.get("TURSO_DATABASE_URL", "").strip()
    if raw.startswith("libsql://"):
        return "https://" + raw[len("libsql://"):]
    return raw


def auth_token():
    return os.environ.get("TURSO_AUTH_TOKEN", "").strip()


def execute(sql, args=None):
    url = database_url()
    token = auth_token()
    if not url:
        raise TursoError("TURSO_DATABASE_URL is not configured")
    if not token:
        raise TursoError("TURSO_AUTH_TOKEN is not configured")

    statement = {"sql": sql}
    if args:
        statement["args"] = [_arg(value) for value in args]
    payload = {"requests": [{"type": "execute", "stmt": statement}]}
    request = urllib.request.Request(
        url.rstrip("/") + "/v2/pipeline",
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            body = json.loads(response.read().decode())
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")
        raise TursoError(f"Turso request failed ({error.code}): {detail}") from error

    results = body.get("results") or []
    if not results:
        raise TursoError("Turso returned no result")
    first = results[0]
    if first.get("type") == "error":
        raise TursoError(first.get("error") or "Turso query failed")
    result = ((first.get("response") or {}).get("result")) or {}
    columns = [column.get("name") for column in result.get("cols") or []]
    rows = []
    for raw_row in result.get("rows") or []:
        values = [_cell(cell) for cell in raw_row]
        rows.append(dict(zip(columns, values)))
    return rows


def _arg(value):
    if value is None:
        return {"type": "null"}
    if isinstance(value, bool):
        return {"type": "integer", "value": str(int(value))}
    if isinstance(value, int):
        return {"type": "integer", "value": str(value)}
    if isinstance(value, float):
        return {"type": "float", "value": value}
    return {"type": "text", "value": str(value)}


def _cell(cell):
    if cell is None or isinstance(cell, (str, int, float)):
        return cell
    if isinstance(cell, dict):
        if cell.get("type") == "null" or "value" not in cell:
            return None
        return cell.get("value")
    return cell
