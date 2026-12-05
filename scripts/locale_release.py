"""Generate a complete release in a separate directory; never mutate source docs.

The release is suitable for the existing GitHub Pages branch/docs publishing
configuration. Rebuild from the English sources, not from translated HTML.
"""
import argparse
from datetime import date
from html import escape
import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET

from locale_preview import ROOT, HOST, LANGS, NS, build, localized, source_routes

BEGIN = "<!-- RP-LOCALE-HEAD:START -->"
END = "<!-- RP-LOCALE-HEAD:END -->"
XHTML = "http://www.w3.org/1999/xhtml"
SITEMAP = NS["s"]

def clean_head(html):
    return re.sub(re.escape(BEGIN) + r"[\s\S]*?" + re.escape(END), "", html)

def alternatives(path):
    return [(lang, HOST + localized(path, lang if lang != "x-default" else "en"))
            for lang in ("en", "uk", "ru", "x-default")]

def runtime(path, lang, paths):
    return '<script src="/assets/locale-navigation.js?v=2" data-locale="' + lang + '" data-route="' + escape(path, quote=True) + '" data-routes="' + escape(" ".join(sorted(paths)), quote=True) + '"></script>'

def versions(html):
    return re.sub(r'/assets/i18n\.js\?v=[\w.-]+', '/assets/i18n.js?v=2.4.11', html)

def english(html, path, paths):
    html = clean_head(html)
    links = "".join('<link rel="alternate" hreflang="' + lang + '" href="' + escape(url, quote=True) + '">' for lang, url in alternatives(path))
    # Keep charset and existing meta layout in place; initialize before preferences.
    marker = BEGIN + runtime(path, "en", paths) + links + END
    html, n = re.subn(r'(?=<script[^>]*src="/assets/preferences\.js\?)', lambda _: marker, html, count=1)
    if n != 1:
        raise ValueError("Missing preference script: " + path)
    return versions(html)

def public_html(html, lang):
    if html.count('<meta name="robots" content="noindex,nofollow">') != 1:
        raise ValueError("Expected one preview robots tag")
    html = html.replace('<meta name="robots" content="noindex,nofollow">', '<meta name="robots" content="index,follow,max-image-preview:large">', 1)
    # Changelog spans already contain approved translations. Expose the correct
    # one even without JavaScript, preserving the runtime's language attributes.
    def release_span(m):
        tag = re.sub(r'\s+hidden(?:="[^"]*")?(?=[\s>])', '', m.group(0))
        return tag if m.group(1) == lang else tag[:-1] + ' hidden>'
    html = re.sub(r'<span\b[^>]*\bdata-release-lang="(en|uk|ru)"[^>]*>', release_span, html)
    return versions(html)

def sitemap(source, paths, output, release_date):
    tree = ET.parse(source)
    dates = {}
    for item in tree.findall("s:url", NS):
        url = item.findtext("s:loc", namespaces=NS)
        dates[url] = item.findtext("s:lastmod", namespaces=NS) or release_date
    ET.register_namespace("", SITEMAP)
    ET.register_namespace("xhtml", XHTML)
    root = ET.Element("{" + SITEMAP + "}urlset")
    for path in paths:
        for lang in ("en", "uk", "ru"):
            url = HOST + localized(path, lang)
            item = ET.SubElement(root, "{" + SITEMAP + "}url")
            ET.SubElement(item, "{" + SITEMAP + "}loc").text = url
            ET.SubElement(item, "{" + SITEMAP + "}lastmod").text = dates.get(url, release_date)
            for code, href in alternatives(path):
                ET.SubElement(item, "{" + XHTML + "}link", {"rel": "alternate", "hreflang": code, "href": href})
    ET.indent(root, space="  ")
    ET.ElementTree(root).write(output, encoding="UTF-8", xml_declaration=True)

def dictionaries():
    d = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
        "import {dictionaries} from './docs/assets/locales.mjs'; console.log(JSON.stringify(dictionaries))"], cwd=ROOT, text=True))
    extra = json.loads((ROOT/"scripts/locale-static-translations.json").read_text(encoding="utf-8"))
    for lang in LANGS:
        d[lang].update(extra[lang])
    return d

def offline_pack(output):
    worker = output/"service-worker.js"
    if not worker.exists():
        return
    text = worker.read_text(encoding="utf-8")
    # Keep the explicit offline allowlist and add only their locale
    # variants. Never cache Workspace, Explorer, OAuth or API responses.
    text = re.sub(r'\n// RP-LOCALE-OFFLINE:START[\s\S]*?// RP-LOCALE-OFFLINE:END\n', '', text)
    marker = 'self.addEventListener("install"'
    if marker not in text:
        raise ValueError("Missing offline install handler")
    block = '''
// RP-LOCALE-OFFLINE:START
for(const path of [...PAGES])for(const lang of ["uk","ru"])PAGES.add("/"+lang+path);
for(const path of ["/assets/locale-navigation.js?v=2","/assets/preferences.js?v=2.4.4","/assets/i18n.js?v=2.4.11"])ASSETS.add(path);
// RP-LOCALE-OFFLINE:END
'''
    text = text.replace(marker, block + marker, 1)
    worker.write_text(text, encoding="utf-8")

def localized_guides():
    script = '''
import {studioRoutes,studioPath} from "./docs/assets/studio-routes.mjs";
import {tradingRoutes,tradingPath} from "./docs/assets/trading-routes.mjs";
import {renderStudioGuide} from "./scripts/render-studio-pages.mjs";
import {renderTradingGuide} from "./scripts/render-trading-pages.mjs";
const results={};
for(const lang of ["uk","ru"]){
 results[lang]={};
 for(const tool of studioRoutes)results[lang][studioPath(tool.id)]=renderStudioGuide(tool.id,lang);
 for(const tool of tradingRoutes)results[lang][tradingPath(tool.id)]=renderTradingGuide(tool.id,lang);
}
console.log(JSON.stringify(results));
'''
    return json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", script], cwd=ROOT, text=True
    ))


def generate(docs, output, d, release_date):
    if output.exists():
        raise ValueError("Build output must not exist")
    paths = source_routes(docs)
    with TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        # Remove previously generated English head fragments before translation.
        source = tmp/"source"
        source.mkdir()
        shutil.copyfile(docs/"sitemap.xml", source/"sitemap.xml")
        for path, file in paths.items():
            dest = source/path.lstrip("/")/"index.html"
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(clean_head(file.read_text(encoding="utf-8")), encoding="utf-8")
        previews = tmp/"previews"
        report = build(source, previews, d)
        if any(x["missing_occurrences"] for x in report["languages"].values()):
            for lang, summary in report["languages"].items():
                print(lang, "translation gaps:", summary["missing_occurrences"])
                for row in summary["pages"]:
                    for gap in row["missing"]:
                        print(row["path"], gap["context"], gap["text"])
            raise ValueError("Incomplete translation coverage: release blocked")
        shutil.copytree(docs, output, ignore=shutil.ignore_patterns(".git"))
        for lang in LANGS:
            if (output/lang).exists():
                shutil.rmtree(output/lang)
        guides = localized_guides()
        for path in paths:
            dest = output/path.lstrip("/")/"index.html"
            dest.write_text(english(clean_head(paths[path].read_text(encoding="utf-8")), path, paths), encoding="utf-8")
            preference = re.search(r'/assets/preferences\.js\?v=[\w.-]+', paths[path].read_text(encoding="utf-8"))
            for lang in LANGS:
                dest = output/localized(path,lang).lstrip("/")/"index.html"
                dest.parent.mkdir(parents=True, exist_ok=True)
                html = public_html((previews/localized(path,lang).lstrip("/")/"index.html").read_text(encoding="utf-8"),lang)
                if preference:
                    html = re.sub(r'/assets/preferences\.js\?v=[\w.-]+', lambda _: preference.group(0), html)
                guide = guides[lang].get(path)
                if guide:
                    html, count = re.subn(r'<div class="rp-tool-depth" id="(?:studio|trading)-tool-guide">[\s\S]*?</div>', lambda _: guide, html)
                    if count != 1:
                        raise ValueError("Missing localized guide: " + path)
                dest.write_text(html, encoding="utf-8")
        sitemap(docs/"sitemap.xml",paths,output/"sitemap.xml",release_date)
        offline_pack(output)
    print("Release:",len(paths)*3,"pages; zero missing exact-string translations")
    return report

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", required=True,type=Path)
    p.add_argument("--date", default=date.today().isoformat())
    args=p.parse_args()
    docs=ROOT/"docs"
    output=args.output.resolve()
    if output==docs or docs in output.parents or output in docs.parents:
        raise SystemExit("Build outside source docs")
    generate(docs,output,dictionaries(),args.date)

if __name__=="__main__":
    main()
