"""Reproducible, non-generative portrait processing. Requires Pillow; source stays private."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps, __version__

ROOT = Path(__file__).resolve().parents[1]


def prepare(config_path=ROOT / "scripts/portrait-mask.json", output_dir=None):
    config = json.loads(Path(config_path).read_text(encoding="utf-8"))
    source = ROOT / config["source"]
    output = Path(output_dir) if output_dir else ROOT / "public/images/portrait"
    output.mkdir(parents=True, exist_ok=True)
    original_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    with Image.open(source) as source_image:
        oriented = ImageOps.exif_transpose(source_image).convert("RGB").transpose(
            getattr(Image.Transpose, config["rotation"])
        )
    # Outline coordinates refer to the oriented source, never a warped face.
    mask = Image.new("L", oriented.size)
    ImageDraw.Draw(mask).polygon([tuple(point) for point in config["outline"]], fill=255)
    # Refine only the outer hair region against the light wall. Interior/face pixels
    # remain untouched; thresholding never edits eyes or facial features.
    hair = ImageOps.grayscale(oriented).point(lambda value: 255 if value < config["hairThreshold"] else 0)
    hair = hair.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    hair = hair.filter(ImageFilter.GaussianBlur(1.0))
    # Protect the complete interior, including forehead beneath loose curls.
    # Thresholding only refines a 25px rim at the outer silhouette.
    hair = ImageChops.lighter(hair, mask.filter(ImageFilter.MinFilter(51)))
    upper = ImageChops.multiply(mask, hair)
    blend = Image.new("L", (1, oriented.height))
    blend.putdata([round(255 * max(0, min(1, (280 - y) / 30))) for y in range(oriented.height)])
    mask = Image.composite(upper, mask, blend.resize(oriented.size))
    mask = mask.filter(ImageFilter.GaussianBlur(config["feather"]))
    low, high = config["neckFade"]
    fade = Image.new("L", (1, oriented.height))
    fade.putdata([round(255 * max(0, min(1, (high - y) / (high - low)))) for y in range(oriented.height)])
    mask = ImageChops.multiply(mask, fade.resize(oriented.size))
    gray = ImageOps.grayscale(oriented)
    # Global tone curve only: lift dark hair without retouching facial structure.
    gray = gray.point([round(255 * (v / 255) ** config["gamma"]) for v in range(256)])
    rgba = Image.merge("RGBA", (gray, gray, gray, mask))
    rgba = rgba.crop(tuple(config["crop"])).resize(tuple(config["output"]), Image.Resampling.LANCZOS)
    # Mask fringes remain black/transparent to avoid wall halos.
    rgba.save(output / "portrait-map.png", optimize=True)
    rgba.save(output / "portrait-fallback.webp", quality=88, method=6, exact=True)
    metadata = {
        "sourceSha256": original_hash, "orientedSize": list(oriented.size),
        "size": list(rgba.size), "mode": rgba.mode, "pillow": __version__,
        "crop": config["crop"], "rotation": config["rotation"],
        "method": "Global grayscale/gamma, hand-traced alpha mask, neck fade; no generated or retouched facial features.",
    }
    (output / "processing.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    assert hashlib.sha256(source.read_bytes()).hexdigest() == original_hash
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    print(json.dumps(prepare(output_dir=args.output), indent=2))
