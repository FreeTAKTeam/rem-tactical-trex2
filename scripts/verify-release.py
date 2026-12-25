"""Check the production archives before uploading the release artifact."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
import zipfile

root = Path("dist/ci-release")
checks = []
packages = json.loads((root / "packages.json").read_text())["releases"]
assert len(packages) == 2
for name, source, app_id in [
    ("REM-Tactical", Path("app.json"), 1117629),
    ("REM-Sync", Path("rem-zepp-sync-trex2/app.json"), 1117630),
]:
    app = json.loads(source.read_text(encoding="utf-8"))["app"]
    version = app["version"]["name"]
    assert re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version)
    if name == "REM-Tactical":
        tag = "v" + version
    file = root / f"{name}-{version}-release.zab"
    digest = hashlib.sha256(file.read_bytes()).hexdigest()
    entry, = [item for item in packages if item["filename"] == file.name]
    assert entry["sha256"] == digest and entry["debug"] is False
    with zipfile.ZipFile(file) as archive:
        assert not archive.testzip()
        targets = json.loads(archive.read("manifest.json"))["zpks"]
        assert set(archive.namelist()) == {"manifest.json", *(t["name"] for t in targets)}
        ids = [sorted(p["deviceSource"] for p in t["platforms"]) for t in targets]
        assert sorted(ids) == [[418, 419], [10551552, 10551553, 10551555]]
        for target in targets:
            with zipfile.ZipFile(io.BytesIO(archive.read(target["name"]))) as package:
                assert not package.testzip()
                with zipfile.ZipFile(io.BytesIO(package.read("device.zip"))) as device:
                    assert not device.testzip()
                    config = json.loads(device.read("app.json"))
                    assert config["debug"] is False and config["app"]["appId"] == app_id
                    assert config["app"]["version"] == app["version"]
                    assert config["app"]["appType"] == app["appType"]
                if name == "REM-Sync":
                    with zipfile.ZipFile(io.BytesIO(package.read("app-side.zip"))) as side:
                        assert not side.testzip() and side.namelist()
    checks.append(f"{digest}  {file.name}")

assert len(list(root.glob("*.zab"))) == 2
(root / "SHA256SUMS.txt").write_bytes(("\n".join(checks) + "\n").encode("ascii"))
(root / "RELEASE.md").write_bytes(Path(f"releases/{tag}.md").read_bytes())
if "GITHUB_OUTPUT" in os.environ:
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        print(f"tag={tag}", file=output)
print("Verified", tag, checks)
