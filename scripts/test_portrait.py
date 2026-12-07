"""Source-specific image acceptance tests. Run: python scripts/test_portrait.py."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from prepare_portrait import prepare, ROOT


class PortraitProcessingTests(unittest.TestCase):
    def test_reproducible_oriented_masked_grayscale_assets(self):
        source = ROOT / "assets/portrait.jpg"
        before = hashlib.sha256(source.read_bytes()).hexdigest()
        (ROOT / "tmp").mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=ROOT / "tmp") as directory:
            output = Path(directory)
            metadata = prepare(output_dir=output)
            self.assertEqual(metadata["orientedSize"], [1599, 899])
            self.assertEqual(metadata["rotation"], "ROTATE_90")
            self.assertEqual(metadata["sourceSha256"], before)
            first = (output / "portrait-map.png").read_bytes()
            prepare(output_dir=output)
            self.assertEqual(first, (output / "portrait-map.png").read_bytes())
            with Image.open(output / "portrait-map.png") as image:
                self.assertEqual(image.size, (472, 520))
                self.assertEqual(image.mode, "RGBA")
                self.assertEqual(image.getpixel((0, 260))[3], 0)
                self.assertEqual(image.getpixel((470, 260))[3], 0)
                self.assertEqual(image.getpixel((236, 519))[3], 0)
                # The eyes are above the nose and mouth in upright coordinates.
                for x, y in [(175, 258), (299, 254), (239, 343), (239, 385)]:
                    r, g, b, a = image.getpixel((x, y))
                    self.assertEqual(r, g)
                    self.assertEqual(g, b)
                    self.assertGreater(a, 240)
            self.assertEqual(before, hashlib.sha256(source.read_bytes()).hexdigest())

if __name__ == "__main__":
    unittest.main()
