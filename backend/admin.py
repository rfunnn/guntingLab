"""
/admin — manage barbershop licences from a browser (phone friendly).

Protected by HTTP Basic auth: ADMIN_USER (default "admin") / ADMIN_PASSWORD.
If ADMIN_PASSWORD is not set the page is disabled. Serve it over HTTPS in
production: Basic auth sends the password with every request.
"""
from __future__ import annotations

import hashlib
import hmac
import html
import os
import secrets
from datetime import datetime
from urllib.parse import quote

from fastapi import APIRouter, Depends, Form, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials

import licensing as lic

router = APIRouter(prefix="/admin", include_in_schema=False)
_basic = HTTPBasic(realm="GuntingLab Admin")

ADMIN_USER = os.environ.get("ADMIN_USER", "admin")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")
APK_URL = os.environ.get("APK_URL", "https://guntinglab.my/downloads/guntinglab.apk")


def require_admin(creds: HTTPBasicCredentials = Depends(_basic)) -> str:
    if not ADMIN_PASSWORD:
        raise HTTPException(503, "Admin disabled: set ADMIN_PASSWORD in backend/.env")
    ok_user = secrets.compare_digest(creds.username.encode(), ADMIN_USER.encode())
    ok_pass = secrets.compare_digest(creds.password.encode(), ADMIN_PASSWORD.encode())
    if not (ok_user and ok_pass):
        raise HTTPException(401, "Unauthorized", headers={"WWW-Authenticate": 'Basic realm="GuntingLab Admin"'})
    return creds.username


def _csrf() -> str:
    # The browser re-sends Basic credentials to any form post, so every form
    # carries this token: a page on another site cannot know it.
    return hmac.new(ADMIN_PASSWORD.encode(), b"guntinglab-admin-csrf", hashlib.sha256).hexdigest()[:32]


def _check_csrf(token: str) -> None:
    if not secrets.compare_digest(token or "", _csrf()):
        raise HTTPException(400, "Borang tamat tempoh. Muat semula halaman dan cuba lagi.")


def _back(msg: str = "", err: str = "", code: str = "", shop: int | None = None) -> RedirectResponse:
    q = []
    if msg:
        q.append("msg=" + quote(msg))
    if err:
        q.append("err=" + quote(err))
    if code:
        q.append("code=" + quote(code))
    if shop:
        q.append(f"shop={shop}")
    return RedirectResponse("/admin" + ("?" + "&".join(q) if q else ""), status_code=303)


# ── rendering helpers ─────────────────────────────────────────────────────────

e = html.escape


def _date(iso_s: str | None) -> str:
    if not iso_s:
        return "—"
    return lic.parse(iso_s).astimezone(lic.MYT).strftime("%d %b %Y")


def _datetime(iso_s: str | None) -> str:
    if not iso_s:
        return "—"
    return lic.parse(iso_s).astimezone(lic.MYT).strftime("%d %b %Y, %H:%M")


def _wa_phone(phone: str) -> str:
    d = "".join(ch for ch in phone if ch.isdigit())
    if d.startswith("0"):
        d = "6" + d
    return d


def _welcome_msg(name: str, code: str, plan: str, expires: str) -> str:
    return (
        f"Terima kasih {name}! Lesen GuntingLab anda sudah aktif.\n\n"
        f"Kod lesen: {code}\n"
        f"Pakej: {lic.PLANS[plan]['label']}\n"
        f"Sah sehingga: {_date(expires)}\n\n"
        f"1. Muat turun aplikasi: {APK_URL}\n"
        f"2. Buka aplikasi dan masukkan kod lesen di atas.\n\n"
        f"Kod ini boleh digunakan pada semua telefon/tablet di kedai anda. Jangan kongsi dengan kedai lain."
    )


def _badge(info: dict) -> str:
    st, d = info["status"], info["days_left"]
    if st == "suspended":
        return '<span class="b b-off">Digantung</span>'
    if st == "expired":
        return '<span class="b b-off">Tamat</span>'
    if st == "grace":
        return f'<span class="b b-warn">Tamat · tempoh tangguh</span>'
    if d <= 7:
        return f'<span class="b b-warn">{d} hari lagi</span>'
    return f'<span class="b b-ok">Aktif · {d} hari</span>'


def _plan_options(selected: str = "") -> str:
    return "".join(
        f'<option value="{k}"{" selected" if k == selected else ""}>{e(p["label"])} · RM{p["price"]} · {p["days"]} hari</option>'
        for k, p in lic.PLANS.items()
    )


CSS = """
:root{--bg:#0A0A0F;--card:#14141C;--card2:#1C1C28;--line:#2A2A3C;--ink:#F5F5FF;--muted:#9494B0;--v:#7C3AED;--l:#A78BFA;--ok:#10B981;--warn:#FFD23F;--bad:#FF4D6D}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.wrap{max-width:1100px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:22px;margin:0}h1 b{color:var(--l)}h2{font-size:16px;margin:0 0 12px}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}
.stats{display:flex;gap:10px;flex-wrap:wrap}.stat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 14px;font-size:13px;color:var(--muted)}.stat b{color:var(--ink);font-size:16px;margin-right:4px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;margin-bottom:16px}
.flash{padding:12px 16px;border-radius:12px;margin-bottom:16px}.flash.ok{background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.5)}.flash.err{background:rgba(255,77,109,.12);border:1px solid rgba(255,77,109,.5)}
.newcode{text-align:center;padding:22px;border:1px solid var(--v);background:radial-gradient(400px 160px at 50% 0,rgba(124,58,237,.3),transparent),var(--card)}
.newcode .code{font:700 34px/1.2 ui-monospace,Consolas,monospace;letter-spacing:.06em;margin:8px 0 14px;user-select:all}
form.grid{display:grid;grid-template-columns:2fr 1.3fr 2fr 2fr auto;gap:10px;align-items:end}
label{display:block;font-size:12px;color:var(--muted);margin-bottom:4px}
input,select,textarea{width:100%;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:9px 11px;font:inherit}
textarea{min-height:60px}
button,.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:var(--v);color:#fff;border:0;border-radius:10px;padding:9px 14px;font:600 14px system-ui;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn-ghost{background:transparent;border:1px solid var(--line);color:var(--ink)}.btn-bad{background:transparent;border:1px solid rgba(255,77,109,.6);color:var(--bad)}.btn-wa{background:#25D366;color:#06210f}
table{width:100%;border-collapse:collapse}th{font-size:12px;color:var(--muted);text-align:left;font-weight:500;padding:8px 10px;border-bottom:1px solid var(--line)}
td{padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:top}tr:last-child td{border-bottom:0}
.mono{font-family:ui-monospace,Consolas,monospace}.muted{color:var(--muted);font-size:13px}
.b{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600}.b-ok{background:rgba(16,185,129,.15);color:var(--ok)}.b-warn{background:rgba(255,210,63,.15);color:var(--warn)}.b-off{background:rgba(255,77,109,.15);color:var(--bad)}
details{margin-top:8px}summary{cursor:pointer;color:var(--l);font-size:13px}
.acts{display:grid;gap:12px;margin-top:12px;padding:14px;background:var(--card2);border-radius:12px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:end}.row>*{flex:1 1 180px;min-width:0}.row>button,.row>.btn{flex:0 0 auto}
.inline{display:inline}.nowrap{white-space:nowrap}
.btns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
tr.manage>td{padding-top:0}.acts{margin-top:0}
.hist{font-size:12px;color:var(--muted);margin:0;padding-left:18px}
.filter{margin-bottom:12px}
@media (max-width:820px){form.grid{grid-template-columns:1fr 1fr}form.grid .full{grid-column:1/-1}
 thead{display:none}tr{display:block;border-bottom:1px solid var(--line);padding:10px 0}td{display:block;border:0;padding:4px 0}}
"""


def _shop_row(s: dict, csrf: str) -> str:
    info, sid = s["info"], s["id"]
    hidden = f'<input type="hidden" name="csrf" value="{csrf}"><input type="hidden" name="shop_id" value="{sid}">'
    wa = ""
    if s["phone"]:
        wa = (f'<a class="btn btn-wa" target="_blank" rel="noopener" '
              f'href="https://wa.me/{_wa_phone(s["phone"])}?text={quote(_welcome_msg(s["name"], s["code"], s["plan"], s["expires_at"]))}">'
              f'Hantar kod (WhatsApp)</a>')
    hist = "".join(
        f'<li>{_date(r["created_at"])}: {e(lic.PLANS.get(r["plan"], {"label": r["plan"]})["label"])} · RM{r["amount"]} → sah hingga {_date(r["expires_after"])}</li>'
        for r in s["renewals"]
    ) or "<li>Tiada rekod</li>"
    toggle = (
        f'<form method="post" action="/admin/active" class="inline">{hidden}<input type="hidden" name="active" value="0">'
        f'<button class="btn-ghost" onclick="return confirm(\'Gantung lesen {e(s["name"])}? Aplikasi akan berhenti berfungsi serta-merta.\')">Gantung</button></form>'
        if s["active"] else
        f'<form method="post" action="/admin/active" class="inline">{hidden}<input type="hidden" name="active" value="1"><button>Aktifkan semula</button></form>'
    )
    return f"""
<tr id="shop-{sid}" data-search="{e((s['name'] + ' ' + s['code'] + ' ' + s['phone']).lower())}">
  <td><b>{e(s['name'])}</b><div class="muted">{e(s['phone']) or '—'}</div>{f'<div class="muted">{e(s["notes"])}</div>' if s['notes'] else ''}</td>
  <td class="mono nowrap">{e(s['code'])}</td>
  <td>{e(info['plan_label'])}</td>
  <td>{_date(s['expires_at'])}<div>{_badge(info)}</div></td>
  <td>{s['devices']} peranti<div class="muted">{s['swap_count']} gaya dijana</div><div class="muted">Terakhir: {_datetime(s['last_seen_at'])}</div></td>
  <td><button type="button" class="btn-ghost" onclick="const r=document.getElementById('m-{sid}');r.hidden=!r.hidden">Urus</button></td>
</tr>
<tr id="m-{sid}" class="manage" hidden><td colspan="6">
    <div class="acts">
      <form method="post" action="/admin/renew" class="row">{hidden}
        <div><label>Perbaharui / tukar pakej (bermula dari tarikh tamat semasa)</label><select name="plan">{_plan_options(s['plan'] if s['plan'] != 'trial' else 'standard_year')}</select></div>
        <button onclick="return confirm('Rekod bayaran dan lanjutkan tempoh?')">Perbaharui</button>
      </form>
      <form method="post" action="/admin/update" class="row">{hidden}
        <div><label>Nama kedai (disebut oleh pembantu)</label><input name="name" value="{e(s['name'])}" required></div>
        <div><label>No. telefon</label><input name="phone" value="{e(s['phone'])}"></div>
        <div><label>Nota</label><input name="notes" value="{e(s['notes'])}"></div>
        <button class="btn-ghost">Simpan</button>
      </form>
      <form method="post" action="/admin/expiry" class="row">{hidden}
        <div><label>Tukar tarikh tamat secara manual</label><input type="date" name="date" value="{lic.parse(s['expires_at']).astimezone(lic.MYT).strftime('%Y-%m-%d')}" required></div>
        <button class="btn-ghost">Tetapkan</button>
      </form>
      <div class="btns">
        {wa}
        {toggle}
        <form method="post" action="/admin/reset-devices" class="inline">{hidden}<button class="btn-ghost" onclick="return confirm('Log keluar semua peranti kedai ini? Mereka perlu masukkan kod semula.')">Log keluar semua peranti</button></form>
        <form method="post" action="/admin/new-code" class="inline">{hidden}<button class="btn-ghost" onclick="return confirm('Jana kod baru? Kod lama berhenti berfungsi dan semua peranti dilog keluar.')">Jana kod baru</button></form>
        <form method="post" action="/admin/delete" class="inline">{hidden}<button class="btn-bad" onclick="return confirm('PADAM {e(s["name"])} terus? Tindakan ini tidak boleh dibatalkan.')">Padam</button></form>
      </div>
      <div><label>Sejarah bayaran</label><ul class="hist">{hist}</ul></div>
    </div>
</td></tr>"""


@router.get("", response_class=HTMLResponse)
def admin_page(request: Request, _: str = Depends(require_admin)):
    q = request.query_params
    csrf = _csrf()
    shops = lic.list_shops()
    st = lic.stats()
    active = sum(1 for s in shops if s["info"]["can_use"])
    expiring = sum(1 for s in shops if s["info"]["can_use"] and s["info"]["days_left"] <= 7)

    flash = ""
    if q.get("msg"):
        flash += f'<div class="flash ok">{e(q["msg"])}</div>'
    if q.get("err"):
        flash += f'<div class="flash err">{e(q["err"])}</div>'

    newcode = ""
    if q.get("code") and q.get("shop"):
        s = next((x for x in shops if str(x["id"]) == q["shop"]), None)
        if s:
            wa = ""
            if s["phone"]:
                wa = (f'<a class="btn btn-wa" target="_blank" rel="noopener" '
                      f'href="https://wa.me/{_wa_phone(s["phone"])}?text={quote(_welcome_msg(s["name"], s["code"], s["plan"], s["expires_at"]))}">'
                      f'Hantar kod kepada {e(s["name"])} (WhatsApp)</a>')
            newcode = f"""<div class="card newcode"><div class="muted">Kod lesen untuk <b>{e(s['name'])}</b></div>
<div class="code">{e(s['code'])}</div>{wa}
<div class="muted" style="margin-top:10px">{e(s['info']['plan_label'])} · sah hingga {_date(s['expires_at'])}</div></div>"""

    rows = "".join(_shop_row(s, csrf) for s in shops) or '<tr><td colspan="6" class="muted">Belum ada kedai. Tambah kedai pertama di atas.</td></tr>'
    founding_full = st["founding_used"] >= st["founding_limit"]

    page = f"""<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>GuntingLab Admin</title><style>{CSS}</style></head><body><div class="wrap">
<div class="top"><h1>Gunting<b>Lab</b> Admin</h1>
<div class="stats"><div class="stat"><b>{active}</b>kedai aktif</div><div class="stat"><b>{expiring}</b>tamat ≤ 7 hari</div>
<div class="stat"><b>{st['founding_used']}/{st['founding_limit']}</b>Harga Pengasas{' (penuh)' if founding_full else ''}</div>
<div class="stat"><b>RM{st['revenue_12m']}</b>12 bulan lepas</div></div></div>
{flash}{newcode}
<div class="card"><h2>Tambah kedai baru</h2>
<form method="post" action="/admin/create" class="grid"><input type="hidden" name="csrf" value="{csrf}">
<div class="full"><label>Nama kedai</label><input name="name" required placeholder="cth. Joe's Barber"></div>
<div><label>No. telefon (WhatsApp)</label><input name="phone" placeholder="012-345 6789" inputmode="tel"></div>
<div><label>Pakej</label><select name="plan">{_plan_options('trial')}</select></div>
<div><label>Nota (pilihan)</label><input name="notes" placeholder="cth. Shah Alam, bayar tunai"></div>
<button>Jana kod</button></form></div>
<div class="card"><input class="filter" placeholder="Cari nama, kod atau telefon…" oninput="for(const r of document.querySelectorAll('tr[data-search]')){{const h=!r.dataset.search.includes(this.value.toLowerCase());r.style.display=h?'none':'';if(h)r.nextElementSibling.hidden=true}}">
<table><thead><tr><th>Kedai</th><th>Kod</th><th>Pakej</th><th>Tamat</th><th>Penggunaan</th><th></th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="muted">Tarikh dalam waktu Malaysia. Kedai yang tamat masih boleh guna aplikasi selama {lic.GRACE_DAYS} hari (tempoh tangguh) dengan amaran.</p>
</div></body></html>"""
    return HTMLResponse(page)


# ── actions ───────────────────────────────────────────────────────────────────

@router.post("/create")
def admin_create(csrf: str = Form(""), name: str = Form(""), phone: str = Form(""), plan: str = Form("trial"),
                 notes: str = Form(""), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    try:
        r = lic.create_shop(name, phone, plan, notes)
    except ValueError as exc:
        return _back(err=str(exc))
    return _back(msg=f"Kedai {name.strip()} ditambah.", code=r["code"], shop=r["id"])


@router.post("/renew")
def admin_renew(csrf: str = Form(""), shop_id: int = Form(...), plan: str = Form(...), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    try:
        exp = lic.renew_shop(shop_id, plan)
    except ValueError as exc:
        return _back(err=str(exc))
    return _back(msg=f"Diperbaharui: {lic.PLANS[plan]['label']}, sah hingga {_date(exp)}.")


@router.post("/update")
def admin_update(csrf: str = Form(""), shop_id: int = Form(...), name: str = Form(""), phone: str = Form(""),
                 notes: str = Form(""), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    try:
        lic.update_shop(shop_id, name, phone, notes)
    except ValueError as exc:
        return _back(err=str(exc))
    return _back(msg="Maklumat kedai disimpan.")


@router.post("/expiry")
def admin_expiry(csrf: str = Form(""), shop_id: int = Form(...), date: str = Form(...), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    try:
        datetime.strptime(date, "%Y-%m-%d")
    except ValueError:
        return _back(err="Tarikh tidak sah.")
    lic.set_expiry(shop_id, date)
    return _back(msg=f"Tarikh tamat ditukar ke {date}.")


@router.post("/active")
def admin_active(csrf: str = Form(""), shop_id: int = Form(...), active: int = Form(...), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    lic.set_active(shop_id, bool(active))
    return _back(msg="Lesen diaktifkan semula." if active else "Lesen digantung.")


@router.post("/reset-devices")
def admin_reset(csrf: str = Form(""), shop_id: int = Form(...), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    lic.reset_devices(shop_id)
    return _back(msg="Semua peranti dilog keluar.")


@router.post("/new-code")
def admin_new_code(csrf: str = Form(""), shop_id: int = Form(...), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    code = lic.regenerate_code(shop_id)
    return _back(msg="Kod baru dijana. Kod lama tidak lagi sah.", code=code, shop=shop_id)


@router.post("/delete")
def admin_delete(csrf: str = Form(""), shop_id: int = Form(...), _: str = Depends(require_admin)):
    _check_csrf(csrf)
    lic.delete_shop(shop_id)
    return _back(msg="Kedai dipadam.")
