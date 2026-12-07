#!/usr/bin/env python3
"""
Give every hairstyle template the same plain background.

Cuts the person out of each template with rembg and places them on one solid
colour, so frames look consistent in the gallery and the 360 view.

The untouched Gemini output is kept in backend/templates_original/ and every
run works from that copy, so re-running never degrades an image and you can
change the colour later.

Setup (separate venv so it doesn't clash with the backend's onnxruntime):
  python -m venv scripts/.venv
  scripts/.venv/Scripts/python -m pip install -r scripts/requirements-bg.txt

Usage:
  scripts/.venv/Scripts/python scripts/normalize_backgrounds.py
  scripts/.venv/Scripts/python scripts/normalize_backgrounds.py --color "#A0A0A0"
  scripts/.venv/Scripts/python scripts/normalize_backgrounds.py --angles front --styles mohawk,afro
"""
import argparse
import gc
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageFilter
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parent.parent / "backend"
ANGLES = ["front", "right", "back", "left"]


def parse_color(value: str) -> tuple[int, int, int]:
    v = value.lstrip("#")
    if len(v) != 6:
        raise argparse.ArgumentTypeError("colour must look like #A0A0A0")
    return tuple(int(v[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def cut_out(img: Image.Image, session) -> Image.Image:
    """Return the person mask, pulled in ~1px so the old background doesn't
    leave a dark outline, then softened so edges stay natural."""
    cut = remove(img, session=session)
    alpha = cut.split()[3].filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return alpha


def main() -> int:
    p = argparse.ArgumentParser(description="Put all templates on one plain background.")
    p.add_argument("--color", type=parse_color, default="#A0A0A0", help="Background colour (default #A0A0A0)")
    p.add_argument("--angles", default=",".join(ANGLES), help="Comma-separated angles")
    p.add_argument("--styles", default=None, help="Comma-separated style IDs (default: all)")
    p.add_argument("--model", default="birefnet-portrait", help="rembg model (default birefnet-portrait)")
    p.add_argument("--templates", default=str(ROOT / "templates"))
    p.add_argument("--originals", default=str(ROOT / "templates_original"))
    args = p.parse_args()

    color = args.color if isinstance(args.color, tuple) else parse_color(args.color)
    templates, originals = Path(args.templates), Path(args.originals)
    angles = [a.strip() for a in args.angles.split(",") if a.strip()]
    wanted = {s.strip() for s in args.styles.split(",")} if args.styles else None

    session = new_session(args.model)
    done = failed = 0

    for angle in angles:
        src_dir, out_dir = originals / angle, templates / angle
        src_dir.mkdir(parents=True, exist_ok=True)
        if not out_dir.exists():
            continue

        # Back up any template that has no original yet (new Gemini output).
        for f in out_dir.glob("*.jpg"):
            if not (src_dir / f.name).exists():
                shutil.copy2(f, src_dir / f.name)

        for src in sorted(src_dir.glob("*.jpg")):
            if wanted and src.stem not in wanted:
                continue
            tag = f"{angle}/{src.stem}"
            try:
                img = Image.open(src).convert("RGB")
                try:
                    alpha = cut_out(img, session)
                except Exception:
                    gc.collect()  # large model: retry once after freeing memory
                    alpha = cut_out(img, session)
                bg = Image.new("RGB", img.size, color)
                bg.paste(img, mask=alpha)
                tmp = out_dir / f"{src.stem}.jpg.tmp"
                bg.save(tmp, "JPEG", quality=92)
                tmp.replace(out_dir / src.name)
                done += 1
                print(f"  ok    {tag}", flush=True)
            except Exception as exc:  # keep going; report at the end
                failed += 1
                print(f"  FAIL  {tag}: {exc}", flush=True)

    print(f"\nDone. {done} normalised, {failed} failed. Originals in {originals}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
