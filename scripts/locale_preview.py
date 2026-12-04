"""Build non-public localized HTML previews and an exact-string coverage report.

This first stage deliberately never writes into docs or alters the live sitemap.
Untranslated strings remain visible in the report, not silently indexed.
"""
import argparse
from collections import Counter
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urljoin, urlsplit, urlunsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
HOST = "https://roprofile.fun"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
LANGS = ("uk", "ru")
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
RAW = {"script", "style"}
SKIP = {"script", "style", "code", "pre", "textarea"}
SEO_META = {"description", "og:title", "og:description", "og:image:alt",
            "twitter:title", "twitter:description", "twitter:image:alt"}
NEUTRAL = {"RoProfile", "Roblox", "Discord", "API", "JSON", "CSV", "Luau", "Robux",
           "USD", "EUR", "UAH", "UUID", "URL", "ID", "Color3", "CFrame", "UDim2", "Ro", "© 2026 RoProfile", "DevEx"}

def localized(path, lang):
    return ("/" + lang + path) if lang != "en" else path

def source_routes(docs):
    root = ET.parse(docs / "sitemap.xml")
    paths = {}
    for item in root.findall("s:url", NS):
        url = item.findtext("s:loc", namespaces=NS)
        p = urlsplit(url)
        if p.scheme != "https" or p.netloc != "roprofile.fun" or not p.path.endswith("/") or p.query or p.fragment:
            raise ValueError("Unexpected source URL: " + url)
        if p.path.startswith(("/uk/", "/ru/")):
            continue
        if ".." in p.path.split("/") or p.path in paths:
            raise ValueError("Invalid or duplicate path: " + p.path)
        paths[p.path] = docs / p.path.lstrip("/") / "index.html"
    return paths

class Translator:
    def __init__(self, dictionary):
        self.dictionary = dictionary
        self.translated = Counter()
        self.missing = Counter()
        self.neutral = Counter()

    def text(self, value, context="body"):
        key = value.strip()
        if not key or not re.search(r"[A-Za-z]", key) or key in NEUTRAL:
            return value
        if key in self.dictionary and self.dictionary[key]:
            self.translated[context] += 1
            return value.replace(key, self.dictionary[key], 1)
        if key.endswith(" | RoProfile") and key[:-12] in self.dictionary:
            self.translated[context] += 1
            return value.replace(key, self.dictionary[key[:-12]] + " | RoProfile", 1)
        # Keep technical identifiers and URLs intact, without counting them as translation gaps.
        if re.fullmatch(r"(?:https?://\S+|[/@][\w./@#?=&-]+|[A-Z0-9_.-]{1,14})", key):
            self.neutral[context] += 1
            return value
        self.missing[(context, key)] += 1
        return value

class Preview(HTMLParser):
    def __init__(self, path, lang, paths, dictionary):
        super().__init__(convert_charrefs=True)
        self.path, self.lang, self.paths = path, lang, paths
        self.tr = Translator(dictionary)
        self.parts, self.stack = [], []
        self.jsonld = False
        self.jsonparts = []
        self.canonical = HOST + localized(path, lang)

    def href(self, value, translate=True):
        if not value or value.startswith(("#", "mailto:", "tel:", "data:", "javascript:")):
            return value
        p = urlsplit(urljoin(HOST + self.path, value))
        if p.scheme != "https" or p.netloc != "roprofile.fun":
            return value
        path = localized(p.path, self.lang) if translate and p.path in self.paths else p.path
        return urlunsplit(("", "", path, p.query, p.fragment))

    def structured(self, value, key=""):
        if isinstance(value, list):
            return [self.structured(v, key) for v in value]
        if isinstance(value, dict):
            return {k: self.structured(v, k) for k, v in value.items()}
        if not isinstance(value, str):
            return value
        if key == "inLanguage":
            return self.lang
        if key in ("name", "description", "text", "headline"):
            return self.tr.text(value, "jsonld")
        if key in ("@id", "url", "item") and value.startswith(HOST + "/"):
            p = urlsplit(value)
            # Shared publisher/site identity remains global; page/app/breadcrumb are local.
            if p.path in self.paths and p.fragment not in ("project", "website"):
                return HOST + localized(p.path, self.lang) + (("?" + p.query) if p.query else "") + (("#" + p.fragment) if p.fragment else "")
        return value

    def handle_decl(self, decl):
        self.parts.append("<!" + decl + ">")

    def handle_comment(self, data):
        self.parts.append("<!--" + data + "-->")

    def handle_starttag(self, tag, attrs):
        self.start(tag, attrs, False)

    def handle_startendtag(self, tag, attrs):
        self.start(tag, attrs, True)

    def start(self, tag, attrs, selfclosing):
        a = dict(attrs)
        # A wordmark is not the translated label of the profile feature.
        if "brand-accent" in (a.get("class") or "").split():
            a["data-no-translate"] = None
        blocked = any(flag for _, flag in self.stack) or tag in SKIP or "data-no-translate" in a
        if tag == "html":
            a["lang"] = self.lang
        if tag == "script" and a.get("type") == "application/ld+json":
            self.jsonld = True
            self.jsonparts = []
        if tag == "link" and a.get("rel") == "canonical":
            a["href"] = self.canonical
        elif tag == "link" and a.get("rel") == "alternate" and "hreflang" in a:
            return
        elif "href" in a:
            a["href"] = self.href(a["href"], tag == "a")
        if "src" in a:
            a["src"] = self.href(a["src"], False)
            # Use separate cache keys for the opt-in localized runtime.
            if tag == "script" and a["src"].startswith("/assets/preferences.js?"):
                a["src"] = "/assets/preferences.js?v=2.4.2-locale"
            if tag == "script" and a["src"].startswith("/assets/i18n.js?"):
                a["src"] = "/assets/i18n.js?v=2.4.10-locale"
        if tag == "meta":
            key = a.get("name", a.get("property", ""))
            if key in SEO_META and a.get("content"):
                a["content"] = self.tr.text(a["content"], "metadata")
            elif key == "og:url":
                a["content"] = self.canonical
            elif key == "robots":
                return
        if not blocked:
            for attr in ("placeholder", "aria-label", "title", "alt"):
                if a.get(attr):
                    a[attr] = self.tr.text(a[attr], "attributes")
        self.parts.append("<" + tag + "".join(" " + k if v is None else ' ' + k + '="' + escape(v, quote=True) + '"' for k,v in a.items()) + ("/>" if selfclosing else ">"))
        if tag == "head":
            self.parts.append('<meta name="robots" content="noindex,nofollow">')
            self.parts.append('<script src="/assets/locale-navigation.js?v=2" data-locale="' + self.lang + '" data-route="' + escape(self.path, quote=True) + '" data-routes="' + escape(" ".join(sorted(self.paths)), quote=True) + '"></script>')
        if tag not in VOID and not selfclosing:
            self.stack.append((tag, blocked))

    def handle_endtag(self, tag):
        if tag == "script" and self.jsonld:
            raw = "".join(self.jsonparts)
            parsed = self.structured(json.loads(raw))
            self.parts.append(json.dumps(parsed, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"))
            self.jsonld = False
        if tag == "head":
            for lang in ("en", "uk", "ru", "x-default"):
                target = HOST + localized(self.path, "en" if lang == "x-default" else lang)
                self.parts.append('<link rel="alternate" hreflang="' + lang + '" href="' + escape(target, quote=True) + '">')
        self.parts.append("</" + tag + ">")
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, value):
        if self.jsonld:
            self.jsonparts.append(value)
            return
        if self.stack and self.stack[-1][0] in RAW:
            self.parts.append(value)
            return
        if not any(flag for _, flag in self.stack):
            tags = {tag for tag, _ in self.stack}
            context = "title" if "title" in tags else "heading" if "h1" in tags else "body"
            value = self.tr.text(value, context)
        self.parts.append(escape(value, quote=False))

def build(docs, output, dictionaries):
    paths = source_routes(docs)
    report = {"source_pages": len(paths), "preview_pages": 0, "languages": {}}
    for lang in LANGS:
        rows = []
        for path, file in paths.items():
            parser = Preview(path, lang, paths, dictionaries[lang])
            parser.feed(file.read_text(encoding="utf-8"))
            parser.close()
            dest = output / localized(path, lang).lstrip("/") / "index.html"
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text("".join(parser.parts), encoding="utf-8")
            misses = [{"context": c, "text": s, "count": n} for (c,s),n in sorted(parser.tr.missing.items())]
            rows.append({"path": path, "translated": dict(parser.tr.translated), "missing": misses,
                         "missing_occurrences": sum(parser.tr.missing.values()),
                         "seo_missing": sum(n for (c,_),n in parser.tr.missing.items() if c in ("title","metadata","heading","jsonld"))})
            report["preview_pages"] += 1
        report["languages"][lang] = {"pages": rows,
            "pages_with_gaps": sum(bool(row["missing"]) for row in rows),
            "pages_with_seo_gaps": sum(bool(row["seo_missing"]) for row in rows),
            "missing_occurrences": sum(row["missing_occurrences"] for row in rows)}
    (output / "coverage.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    return report

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", required=True, type=Path)
    args = p.parse_args()
    docs = ROOT / "docs"
    output = args.output.resolve()
    if output == docs or docs in output.parents or output in docs.parents:
        raise SystemExit("Preview output must be outside the published docs directory.")
    dictionaries = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
        "import {dictionaries} from './docs/assets/locales.mjs'; console.log(JSON.stringify(dictionaries))"], cwd=ROOT, text=True))
    supplements = json.loads((ROOT / "scripts" / "locale-static-translations.json").read_text(encoding="utf-8"))
    for lang in LANGS:
        dictionaries[lang].update(supplements[lang])
    report = build(docs, output, dictionaries)
    print("Source pages:", report["source_pages"], "| non-public previews:", report["preview_pages"])
    for lang, summary in report["languages"].items():
        print(lang, "pages with gaps:", summary["pages_with_gaps"], "SEO gaps:", summary["pages_with_seo_gaps"],
              "missing occurrences:", summary["missing_occurrences"])

if __name__ == "__main__":
    main()
