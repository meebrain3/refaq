#!/usr/bin/env python3
"""يبني ota-manifest.json و ui.zip من مجلد dist بعد البناء."""
import hashlib
import json
import os
import time
import zipfile

DIST = os.environ.get("DIST_DIR", "dist")
OUT_MANIFEST = os.environ.get("OTA_MANIFEST", "ota-manifest.json")
OUT_ZIP = os.environ.get("OTA_ZIP", "ui.zip")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    files = []
    for root, _dirs, names in os.walk(DIST):
        for name in sorted(names):
            full = os.path.join(root, name)
            rel = os.path.relpath(full, DIST).replace(os.sep, "/")
            data = open(full, "rb").read()
            files.append({"path": rel, "sha256": sha256_bytes(data), "size": len(data)})

    if not any(f["path"] == "index.html" for f in files):
        raise SystemExit("dist/index.html مش موجود — البناء فشل")

    with zipfile.ZipFile(OUT_ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for f in files:
            zf.write(os.path.join(DIST, f["path"]), f["path"])

    zip_bytes = open(OUT_ZIP, "rb").read()
    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    sha = (os.environ.get("GITHUB_SHA") or "")[:7]
    version = f"{stamp}-{sha}" if sha else stamp

    manifest = {
        "version": version,
        "built_at": stamp,
        "git_sha": sha,
        "entry": "index.html",
        "count": len(files),
        "zip_sha256": sha256_bytes(zip_bytes),
        "zip_size": len(zip_bytes),
        "files": files,
    }
    with open(OUT_MANIFEST, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)

    print(f"version={version} files={len(files)} zip={len(zip_bytes)} bytes")


if __name__ == "__main__":
    main()
