import unittest
from unittest.mock import patch
import indexnow_deployment as ix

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
    def test_file_content(self):
        self.assertTrue(ix.equivalent("docs/index.html",b"<html>\r\n",b"<html>\n"))
        self.assertFalse(ix.equivalent("docs/index.html",b"old",b"new"))
        self.assertFalse(ix.equivalent("docs/favicon.png",b"x\n",b"x"))
    def test_retry(self):
        with patch.object(ix,"check_file",side_effect=[False,True]),patch.object(ix.time,"sleep"):
            ix.wait_for_publication(["docs/index.html"],"abc")

if __name__ == "__main__":
    unittest.main()
