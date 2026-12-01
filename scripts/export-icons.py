"""Export the canonical web icon pack as transparent Discord PNGs."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
import cairosvg
from PIL import Image
root = Path(__file__).resolve().parents[1]
source = root / "docs/assets/icons"
target = root / "RoProfile-Discord-Icons.zip"
names = set()
with ZipFile(target, "w", ZIP_DEFLATED) as z:
    for path in sorted(source.iterdir()):
        if path.suffix.lower() not in (".svg", ".png"):
            continue
        name = path.stem + ".png"
        if name in names:
            raise ValueError("Duplicate: " + name)
        names.add(name)
        if path.suffix.lower() == ".svg":
            raw = cairosvg.svg2png(url=str(path), output_width=128, output_height=128)
            img = Image.open(BytesIO(raw)).convert("RGBA")
        else:
            img = Image.open(path).convert("RGBA")
            img.thumbnail((128, 128), Image.Resampling.LANCZOS)
            canvas = Image.new("RGBA", (128, 128))
            canvas.alpha_composite(img, ((128-img.width)//2, (128-img.height)//2))
            img = canvas
        data = BytesIO()
        img.save(data, format="PNG", optimize=True)
        z.writestr(name, data.getvalue())
print(f"{len(names)} icons -> {target}")
