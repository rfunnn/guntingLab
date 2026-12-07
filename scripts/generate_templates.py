#!/usr/bin/env python3
"""
One-time template generation script.

Calls Gemini once per hairstyle to build the template library used by the
face-swap backend.  Already-saved files are skipped, so re-running is safe.

Usage
-----
# Minimal — text-only prompt, Gemini generates a neutral dummy face:
  python generate_templates.py --key YOUR_GEMINI_KEY

# Better quality — provide a model photo as the base face:
  python generate_templates.py --key YOUR_GEMINI_KEY --model-photo face.jpg

# Only specific angles (front is enough to get the gallery working):
  python generate_templates.py --key YOUR_GEMINI_KEY --angles front

# All 4 angles for full 360° support:
  python generate_templates.py --key YOUR_GEMINI_KEY --angles front,right,back,left

# Only regenerate specific styles:
  python generate_templates.py --key YOUR_GEMINI_KEY --styles buzz_cut,pompadour
"""
import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path

import requests

# ── All 77 style prompts (mirrors lib/gemini.ts) ──────────────────────────────

STYLE_PROMPTS: dict[str, str] = {
    # Ultra Short
    "buzz_cut":              "a buzz cut — very short, evenly clipped hair all over the head, guard 1–3 length",
    "induction_cut":         "an induction cut — the shortest possible buzz, nearly shaved, completely uniform all over",
    "high_and_tight":        "a high and tight — shaved sides and back up to the crown, short flat top on top",
    "butch_cut":             "a butch cut — slightly longer than a buzz, uniform short length all over with a natural finish",
    # Short Classic
    "crew_cut":              "a crew cut — short neat sides and slightly longer hair on top, tapered at the sides",
    "ivy_league":            "an ivy league cut — a longer crew cut with enough length on top to part to one side",
    "caesar_cut":            "a caesar cut — short hair with a horizontally cut fringe across the forehead",
    "regulation_cut":        "a regulation cut — military-style with tapered sides and a short neat top",
    "french_crop":           "a french crop — short textured top with a blunt fringe, tight sides and back",
    "classic_taper":         "a classic taper cut — hair gradually tapers shorter toward the neck and ears, medium length on top",
    # Fades
    "short_taper":           "a short taper fade — clean tapered sides fading to skin at the bottom",
    "high_skin_fade":        "a high skin fade — skin-close shave starting high up near the temples, full length on top",
    "mid_fade":              "a mid fade — fade starting at the midpoint of the head between the temples and ears",
    "low_fade":              "a low fade — subtle fade starting just above the ears and neckline",
    "burst_fade":            "a burst fade — curved fade that radiates around the ear like a sunburst pattern",
    "temple_fade":           "a temple fade — fade focusing specifically on the temples and around the hairline",
    "drop_fade":             "a drop fade — fade that curves downward and drops behind the ear following the natural hairline",
    "shadow_fade":           "a shadow fade — blended fade that creates a subtle gradient shadow effect on the sides",
    "bald_fade":             "a bald fade — skin fade that blends down to completely bare skin at the sides and back",
    # Classic Styled
    "side_part":             "a side part — hair neatly parted to one side and combed flat, clean and polished",
    "comb_over":             "a comb over — hair grown on top and combed over neatly to one side, professional look",
    "slick_back":            "a slick back — smooth combed-back hair with a wet polished look",
    "pompadour":             "a pompadour — tall swept-back voluminous hair on top with shaved or short sides",
    "quiff":                 "a quiff — voluminous hair swept upward and back at the front, modern styled look",
    "rockabilly":            "a rockabilly style — classic 1950s pompadour with heavy grease, ducktail at the back",
    "line_up":               "a line up — sharp geometric hairline carved with crisp straight lines at the forehead and temples",
    # Medium Length
    "textured_crop":         "a textured crop — short on sides with textured choppy layers on top and a slight fringe",
    "edgar_cut":             "an edgar cut — blunt horizontal fringe with high fade sides, sharp structured flat top",
    "mushroom_cut":          "a mushroom cut — hair falls evenly around the head like a mushroom cap",
    "curtains":              "curtains — center-parted medium length hair that falls on either side of the face like curtains",
    "middle_part":           "a middle part — hair parted exactly in the center and falling naturally on both sides",
    "shag_cut":              "a shag cut — layered textured medium-length hair with curtain bangs and choppy layers throughout",
    "wolf_cut":              "a wolf cut — 70s-inspired layered cut combining a mullet and shag, voluminous crown tapering to wispy ends",
    "bro_flow":              "bro flow — natural medium-length hair that flows back from the face, slightly past the ears",
    "surfer_hair":           "surfer hair — sun-kissed naturally tousled medium length wavy hair, effortlessly disheveled",
    "wavy_medium":           "medium length wavy hair — natural flowing waves at medium length",
    "messy_medium":          "messy medium length hair — deliberately undone textured style with natural movement",
    # Undercut
    "undercut":              "an undercut — shaved or very short sides with distinctly longer hair on top, hard disconnection",
    "disconnected_undercut": "a disconnected undercut — dramatic contrast between very long top hair and completely shaved sides with no blending",
    "textured_undercut":     "a textured undercut — undercut with heavily textured choppy layers on top",
    "faded_undercut":        "a faded undercut — undercut where the sides blend into a fade rather than hard disconnect",
    # Long Hair
    "flow":                  "flow — longer hair that flows past the ears and curls outward at the ends, hockey hair style",
    "long_layers":           "long layered hair — shoulder length or longer with layered cuts for movement and volume",
    "man_bun":               "a man bun — long hair pulled back and tied into a bun at the back or top of the head",
    "topknot":               "a top knot — hair gathered and tied in a small bun at the very top of the head",
    "half_up_bun":           "a half up bun — upper half of hair pulled into a bun while lower half falls loose",
    "feathered":             "feathered hair — 70s style layered hair swept back with feathered wings on the sides",
    # Curly & Textured
    "curly":                 "natural curly hair — full bouncy defined curls",
    "afro":                  "an afro — naturally large rounded cloud of tightly coiled hair standing out from the head",
    "defined_curls":         "defined curls — well-moisturised and styled curls with clear curl pattern and no frizz",
    "wash_go":               "a wash and go — naturally dried curls in their most natural state with volume",
    "coil_out":              "a coil out — tightly defined small coils set with styling product",
    "twist_out":             "a twist out — defined wavy pattern created from unraveled two-strand twists",
    "hi_top_fade":           "a hi-top fade — shaved sides with a tall flat-top afro that stands straight up",
    "flat_top":              "a flat top — high and wide afro cropped to a geometrically flat horizontal surface on top",
    "jheri_curl":            "a jheri curl — 1980s style loose glossy wet-looking spiral curls all over",
    "perm":                  "a perm — chemically waved hair giving loose to medium waves throughout",
    # Braids & Locs
    "cornrows":              "cornrows — tightly braided rows of hair braided flat against the scalp going straight back",
    "box_braids":            "box braids — large individual braids sectioned in square partings hanging down",
    "viking_braids":         "viking braids — two thick braids swept back from the temples, Norse warrior style",
    "senegalese_twists":     "senegalese twists — long rope-like twists made with two strands twisted tightly around each other",
    "kinky_twist":           "kinky twists — chunky two-strand twists made with natural coily hair texture",
    "dreadlocks":            "dreadlocks — well-established mature matted rope-like loc strands",
    "locs":                  "starter locs — early stage dreadlocks, shorter tightly coiled locs at the beginning stage",
    "two_strand_twist":      "two-strand twists — hair divided into sections and twisted in a two-strand rope pattern",
    # Mohawk & Punk
    "mohawk":                "a mohawk — completely shaved sides with a tall strip of hair standing upright down the center of the head",
    "faux_hawk":             "a faux hawk — mohawk-inspired style where sides are faded down but not shaved, center styled up",
    "faded_mohawk":          "a faded mohawk — mohawk strip with high skin fade sides blending to skin",
    "liberty_spikes":        "liberty spikes — hair spiked into several tall sharp points across the head, punk style",
    # Spiky
    "spiky":                 "spiky hair — hair gelled into multiple sharp spikes sticking upward",
    "textured_spiky":        "textured spiky hair — casual soft spikes with natural texture, not gelled hard",
    # Cultural & Specialty
    "two_block":             "a two-block cut — Korean K-pop style with long textured top and very short shaved underneath sides",
    "bowl_cut":              "a bowl cut — hair cut in a consistent length around the head resembling an inverted bowl shape",
    "mullet":                "a mullet — short on the top and sides, dramatically longer in the back",
    "rattail":               "a rattail — short all over except a single thin long strand left at the nape of the neck",
    "chelsea":               "a chelsea cut — shaved top and sides with a fringe left at the front, punk style",
    "blunt_cut":             "a blunt cut — hair cut to one uniform length all the way around with no layers",
}

ANGLE_PROMPTS: dict[str, str] = {
    "front": "front-facing portrait, face fully visible",
    "right": "right-side profile — head turned 90° to the right showing the right side of the hairstyle",
    "back":  "back view — person facing completely away from camera, showing the back and crown of the hairstyle",
    "left":  "left-side profile — head turned 90° to the left showing the left side of the hairstyle",
}

GEMINI_KEY  = ""
BASE_URL    = "https://generativelanguage.googleapis.com/v1beta/interactions"


def generate_template(
    style_desc: str,
    angle: str,
    model_photo_b64: str | None,
    reference_b64: str | None = None,
) -> bytes:
    angle_desc = ANGLE_PROMPTS[angle]

    if reference_b64:
        # Same person as the style's front template, only the camera moves.
        prompt = (
            f"This photo shows a person with {style_desc}. Create a new photo of the exact "
            f"same person: same face, same skin tone, same hair colour, same hairstyle shape "
            f"and length, same clothing, same plain background and same soft studio lighting. "
            f"Change only the camera angle to show the {angle_desc}. Photorealistic result."
        )
        body_input = [
            {"type": "text",  "text": prompt},
            {"type": "image", "data": reference_b64, "mime_type": "image/jpeg"},
        ]
    elif model_photo_b64:
        prompt = (
            f"Edit this portrait photo: change only the person's hairstyle to {style_desc}. "
            f"Show the {angle_desc}. Keep the face, skin tone, facial features, background, "
            f"and clothing exactly the same. Photorealistic result."
        )
        body_input = [
            {"type": "text",  "text": prompt},
            {"type": "image", "data": model_photo_b64, "mime_type": "image/jpeg"},
        ]
    else:
        prompt = (
            f"Generate a photorealistic portrait of a neutral-looking male model "
            f"with {style_desc}. Show the {angle_desc}. "
            f"Generic average face, no distinctive features, plain studio background."
        )
        body_input = [{"type": "text", "text": prompt}]

    resp = requests.post(
        BASE_URL,
        headers={"Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY},
        json={
            "model": "gemini-nano-banana-2.1",
            "input": body_input,
            "response_format": {
                "type": "image",
                "mime_type": "image/jpeg",
                "aspect_ratio": "1:1",
                "image_size": "1K",
            },
            "generation_config": {"thinking_level": "medium"},
        },
        timeout=120,
    )
    resp.raise_for_status()

    data = resp.json()

    # Response is flat (no interaction wrapper) — image is in steps[N].content[M].data
    img_data: str | None = (
        data.get("output_image", {}).get("data")
    )
    if not img_data:
        for step in data.get("steps", []):
            for item in step.get("content", step.get("parts", step.get("outputs", []))):
                if isinstance(item, dict):
                    if item.get("type") == "image" and item.get("data"):
                        img_data = item["data"]
                        break
                    if item.get("image", {}).get("data"):
                        img_data = item["image"]["data"]
                        break
            if img_data:
                break

    if not img_data:
        raise ValueError(f"No image in Gemini response: {json.dumps(data)[:400]}")

    return base64.b64decode(img_data)


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate hairstyle templates with Gemini.")
    parser.add_argument("--key",         default=os.environ.get("GEMINI_KEY", ""), help="Gemini API key")
    parser.add_argument("--model-photo", default=None,    help="Path to a model face photo (JPG/PNG)")
    parser.add_argument("--angles",      default="front", help="Comma-separated: front,right,back,left")
    parser.add_argument("--styles",      default=None,    help="Comma-separated style IDs (default: all)")
    parser.add_argument("--output-dir",  default=str(Path(__file__).parent.parent / "backend" / "templates"),
                        help="Root output directory (default: ../backend/templates)")
    parser.add_argument("--reference-front", action="store_true",
                        help="Generate non-front angles from each style's front template "
                             "(same person, hair and lighting across angles)")
    parser.add_argument("--front-dir",   default=str(Path(__file__).parent.parent / "backend" / "templates" / "front"),
                        help="Where to read front templates for --reference-front")
    parser.add_argument("--force",       action="store_true",
                        help="Regenerate even if the output file already exists")
    parser.add_argument("--dry-run",     action="store_true",
                        help="Only list which templates are missing; no API calls")
    args = parser.parse_args()

    global GEMINI_KEY
    GEMINI_KEY = args.key
    if not GEMINI_KEY and not args.dry_run:
        print("Error: provide --key YOUR_GEMINI_KEY or set GEMINI_KEY env var.", file=sys.stderr)
        return 1

    model_photo_b64: str | None = None
    if args.model_photo:
        with open(args.model_photo, "rb") as f:
            model_photo_b64 = base64.b64encode(f.read()).decode()

    angles = [a.strip() for a in args.angles.split(",") if a.strip()]
    invalid = set(angles) - set(ANGLE_PROMPTS)
    if invalid:
        print(f"Error: unknown angles {invalid}. Valid: {list(ANGLE_PROMPTS)}", file=sys.stderr)
        return 1

    styles_to_run = list(STYLE_PROMPTS.keys())
    if args.styles:
        styles_to_run = [s.strip() for s in args.styles.split(",") if s.strip()]
        unknown = set(styles_to_run) - set(STYLE_PROMPTS)
        if unknown:
            print(f"Error: unknown style IDs: {unknown}", file=sys.stderr)
            return 1

    out_root = Path(args.output_dir)

    if args.dry_run:
        for angle in angles:
            missing = [s for s in styles_to_run if not (out_root / angle / f"{s}.jpg").exists()]
            print(f"{angle}: {len(styles_to_run) - len(missing)} present, {len(missing)} missing")
            if missing:
                print("  " + ", ".join(missing))
        return 0

    for angle in angles:
        (out_root / angle).mkdir(parents=True, exist_ok=True)

    total  = len(styles_to_run) * len(angles)
    done   = 0
    failed: list[str] = []

    print(f"Generating {len(styles_to_run)} styles × {len(angles)} angle(s) = {total} images")
    print(f"Output: {out_root.resolve()}")
    if model_photo_b64:
        print(f"Base face: {args.model_photo}")
    else:
        print("Base face: Gemini-generated dummy face (use --model-photo for better results)")
    print()

    for style_id in styles_to_run:
        style_desc = STYLE_PROMPTS[style_id]
        for angle in angles:
            done += 1
            out_path = out_root / angle / f"{style_id}.jpg"
            tag = f"[{done}/{total}] {style_id}/{angle}"

            if out_path.exists() and not args.force:
                print(f"  skip  {tag}")
                continue

            reference_b64: str | None = None
            if args.reference_front and angle != "front":
                ref = Path(args.front_dir) / f"{style_id}.jpg"
                if not ref.exists():
                    print(f"  FAILED {tag} — no front template at {ref}")
                    failed.append(f"{style_id}/{angle}")
                    continue
                reference_b64 = base64.b64encode(ref.read_bytes()).decode()

            try:
                print(f"  gen   {tag}...", end=" ", flush=True)
                img_bytes = generate_template(style_desc, angle, model_photo_b64, reference_b64)
                # Write atomically so an interrupted run never leaves a partial
                # file that later runs would wrongly skip.
                tmp_path = out_path.with_suffix(".jpg.tmp")
                tmp_path.write_bytes(img_bytes)
                tmp_path.replace(out_path)
                print(f"ok  ({len(img_bytes) // 1024} KB)")
            except Exception as exc:
                print(f"FAILED — {exc}")
                failed.append(f"{style_id}/{angle}")

            time.sleep(0.3)  # Stay within rate limits

    print()
    success = total - len(failed)
    print(f"Done. {success}/{total} templates saved to {out_root.resolve()}")
    if failed:
        print(f"Failed ({len(failed)}): {', '.join(failed)}")
        print("Re-run to retry — existing files are skipped automatically.")
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
