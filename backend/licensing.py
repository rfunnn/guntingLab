"""
Shop licences for the GuntingLab APK.

Model
-----
- A *shop* (barbershop) has one licence code, e.g. GL-7K2P-QX9M, a package
  (plan) and an expiry date. Payment is collected manually (WhatsApp); the
  admin page then creates the shop or extends it.
- Any number of devices may activate with the same code. Each activation gets
  its own random bearer token; only a SHA-256 hash of it is stored.
- Every face-swap request carries the token. The server checks the shop on
  every call, so suspending a shop or letting it expire takes effect at once —
  tokens themselves never expire.

Storage: one SQLite file (LICENSE_DB, default ./data/guntinglab.db).
"""
from __future__ import annotations

import hashlib
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator, Optional

DB_PATH = Path(os.environ.get("LICENSE_DB", "./data/guntinglab.db"))

# Days a shop keeps working after its expiry date, so a late renewal does not
# cut off a barber in the middle of a working day. The app shows a warning.
GRACE_DAYS = int(os.environ.get("LICENSE_GRACE_DAYS", "3"))

# Founding Barber price is offered to this many shops (landing page: "10 kedai pertama").
FOUNDING_LIMIT = int(os.environ.get("FOUNDING_LIMIT", "10"))

MYT = timezone(timedelta(hours=8))  # Malaysia time, for display

PLANS: dict[str, dict] = {
    "trial":          {"label": "Cuba Percuma",        "days": 14,  "price": 0},
    "founding":       {"label": "Harga Pengasas",      "days": 365, "price": 99},
    "standard_year":  {"label": "Standard (Tahunan)",  "days": 365, "price": 199},
    "standard_month": {"label": "Standard (Bulanan)",  "days": 30,  "price": 25},
}

# No 0/O, 1/I/L: codes are read out over the phone and typed by hand.
_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"

SCHEMA = """
CREATE TABLE IF NOT EXISTS shops (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    phone        TEXT    NOT NULL DEFAULT '',
    notes        TEXT    NOT NULL DEFAULT '',
    code         TEXT    NOT NULL UNIQUE,
    plan         TEXT    NOT NULL,
    expires_at   TEXT    NOT NULL,              -- ISO-8601 UTC
    active       INTEGER NOT NULL DEFAULT 1,    -- 0 = suspended by admin
    swap_count   INTEGER NOT NULL DEFAULT 0,
    last_seen_at TEXT,
    created_at   TEXT    NOT NULL
);
CREATE TABLE IF NOT EXISTS devices (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id      INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    device_id    TEXT    NOT NULL,
    label        TEXT    NOT NULL DEFAULT '',
    token_hash   TEXT    NOT NULL UNIQUE,
    created_at   TEXT    NOT NULL,
    last_seen_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_devices_shop ON devices(shop_id);
CREATE TABLE IF NOT EXISTS renewals (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id        INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    plan           TEXT    NOT NULL,
    amount         INTEGER NOT NULL,
    days           INTEGER NOT NULL,
    expires_before TEXT,
    expires_after  TEXT    NOT NULL,
    created_at     TEXT    NOT NULL
);
"""


# ── time helpers ───────────────────────────────────────────────────────────────

def now() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat(timespec="seconds")


def parse(s: str) -> datetime:
    return datetime.fromisoformat(s)


def end_of_day_myt(dt: datetime) -> datetime:
    """Expiry is at 23:59:59 Malaysia time on the last day, never mid-day."""
    local = dt.astimezone(MYT)
    return local.replace(hour=23, minute=59, second=59, microsecond=0)


# ── database ───────────────────────────────────────────────────────────────────

@contextmanager
def db() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with db() as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(SCHEMA)


# ── codes & tokens ─────────────────────────────────────────────────────────────

def new_code() -> str:
    part = lambda: "".join(secrets.choice(_CODE_ALPHABET) for _ in range(4))
    return f"GL-{part()}-{part()}"


def normalize_code(raw: str) -> str:
    """Accept 'gl7k2pqx9m', 'GL 7K2P QX9M', '7K2P-QX9M', 'GL-7K2P-QX9M' …"""
    s = "".join(ch for ch in raw.upper() if ch.isalnum())
    body = s[2:] if len(s) == 10 and s.startswith("GL") else s
    if len(body) != 8 or any(ch not in _CODE_ALPHABET for ch in body):
        return ""
    return f"GL-{body[:4]}-{body[4:]}"


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# ── status ─────────────────────────────────────────────────────────────────────

def shop_status(shop: sqlite3.Row) -> dict:
    """What the app needs to know about a shop's licence right now."""
    exp = parse(shop["expires_at"])
    t = now()
    days_left = (exp.astimezone(MYT).date() - t.astimezone(MYT).date()).days
    if not shop["active"]:
        status = "suspended"
    elif t <= exp:
        status = "active"
    elif t <= exp + timedelta(days=GRACE_DAYS):
        status = "grace"
    else:
        status = "expired"
    plan = PLANS.get(shop["plan"], {"label": shop["plan"]})
    return {
        "name": shop["name"],
        "plan": shop["plan"],
        "plan_label": plan["label"],
        "expires_at": shop["expires_at"],
        "days_left": days_left,
        "grace_days": GRACE_DAYS,
        "status": status,
        "can_use": status in ("active", "grace"),
    }


# ── app-facing operations ──────────────────────────────────────────────────────

class LicenseError(Exception):
    def __init__(self, code: str, message: str, http_status: int, shop: Optional[dict] = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.http_status = http_status
        self.shop = shop


def activate(raw_code: str, device_id: str, label: str) -> tuple[str, dict]:
    code = normalize_code(raw_code)
    with db() as conn:
        shop = conn.execute("SELECT * FROM shops WHERE code = ?", (code,)).fetchone() if code else None
        if shop is None:
            raise LicenseError("invalid_code", "Kod lesen tidak sah.", 404)
        info = shop_status(shop)
        if not info["can_use"]:
            raise LicenseError(info["status"], "Lesen kedai ini tidak aktif.", 403, info)
        token = secrets.token_urlsafe(32)
        ts = iso(now())
        conn.execute(
            "INSERT INTO devices (shop_id, device_id, label, token_hash, created_at, last_seen_at) VALUES (?,?,?,?,?,?)",
            (shop["id"], device_id[:64], label[:80], hash_token(token), ts, ts),
        )
        conn.execute("UPDATE shops SET last_seen_at = ? WHERE id = ?", (ts, shop["id"]))
    return token, info


def check_token(token: str, count_swap: bool = False) -> dict:
    """Validate a bearer token. Raises LicenseError; returns shop status."""
    if not token:
        raise LicenseError("invalid_token", "Sila aktifkan aplikasi dengan kod lesen.", 401)
    with db() as conn:
        row = conn.execute(
            "SELECT s.*, d.id AS device_row FROM devices d JOIN shops s ON s.id = d.shop_id WHERE d.token_hash = ?",
            (hash_token(token),),
        ).fetchone()
        if row is None:
            raise LicenseError("invalid_token", "Sesi tidak sah. Sila masukkan kod lesen semula.", 401)
        info = shop_status(row)
        ts = iso(now())
        conn.execute("UPDATE devices SET last_seen_at = ? WHERE id = ?", (ts, row["device_row"]))
        if count_swap and info["can_use"]:
            conn.execute("UPDATE shops SET last_seen_at = ?, swap_count = swap_count + 1 WHERE id = ?", (ts, row["id"]))
        else:
            conn.execute("UPDATE shops SET last_seen_at = ? WHERE id = ?", (ts, row["id"]))
    if not info["can_use"]:
        msg = "Pakej kedai ini telah tamat." if info["status"] == "expired" else "Lesen kedai ini telah digantung."
        raise LicenseError(info["status"], msg, 403, info)
    return info


# ── admin operations ───────────────────────────────────────────────────────────

def _log_renewal(conn, shop_id: int, plan: str, before: Optional[str], after: str) -> None:
    p = PLANS[plan]
    conn.execute(
        "INSERT INTO renewals (shop_id, plan, amount, days, expires_before, expires_after, created_at) VALUES (?,?,?,?,?,?,?)",
        (shop_id, plan, p["price"], p["days"], before, after, iso(now())),
    )


def founding_used(conn) -> int:
    return conn.execute("SELECT COUNT(*) FROM shops WHERE plan = 'founding'").fetchone()[0]


def create_shop(name: str, phone: str, plan: str, notes: str = "") -> dict:
    if plan not in PLANS:
        raise ValueError("Pakej tidak sah.")
    name = name.strip()
    if not name:
        raise ValueError("Nama kedai diperlukan.")
    with db() as conn:
        if plan == "founding" and founding_used(conn) >= FOUNDING_LIMIT:
            raise ValueError(f"Kuota Harga Pengasas ({FOUNDING_LIMIT} kedai) sudah penuh.")
        expires = iso(end_of_day_myt(now() + timedelta(days=PLANS[plan]["days"])))
        for _ in range(10):
            code = new_code()
            try:
                cur = conn.execute(
                    "INSERT INTO shops (name, phone, notes, code, plan, expires_at, created_at) VALUES (?,?,?,?,?,?,?)",
                    (name, phone.strip(), notes.strip(), code, plan, expires, iso(now())),
                )
                break
            except sqlite3.IntegrityError:
                continue
        else:
            raise RuntimeError("Could not generate a unique code.")
        _log_renewal(conn, cur.lastrowid, plan, None, expires)
        return {"id": cur.lastrowid, "code": code, "expires_at": expires}


def renew_shop(shop_id: int, plan: str) -> str:
    """Extend from today, or from the current expiry if it is still in the future."""
    if plan not in PLANS:
        raise ValueError("Pakej tidak sah.")
    with db() as conn:
        shop = conn.execute("SELECT * FROM shops WHERE id = ?", (shop_id,)).fetchone()
        if shop is None:
            raise ValueError("Kedai tidak dijumpai.")
        if plan == "founding" and shop["plan"] != "founding" and founding_used(conn) >= FOUNDING_LIMIT:
            raise ValueError(f"Kuota Harga Pengasas ({FOUNDING_LIMIT} kedai) sudah penuh.")
        base = max(now(), parse(shop["expires_at"]))
        expires = iso(end_of_day_myt(base + timedelta(days=PLANS[plan]["days"])))
        conn.execute("UPDATE shops SET plan = ?, expires_at = ?, active = 1 WHERE id = ?", (plan, expires, shop_id))
        _log_renewal(conn, shop_id, plan, shop["expires_at"], expires)
        return expires


def update_shop(shop_id: int, name: str, phone: str, notes: str) -> None:
    if not name.strip():
        raise ValueError("Nama kedai diperlukan.")
    with db() as conn:
        conn.execute("UPDATE shops SET name = ?, phone = ?, notes = ? WHERE id = ?",
                     (name.strip(), phone.strip(), notes.strip(), shop_id))


def set_expiry(shop_id: int, date_myt: str) -> None:
    """Admin override: set the expiry to the end of a given YYYY-MM-DD (Malaysia time)."""
    d = datetime.strptime(date_myt, "%Y-%m-%d").replace(tzinfo=MYT)
    with db() as conn:
        conn.execute("UPDATE shops SET expires_at = ? WHERE id = ?", (iso(end_of_day_myt(d)), shop_id))


def set_active(shop_id: int, active: bool) -> None:
    with db() as conn:
        conn.execute("UPDATE shops SET active = ? WHERE id = ?", (1 if active else 0, shop_id))


def reset_devices(shop_id: int) -> None:
    """Sign out every device; they must enter the code again."""
    with db() as conn:
        conn.execute("DELETE FROM devices WHERE shop_id = ?", (shop_id,))


def regenerate_code(shop_id: int) -> str:
    """New code (old one stops working) and sign out every device."""
    with db() as conn:
        for _ in range(10):
            code = new_code()
            try:
                conn.execute("UPDATE shops SET code = ? WHERE id = ?", (code, shop_id))
                break
            except sqlite3.IntegrityError:
                continue
        conn.execute("DELETE FROM devices WHERE shop_id = ?", (shop_id,))
        return code


def delete_shop(shop_id: int) -> None:
    with db() as conn:
        conn.execute("DELETE FROM shops WHERE id = ?", (shop_id,))


def list_shops() -> list[dict]:
    with db() as conn:
        shops = conn.execute("SELECT * FROM shops ORDER BY expires_at ASC").fetchall()
        devs = conn.execute(
            "SELECT shop_id, COUNT(*) AS n, MAX(last_seen_at) AS seen FROM devices GROUP BY shop_id"
        ).fetchall()
        dev_map = {d["shop_id"]: d for d in devs}
        renewals = conn.execute("SELECT * FROM renewals ORDER BY created_at DESC").fetchall()
    ren_map: dict[int, list] = {}
    for r in renewals:
        ren_map.setdefault(r["shop_id"], []).append(dict(r))
    out = []
    for s in shops:
        d = dev_map.get(s["id"])
        out.append({**dict(s), **{"info": shop_status(s)},
                    "devices": d["n"] if d else 0,
                    "renewals": ren_map.get(s["id"], [])})
    return out


def stats() -> dict:
    with db() as conn:
        used = founding_used(conn)
        year_ago = iso(now() - timedelta(days=365))
        revenue = conn.execute("SELECT COALESCE(SUM(amount),0) FROM renewals WHERE created_at >= ?", (year_ago,)).fetchone()[0]
    return {"founding_used": used, "founding_limit": FOUNDING_LIMIT, "revenue_12m": revenue}


# ── activation brute-force guard (in memory, per IP) ───────────────────────────

_FAILS: dict[str, list[float]] = {}
_WINDOW, _MAX_FAILS = 600, 10


def too_many_failures(ip: str) -> bool:
    t = time.time()
    hits = [x for x in _FAILS.get(ip, []) if t - x < _WINDOW]
    _FAILS[ip] = hits
    return len(hits) >= _MAX_FAILS


def record_failure(ip: str) -> None:
    _FAILS.setdefault(ip, []).append(time.time())
