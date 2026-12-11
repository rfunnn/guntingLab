"""
GuntingLab Face Swap API
------------------------
Run:  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
Docs: http://localhost:8000/docs
"""
import base64
import ipaddress
import logging
import os
from functools import lru_cache
from pathlib import Path

try:  # load backend/.env before the modules below read os.environ
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).with_name(".env"))
except ImportError:
    pass

import cv2
import numpy as np
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

import licensing as lic
from admin import router as admin_router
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

# Request caps so a single client cannot exhaust memory. A selfie is normally
# well under 2 MB; the default ~12M base64 chars allow ~9 MB of decoded image.
MAX_IMAGE_B64 = int(os.environ.get("MAX_IMAGE_B64", 12_000_000))
MAX_BATCH_STYLES = int(os.environ.get("MAX_BATCH_STYLES", 100))

# Set REQUIRE_LICENSE=false only while old APKs (built before licensing) are
# still in use; they send no token.
REQUIRE_LICENSE = os.environ.get("REQUIRE_LICENSE", "true").lower() not in ("0", "false", "no")

swapper = FaceSwapper()
lic.init_db()
app.include_router(admin_router)


@app.exception_handler(lic.LicenseError)
async def license_error_handler(_: Request, exc: lic.LicenseError):
    # Flat JSON the app can branch on: {"code": "expired", "message": "...", "shop": {...}}
    return JSONResponse(status_code=exc.http_status,
                        content={"code": exc.code, "message": exc.message, "shop": exc.shop})


def _client_ip(request: Request) -> str:
    """Real visitor IP. Behind Cloudflare + nginx every request comes from the
    proxy, so trust the forwarding headers only when the peer is a local/private
    proxy (never when a client connects directly)."""
    peer = request.client.host if request.client else ""
    if ipaddress_is_private(peer):
        for h in ("cf-connecting-ip", "x-real-ip", "x-forwarded-for"):
            v = request.headers.get(h, "").split(",")[0].strip()
            if v:
                return v
    return peer or "?"


def ipaddress_is_private(ip: str) -> bool:
    try:
        a = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return a.is_private or a.is_loopback


def _bearer(request: Request) -> str:
    auth = request.headers.get("authorization", "")
    return auth[7:].strip() if auth.lower().startswith("bearer ") else ""


def require_license(request: Request) -> dict | None:
    """Dependency for the face-swap endpoints: a valid, unexpired shop licence."""
    if not REQUIRE_LICENSE and not _bearer(request):
        return None
    return lic.check_token(_bearer(request), count_swap=True)


# ── Request / Response models ──────────────────────────────────────────────────

class SwapRequest(BaseModel):
    image: str = Field(max_length=MAX_IMAGE_B64)   # base64-encoded JPEG selfie
    mime_type: str = "image/jpeg"


class SwapResponse(BaseModel):
    image: str            # base64-encoded JPEG result
    style_id: str
    angle: str


class BatchSwapRequest(BaseModel):
    image: str = Field(max_length=MAX_IMAGE_B64)            # base64-encoded JPEG selfie
    style_ids: list[str] = Field(max_length=MAX_BATCH_STYLES)  # e.g. ["buzz_cut", ...]
    angle: str = "front"


class BatchSwapResponse(BaseModel):
    results: dict[str, str]   # style_id → base64 image
    errors:  dict[str, str]   # style_id → error message


class ActivateRequest(BaseModel):
    code: str                 # e.g. "GL-7K2P-QX9M" (any case, dashes optional)
    device_id: str            # random id the app creates once per install
    device_label: str = ""    # e.g. "android 34", shown in admin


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


@lru_cache(maxsize=512)
def _load_template(path: str) -> np.ndarray | None:
    """Decode a template JPEG once and keep it in memory. There are only ~308
    small templates, so caching them removes a disk read + JPEG decode from
    every swap request. Returns None if the file is missing or unreadable."""
    return cv2.imread(path)


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok"}


# ── Licence ────────────────────────────────────────────────────────────────────

@app.post("/license/activate")
async def license_activate(body: ActivateRequest, request: Request):
    """Exchange a shop's licence code for a device token."""
    ip = _client_ip(request)
    if lic.too_many_failures(ip):
        raise lic.LicenseError("rate_limited", "Terlalu banyak cubaan. Cuba lagi dalam 10 minit.", 429)
    try:
        token, shop = lic.activate(body.code, body.device_id, body.device_label)
    except lic.LicenseError as exc:
        if exc.code == "invalid_code":
            lic.record_failure(ip)
        raise
    return {"token": token, "shop": shop}


@app.get("/license/status")
async def license_status(request: Request):
    """Current licence of this device's shop (name, plan, expiry, status)."""
    return {"shop": lic.check_token(_bearer(request))}


@app.get("/templates")
async def list_templates():
    """List which template images are available on disk."""
    result: dict[str, list[str]] = {}
    for angle in VALID_ANGLES:
        d = TEMPLATES_DIR / angle
        result[angle] = sorted(p.stem for p in d.glob("*.jpg")) if d.exists() else []
    total = sum(len(v) for v in result.values())
    return {"angles": result, "total": total}


# Sync `def` so FastAPI runs the CPU-bound face swap in its threadpool instead
# of blocking the event loop — this is what lets the gallery's 6 parallel
# requests actually overlap.
@app.post("/swap/{style_id}", response_model=SwapResponse)
def swap_face(style_id: str, body: SwapRequest, angle: str = "front",
              _license: dict | None = Depends(require_license)):
    """
    Swap the user's face (from selfie) onto the pre-generated hairstyle template.

    - style_id: e.g. "buzz_cut", "pompadour"
    - angle: front (default) | right | back | left
    """
    if angle not in VALID_ANGLES:
        raise HTTPException(status_code=400, detail=f"angle must be one of {VALID_ANGLES}")

    tpl = _template_path(style_id, angle)
    template = _load_template(str(tpl))
    if template is None:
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

    result = swapper.swap(selfie, template)

    if result is None:
        raise HTTPException(
            status_code=422,
            detail="No face detected in the selfie. Use a clearer front-facing photo.",
        )

    return SwapResponse(image=_encode(result), style_id=style_id, angle=angle)


@app.post("/swap-batch", response_model=BatchSwapResponse)
def swap_batch(body: BatchSwapRequest, _license: dict | None = Depends(require_license)):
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
        template = _load_template(str(tpl))
        if template is None:
            errors[style_id] = f"Template not found ({style_id}/{body.angle})"
            continue
        try:
            swapped = swapper.swap(selfie, template)
            if swapped is None:
                errors[style_id] = "No face detected in selfie"
            else:
                results[style_id] = _encode(swapped)
        except Exception as exc:
            errors[style_id] = str(exc)

    return BatchSwapResponse(results=results, errors=errors)
