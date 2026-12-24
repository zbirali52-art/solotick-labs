#!/usr/bin/env python3
"""Package and deploy SoloTick Labs static web build to Netlify REST API."""

import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
INCLUDE_TOP = {
    "index.html",
    "styles.css",
    "app.js",
    "webgl-bg.js",
    "tailwind.css",
    "netlify.toml",
    "manifest.webmanifest",
}
INCLUDE_DIRS = {"fonts", "images", "lib"}


def build_zip_bytes() -> tuple[bytes, list[str]]:
    buf = io.BytesIO()
    included: list[str] = []
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for name in sorted(INCLUDE_TOP):
            p = ROOT / name
            if p.is_file():
                zf.write(p, arcname=name)
                included.append(name)
        for dname in sorted(INCLUDE_DIRS):
            dpath = ROOT / dname
            if dpath.is_dir():
                for f in sorted(dpath.rglob("*")):
                    if f.is_file():
                        rel = f.relative_to(ROOT).as_posix()
                        zf.write(f, arcname=rel)
                        included.append(rel)
    return buf.getvalue(), included


def api_request(url: str, token: str, data: bytes | None = None, content_type: str | None = None, method: str = "GET") -> dict:
    headers = {
        "Authorization": f"Bearer {token}",
        "User-Agent": "SoloTick-Labs-Deployer",
    }
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> int:
    zip_bytes, included = build_zip_bytes()
    print(f"Packaged {len(included)} files ({len(zip_bytes)} bytes):")
    for f in included:
        print(f"  - {f}")

    if "--dry-run" in sys.argv:
        return 0

    token = os.environ.get("NETLIFY_TOKEN", "").strip()
    if not token:
        print("ERROR: NETLIFY_TOKEN environment variable not set", file=sys.stderr)
        return 1

    site_id = os.environ.get("NETLIFY_SITE_ID", "").strip() or "d83d9405-f4ad-454d-aae6-1024e2acb686"
    site_data = None
    if site_id:
        try:
            site_data = api_request(f"https://api.netlify.com/api/v1/sites/{site_id}", token)
        except urllib.error.HTTPError:
            site_data = None

    if not site_data:
        for candidate in ["solotick-labs", "solotick-labs-in", None]:
            payload = {"name": candidate} if candidate else {}
            try:
                site_data = api_request(
                    "https://api.netlify.com/api/v1/sites",
                    token,
                    data=json.dumps(payload).encode("utf-8"),
                    content_type="application/json",
                    method="POST",
                )
                break
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="ignore")
                if e.code == 422 and candidate is not None:
                    print(f"Subdomain '{candidate}' unavailable, trying fallback...")
                    continue
                print(f"ERROR creating site ({e.code}): {body}", file=sys.stderr)
                return 1

    site_id = site_data["id"]
    site_name = site_data.get("name")
    print(f"Target Netlify site: {site_name} (ID: {site_id})")

    deploy = api_request(
        f"https://api.netlify.com/api/v1/sites/{site_id}/deploys",
        token,
        data=zip_bytes,
        content_type="application/zip",
        method="POST",
    )
    deploy_id = deploy["id"]
    for _ in range(15):
        state_data = api_request(f"https://api.netlify.com/api/v1/deploys/{deploy_id}", token)
        if state_data.get("state") == "ready":
            deploy = state_data
            break
        time.sleep(1.5)

    live_url = deploy.get("ssl_url") or deploy.get("url")
    admin_url = deploy.get("admin_url")
    print(f"Live URL: {live_url}")
    print(f"Admin URL: {admin_url}")

    for route in ["/", "/styles.css", "/tailwind.css", "/app.js", "/webgl-bg.js", "/images/favicon.svg"]:
        r = urllib.request.urlopen(f"{live_url}{route}", timeout=15)
        print(f"Verify {route}: HTTP {r.status} ({len(r.read())} bytes)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
