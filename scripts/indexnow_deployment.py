"""Verify real public files instead of relying on Pages workflow visibility."""
import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import time
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit, quote

HOST = "roprofile.fun"
KEY = "a92a2efc6e4a4ce0a3dc530ea962d945"
MARKER = "Verify live files and last confirmed submission"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}

def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()

def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/{path}"], text=True))

def prior_confirmed(target):
    if os.environ.get("INDEXNOW_FULL", "").lower() == "true":
        return ""
    runs = api("actions/workflows/indexnow.yml/runs?branch=main&status=success&per_page=100")["workflow_runs"]
    for run in runs:
        sha = run["head_sha"]
        try:
            subprocess.check_call(["git", "merge-base", "--is-ancestor", sha, target], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if (MARKER in git("show", sha + ":.github/workflows/indexnow.yml")
                    and f'KEY = "{KEY}"' in git("show", sha + ":scripts/indexnow_deployment.py")):
                return sha
        except subprocess.CalledProcessError:
            continue
    return ""

def public_url(path):
    rel = path.removeprefix("docs/")
    if rel == "index.html" or rel.endswith("/index.html"):
        rel = rel.removesuffix("index.html")
    return f"https://{HOST}/" + quote(rel, safe="/")

def verification_paths(sitemap, changed, full=True):
    files = {"docs/sitemap.xml", f"docs/{KEY}.txt", "docs/index.html"}
    for node in ET.fromstring(sitemap).findall("s:url/s:loc", NS):
        parsed = urlsplit(node.text.strip())
        if parsed.scheme != "https" or parsed.netloc != HOST or not parsed.path.endswith("/"):
            raise ValueError("Unexpected sitemap URL")
        path = "docs/" + parsed.path.lstrip("/") + "index.html"
        if full or path in changed:
            files.add(path)
    files.update(p for p in changed if (p.startswith("docs/assets/") and p.endswith((".js", ".mjs", ".css"))) or p in ("docs/favicon.png", "docs/robots.txt"))
    return sorted(files)

def equivalent(path, actual, expected):
    if path.endswith((".html", ".xml", ".txt", ".js", ".mjs", ".css")):
        return actual.replace(b"\r\n", b"\n").strip() == expected.replace(b"\r\n", b"\n").strip()
    return actual == expected

def check_file(path, revision):
    expected = Path(path).read_bytes()
    req = urllib.request.Request(public_url(path) + "?indexnow_check=" + revision[:12], headers={"Cache-Control":"no-cache", "User-Agent":"RoProfile-IndexNow/2.0"})
    try:
        with urllib.request.urlopen(req, timeout=12) as response:
            return response.status == 200 and equivalent(path, response.read(len(expected)+4096), expected)
    except OSError:
        return False

def wait_for_publication(files, revision):
    remaining = list(files)
    for attempt in range(30):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            verified = list(pool.map(lambda p: check_file(p, revision), remaining))
        remaining = [p for p, ok in zip(remaining, verified) if not ok]
        if not remaining:
            print(f"Publication verified directly: {len(files)} files match {revision[:12]}", flush=True)
            return
        print(f"Waiting for public files ({attempt+1}/30): {', '.join(remaining[:6])}", flush=True)
        time.sleep(15)
    raise SystemExit("Public files did not match the expected revision; no URLs sent.")

def main():
    revision = git("rev-parse", "HEAD")
    base = prior_confirmed(revision)
    changed = git("diff", "--name-only", base, revision, "--", "docs").splitlines() if base else []
    if not base or changed:
        files = verification_paths(Path("docs/sitemap.xml").read_bytes(), changed, full=not base)
        # Removed shared assets are not required to exist; sitemap pages and key must.
        files = [p for p in files if Path(p).is_file() or not p.startswith("docs/assets/")]
        wait_for_publication(files, revision)
    print("Last confirmed submission:", base or "none (initial sync)", flush=True)
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        output.write(f"base={base}\n")

if __name__ == "__main__":
    main()
