import unittest
from unittest.mock import patch
import indexnow_deployment as ix
from indexnow import select_urls

class IndexNowTests(unittest.TestCase):
    def test_public_paths(self):
        self.assertEqual(ix.public_url("docs/index.html"), "https://roprofile.fun/")
        self.assertEqual(ix.public_url("docs/tools/index.html"), "https://roprofile.fun/tools/")
        self.assertEqual(ix.public_url("docs/assets/a b.js"), "https://roprofile.fun/assets/a%20b.js")
    def test_verification_paths(self):
        xml='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://roprofile.fun/tools/</loc></url></urlset>'
        files=ix.verification_paths(xml,["docs/assets/app.js"])
        self.assertIn("docs/tools/index.html",files)
        self.assertIn("docs/assets/app.js",files)
        self.assertIn("docs/sitemap.xml",files)
    def test_incremental_selection(self):
        home = "https://roprofile.fun/"
        tools = "https://roprofile.fun/tools/"
        added = "https://roprofile.fun/trading/"
        current = {home, tools, added}
        previous = {home, tools, "https://roprofile.fun/retired/"}
        self.assertEqual(select_urls(current, previous, ["docs/assets/styles.css"]), {added, "https://roprofile.fun/retired/"})
        self.assertEqual(select_urls(current, current, ["docs/assets/preferences.js", "docs/service-worker.js"]), set())
        self.assertEqual(select_urls(current, current, ["docs/tools/index.html"]), {tools})
        self.assertEqual(select_urls(current, current, ["docs/robots.txt"]), current)
    def test_incremental_verification(self):
        xml='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://roprofile.fun/tools/</loc></url><url><loc>https://roprofile.fun/trading/</loc></url></urlset>'
        files=ix.verification_paths(xml,["docs/tools/index.html","docs/assets/styles.css"],full=False)
        self.assertIn("docs/tools/index.html",files)
        self.assertIn("docs/assets/styles.css",files)
        self.assertNotIn("docs/trading/index.html",files)
    def test_file_content(self):
        self.assertTrue(ix.equivalent("docs/index.html",b"<html>\r\n",b"<html>\n"))
        self.assertFalse(ix.equivalent("docs/index.html",b"old",b"new"))
        self.assertFalse(ix.equivalent("docs/favicon.png",b"x\n",b"x"))
    def test_retry(self):
        with patch.object(ix,"check_file",side_effect=[False,True]),patch.object(ix.time,"sleep"):
            ix.wait_for_publication(["docs/index.html"],"abc")

if __name__ == "__main__":
    unittest.main()
