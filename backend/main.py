"""
GuntingLab Face Swap API
------------------------
Run:  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
Docs: http://localhost:8000/docs
"""
import base64
import logging
import os
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from face_swap import FaceSwapper

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="GuntingLab Face Swap API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

TEMPLATES_DIR = Path(os.environ.get("TEMPLATES_DIR", "./templates"))
VALID_ANGLES = {"front", "right", "back", "left"}

swapper = FaceSwapper()


# ── Request / Response models ──────────────────────────────────────────────────

class SwapRequest(BaseModel):
    image: str            # base64-encoded JPEG of the user's selfie
    mime_type: str = "image/jpeg"


class SwapResponse(BaseModel):
    image: str            # base64-encoded JPEG result
    style_id: str
    angle: str


class BatchSwapRequest(BaseModel):
    image: str            # base64-encoded JPEG selfie
    style_ids: list[str]  # e.g. ["buzz_cut", "pompadour", ...]
    angle: str = "front"


class BatchSwapResponse(BaseModel):
    results: dict[str, str]   # style_id → base64 image
    errors:  dict[str, str]   # style_id → error message


# ── Helpers ────────────────────────────────────────────────────────────────────

def _decode(b64: str) -> np.ndarray:
    img_bytes = base64.b64decode(b64)
    arr = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image — ensure it is a valid JPEG/PNG.")
    return img


def _encode(img: np.ndarray) -> str:
    _, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 90])
    return base64.b64encode(buf).decode("utf-8")


def _template_path(style_id: str, angle: str) -> Path:
    return TEMPLATES_DIR / angle / f"{style_id}.jpg"


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/templates")
async def list_templates():
    """List which template images are available on disk."""
    result: dict[str, list[str]] = {}
    for angle in VALID_ANGLES:
        d = TEMPLATES_DIR / angle
        result[angle] = sorted(p.stem for p in d.glob("*.jpg")) if d.exists() else []
    total = sum(len(v) for v in result.values())
    return {"angles": result, "total": total}


@app.post("/swap/{style_id}", response_model=SwapResponse)
async def swap_face(style_id: str, body: SwapRequest, angle: str = "front"):
    """
    Swap the user's face (from selfie) onto the pre-generated hairstyle template.

    - style_id: e.g. "buzz_cut", "pompadour"
    - angle: front (default) | right | back | left
    """
    if angle not in VALID_ANGLES:
        raise HTTPException(status_code=400, detail=f"angle must be one of {VALID_ANGLES}")

    tpl = _template_path(style_id, angle)
    if not tpl.exists():
        raise HTTPException(
            status_code=404,
            detail=(
                f"Template not found: {style_id}/{angle}. "
                "Run scripts/generate_templates.py to build the template library first."
            ),
        )

    try:
        selfie = _decode(body.image)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid selfie image: {exc}")

    template = cv2.imread(str(tpl))
    result = swapper.swap(selfie, template)

    if result is None:
        raise HTTPException(
            status_code=422,
            detail="No face detected in the selfie. Use a clearer front-facing photo.",
        )

    return SwapResponse(image=_encode(result), style_id=style_id, angle=angle)


@app.post("/swap-batch", response_model=BatchSwapResponse)
async def swap_batch(body: BatchSwapRequest):
    """
    Swap the user's face onto multiple style templates in one request.
    Useful for pre-loading a whole gallery in a single round-trip.
    """
    if body.angle not in VALID_ANGLES:
        raise HTTPException(status_code=400, detail=f"angle must be one of {VALID_ANGLES}")

    try:
        selfie = _decode(body.image)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid selfie image: {exc}")

    results: dict[str, str] = {}
    errors:  dict[str, str] = {}

    for style_id in body.style_ids:
        tpl = _template_path(style_id, body.angle)
        if not tpl.exists():
            errors[style_id] = f"Template not found ({style_id}/{body.angle})"
            continue
        try:
            template = cv2.imread(str(tpl))
            swapped = swapper.swap(selfie, template)
            if swapped is None:
                errors[style_id] = "No face detected in selfie"
            else:
                results[style_id] = _encode(swapped)
        except Exception as exc:
            errors[style_id] = str(exc)

    return BatchSwapResponse(results=results, errors=errors)
