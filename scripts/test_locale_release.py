import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET
from locale_release import generate, clean_head, XHTML, NS, HOST

class ReleaseTests(unittest.TestCase):
    def test_complete_release(self):
        with TemporaryDirectory() as t:
            root=Path(t); docs=root/"docs"; docs.mkdir()
            source='<html lang="en"><head><title>Home</title><link rel="canonical" href="https://roprofile.fun/"><script src="/assets/preferences.js?v=2.4.1"></script><meta name="robots" content="index,follow"></head><body><h1>Home</h1></body></html>'
            (docs/"index.html").write_text(source)
            (docs/"sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+HOST+'/</loc><lastmod>2026-12-03</lastmod></url></urlset>')
            (docs/"service-worker.js").write_text('const CACHE="roprofile-offline-v5";\n\nself.addEventListener("install", () => {});\n')
            out=root/"out"
            d={"uk":{"Home":"Головна"},"ru":{"Home":"Главная"}}
            generate(docs,out,d,"2026-12-04")
            self.assertEqual((docs/"index.html").read_text(),source)
            for lang,prefix,title in (("en","","Home"),("uk","uk/","Головна"),("ru","ru/","Главная")):
                h=(out/prefix/"index.html").read_text()
                self.assertIn('data-locale="'+lang+'"',h)
                self.assertIn('<title>'+title+'</title>',h)
                self.assertIn('href="'+HOST+'/'+prefix+'"',h)
                self.assertEqual(h.count('hreflang='),4)
                self.assertNotIn('noindex',h)
            urls=ET.parse(out/"sitemap.xml").findall("s:url",NS)
            self.assertEqual(len(urls),3)
            for u in urls:
                self.assertEqual(len(u.findall("{"+XHTML+"}link")),4)
            self.assertIn('<title>Home</title>',clean_head((out/"index.html").read_text()))
            again=root/"again"
            generate(out,again,d,"2026-12-04")
            for prefix in ("","uk/","ru/"):
                self.assertEqual((out/prefix/"index.html").read_text(),(again/prefix/"index.html").read_text())
            self.assertEqual((out/"sitemap.xml").read_bytes(),(again/"sitemap.xml").read_bytes())
            self.assertEqual((out/"service-worker.js").read_bytes(),(again/"service-worker.js").read_bytes())
    def test_incomplete_translation_blocks_release(self):
        with TemporaryDirectory() as t:
            root=Path(t); docs=root/"docs"; docs.mkdir()
            (docs/"index.html").write_text('<html><head><title>Missing text</title><script src="/assets/preferences.js?v=2.4.1"></script></head><body></body></html>')
            (docs/"sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+HOST+'/</loc></url></urlset>')
            with self.assertRaisesRegex(ValueError,"Incomplete translation"):
                generate(docs,root/"out",{"uk":{},"ru":{}},"2026-12-04")
            self.assertFalse((root/"out").exists())

if __name__=="__main__":
    unittest.main()
