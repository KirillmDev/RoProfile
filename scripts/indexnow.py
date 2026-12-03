"""Notify IndexNow after a successful Pages deployment."""
import json
import os
import subprocess
import time
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit

HOST = "roprofile.fun"
KEY = "a92a2efc6e4a4ce0a3dc530ea962d945"
KEY_URL = f"https://{HOST}/{KEY}.txt"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}

def urls(xml):
    result = {el.text.strip() for el in ET.fromstring(xml).findall("s:url/s:loc", NS)}
    if any(urlsplit(u).scheme != "https" or urlsplit(u).netloc != HOST for u in result):
        raise ValueError("Unexpected sitemap host")
    return result

def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()

def select_urls(current, previous, changed):
    """Notify about changed canonical documents, not every CSS/JS/UI release."""
    selected = current ^ previous
    for path in changed:
        if path.startswith("docs/") and path.endswith("index.html"):
            url = "https://" + HOST + "/" + path[len("docs/"):-len("index.html")]
            if url in current | previous:
                selected.add(url)
    # Global indexing directives affect crawler behavior across all pages.
    if any(p in ("docs/robots.txt", "docs/CNAME") for p in changed):
        selected |= current
    return selected

def main():
    current = urls(Path("docs/sitemap.xml").read_text())
    base = os.environ.get("INDEXNOW_BASE", "")
    if base:
        previous = urls(git("show", base + ":docs/sitemap.xml"))
        changed = git("diff", "--name-only", base, "HEAD", "--", "docs").splitlines()
        selected = select_urls(current, previous, changed)
    else:
        selected = current
    if not selected:
        print("No changed public URLs.")
        raise SystemExit(0)

    for attempt in range(12):
        try:
            with urllib.request.urlopen(KEY_URL, timeout=15) as response:
                if response.status == 200 and response.read().decode().strip() == KEY:
                    break
        except (OSError, ValueError):
            pass
        time.sleep(10)
    else:
        raise SystemExit("Public key file unavailable or incorrect; rerun after Pages deployment.")

    for url in sorted(selected):
        print(url)
    payload = json.dumps({"host": HOST, "key": KEY, "keyLocation": KEY_URL, "urlList": sorted(selected)}).encode()
    request = urllib.request.Request("https://www.bing.com/indexnow", data=payload, headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": "RoProfile-IndexNow/1.0"}, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            print(f"Bing IndexNow HTTP {response.status}: {len(selected)} URLs")
            if response.status == 202:
                raise SystemExit("Bing accepted the request, but key validation is pending. The scheduled run will retry.")
            if response.status != 200:
                raise SystemExit("Unexpected response")
    except urllib.error.HTTPError as error:
        raise SystemExit(f"IndexNow HTTP {error.code}: {error.read().decode(errors='replace')}")


if __name__ == "__main__":
    main()
