"""Build a milestone from Git in isolation. Default mode verifies without overwriting."""
import argparse
import csv
import hashlib
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("name", help="Milestone tag, e.g. ep01-m01")
parser.add_argument("--save", action="store_true", help="Create a new record once")
args = parser.parse_args()
if not re.fullmatch(r"ep[0-9]+-m[0-9]+", args.name):
    parser.error("Use a milestone tag such as ep01-m01.")
record = HERE / args.name
meta = json.loads((record / "milestone.json").read_text())
manifest = record / "SHA256SUMS"
if args.save and manifest.exists():
    raise SystemExit("Already frozen. Use a new milestone name.")


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def build(commit, label, folder, out, patch=None):
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Pin a full commit hash.")
    folder.mkdir()
    # Export only the game. Never copy the developer's local files or node_modules.
    files = [".gitignore", "README.md", "index.html", "package.json", "package-lock.json"]
    files += git("ls-tree", "-r", "--name-only", commit, "src").decode().splitlines()
    for name in files:
        path = folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(git("show", commit + ":" + name))
    if patch:
        subprocess.run(["git", "apply", "--no-index", str(patch)], cwd=folder, check=True)
    with zipfile.ZipFile(out / (label + "-source.zip"), "w") as archive:
        for name in sorted(files):
            archive.writestr(zipfile.ZipInfo(name), (folder / name).read_bytes())

    subprocess.run(["npm", "ci", "--prefer-offline", "--no-audit", "--no-fund"],
                   cwd=folder, check=True)
    subprocess.run(["node_modules/.bin/vite", "build"], cwd=folder, check=True)
    dist = folder / "dist"
    html = (dist / "index.html").read_text()
    bundle, = (dist / "assets").glob("*.js")
    script = bundle.read_text()
    license_text = (folder / "node_modules/three/LICENSE").read_text()
    tag = f'<script type="module" crossorigin src="/assets/{bundle.name}"></script>'
    if tag not in html or "</script" in script.lower() or len(list(dist.rglob("*.*"))) != 2:
        raise ValueError("Only self-contained single-bundle games are supported.")
    print(label, bundle.name, hashlib.sha256(bundle.read_bytes()).hexdigest())
    offline = html.replace(tag, f'<script type="module">\n/* {license_text} */\n{script}\n</script>')
    (out / (label + ".html")).write_text(offline)


if git("rev-parse", "refs/tags/" + args.name + "^{commit}").decode().strip() != meta["commit"]:
    raise SystemExit("Tag and recorded commit do not match.")
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    out = root / "package"
    out.mkdir()
    for name in ("milestone.json", "usage.csv", "restore-draft.patch"):
        if (record / name).exists():
            (out / name).write_bytes((record / name).read_bytes())
    before = meta["before_commit"]
    build(before or meta["commit"], "before", root / "first", out,
          None if before else record / "restore-draft.patch")
    build(meta["commit"], "after", root / "last", out)
    with (out / "usage.csv").open() as f:
        rows = list(csv.DictReader(f))
    if not 1 <= meta["last_code_turn"] <= len(rows) == len(meta["turns"]):
        raise ValueError("Match turn labels and cutoff to the recorded usage.")
    for row in rows:
        if int(row["cached_input"]) + int(row["new_input"]) + int(row["output"]) != int(row["total"]):
            raise ValueError("Inconsistent token totals.")
    data = json.dumps(dict(meta, name=args.name, rows=rows)).replace("<", r"\u003c")
    (out / "index.html").write_text((HERE / "template.html").read_text().replace("/*RECORD*/null", data))
    sums = "".join(f"{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.name}\n" for f in sorted(out.iterdir()))
    if args.save:
        for f in out.iterdir():
            if (record / f.name).exists() and f.read_bytes() != (record / f.name).read_bytes():
                raise SystemExit(f"Would overwrite {f.name}. Aborting.")
        for f in out.iterdir():
            if not (record / f.name).exists():
                (record / f.name).write_bytes(f.read_bytes())
        manifest.write_text(sums)
        print("Saved", record)
    else:
        if manifest.read_text() != sums:
            raise SystemExit("Rebuild differs from the saved checksums.")
        for f in out.iterdir():
            if (record / f.name).read_bytes() != f.read_bytes():
                raise SystemExit(f"Local record differs from rebuild: {f.name}")
        print("Rebuilt and verified", record)
