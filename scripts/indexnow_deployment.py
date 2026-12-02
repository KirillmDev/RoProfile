"""Wait for matching published docs, then select the last confirmed IndexNow run."""
import json
import os
import subprocess
import time

REPO = os.environ.get("GITHUB_REPOSITORY", "")
MARKER = "scripts/indexnow_deployment.py"

def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()

def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/{path}"], text=True))

def docs_tree(sha):
    try:
        return git("rev-parse", "--verify", sha + ":docs")
    except subprocess.CalledProcessError:
        return None

def matching_deployment(runs, target_tree):
    for run in runs:
        if run.get("name") == "pages build and deployment" and run.get("conclusion") == "success":
            # Only the most recent successful deployment represents the live site.
            return run if docs_tree(run["head_sha"]) == target_tree else None
    return None

def prior_confirmed(runs, target):
    for run in runs:
        sha = run["head_sha"]
        try:
            subprocess.check_call(["git", "merge-base", "--is-ancestor", sha, target], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            workflow = git("show", sha + ":.github/workflows/indexnow.yml")
            if MARKER in workflow and docs_tree(sha):
                return sha
        except subprocess.CalledProcessError:
            continue
    return ""

def main():
    target = git("rev-parse", "HEAD")
    target_tree = docs_tree(target)
    if not target_tree:
        raise SystemExit("No docs tree")
    for attempt in range(24):
        git("fetch", "--quiet", "origin", "main")
        latest = git("rev-parse", "origin/main")
        if docs_tree(latest) != target_tree:
            raise SystemExit("A newer website revision exists; its own push or scheduled run will handle it.")
        runs = api("actions/runs?branch=main&status=success&per_page=100")["workflow_runs"]
        deployment = matching_deployment(runs, target_tree)
        if deployment:
            print("Matching successful Pages deployment:", deployment["html_url"], flush=True)
            break
        print(f"Waiting for matching Pages deployment ({attempt + 1}/24)", flush=True)
        time.sleep(15)
    else:
        raise SystemExit("No matching successful Pages deployment; scheduled run will retry.")
    base = ""
    if os.environ.get("INDEXNOW_FULL", "").lower() != "true":
        runs = api("actions/workflows/indexnow.yml/runs?branch=main&status=success&per_page=100")["workflow_runs"]
        base = prior_confirmed(runs, target)
    print("Last confirmed submission:", base or "none (initial synchronization)", flush=True)
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        output.write(f"base={base}\n")

if __name__ == "__main__":
    main()
