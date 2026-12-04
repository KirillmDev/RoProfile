import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from locale_preview import Preview, build, HOST

class LocalePreviewTests(unittest.TestCase):
    def test_metadata_and_links(self):
        source = '<!doctype html><html lang="en"><head><title>Game | RoProfile</title><link rel="canonical" href="https://roprofile.fun/explorer/game/"><meta name="description" content="Find games"><script type="application/ld+json">{"name":"Game","url":"https://roprofile.fun/explorer/game/","inLanguage":"en"}</script></head><body><h1>Game</h1><a href="../../assets/logo.png">Logo</a><a href="/explorer/game/?id=42#main">Game</a><p>Missing copy</p><code>Game</code><script>const x = "<b>";</script></body></html>'
        p = Preview("/explorer/game/", "uk", {"/explorer/game/": None}, {"Game":"Гра","Find games":"Пошук ігор","Logo":"Логотип"})
        p.feed(source)
        p.close()
        h = "".join(p.parts)
        self.assertIn('<html lang="uk">', h)
        self.assertIn('<title>Гра | RoProfile</title>', h)
        self.assertIn('href="https://roprofile.fun/uk/explorer/game/"', h)
        self.assertIn('hreflang="x-default" href="https://roprofile.fun/explorer/game/"', h)
        self.assertIn('href="/uk/explorer/game/?id=42#main"', h)
        self.assertIn('href="/assets/logo.png"', h)
        self.assertIn('content="noindex,nofollow"', h)
        self.assertIn('<code>Game</code>', h)
        self.assertIn('const x = "<b>";', h)
        self.assertIn('"inLanguage":"uk"', h)
        self.assertEqual(p.tr.missing[("body","Missing copy")], 1)

    def test_wordmark_is_not_translated(self):
        for lang, word in (("uk", "Профіль"), ("ru", "Профиль")):
            p = Preview("/", lang, {"/": None}, {"Profile": word})
            p.feed('<html><head></head><body><a class="brand"><span>Ro<span class="brand-accent">Profile</span></span></a><p>Profile</p></body></html>')
            p.close()
            h = "".join(p.parts)
            self.assertIn('class="brand-accent" data-no-translate>Profile</span>', h)
            self.assertIn("<p>" + word + "</p>", h)

    def test_preview_does_not_modify_source(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            docs, out = root/"docs", root/"preview"
            docs.mkdir()
            html = '<html lang="en"><head><title>Home</title></head><body><h1>Home</h1></body></html>'
            (docs/"index.html").write_text(html)
            (docs/"sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+HOST+'/</loc></url></urlset>')
            r = build(docs,out,{"uk":{"Home":"Головна"},"ru":{"Home":"Главная"}})
            self.assertEqual(r["preview_pages"], 2)
            self.assertEqual(r["languages"]["uk"]["pages_with_gaps"], 0)
            self.assertEqual((docs/"index.html").read_text(), html)
            self.assertTrue((out/"ru/index.html").exists())

if __name__ == "__main__":
    unittest.main()
