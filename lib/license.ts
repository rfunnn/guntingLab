/**
 * Shop licence for this install.
 *
 * The shop enters its licence code once (ActivationScreen). The backend
 * returns a device token, kept in the app's private storage and sent with
 * every face-swap request. The server decides on every call whether the
 * shop's package is still valid; this module only caches the last answer so
 * the app can show the shop name and expiry warnings, even offline.
 */
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

const BACKEND_URL = (process.env.EXPO_PUBLIC_BACKEND_URL ?? '').replace(/\/$/, '');
const IS_WEB = Platform.OS === 'web';
const FILE = `${FileSystem.documentDirectory}license.json`;
const WEB_KEY = 'guntinglab.license';

export type LicenseStatus = 'active' | 'grace' | 'expired' | 'suspended';

export type ShopLicense = {
  name: string;
  plan: string;
  plan_label: string;
  expires_at: string;   // ISO-8601
  days_left: number;    // negative once expired
  grace_days: number;
  status: LicenseStatus;
  can_use: boolean;
};

type Stored = { token: string | null; deviceId: string; shop: ShopLicense | null };

/** Why the app sent the user to the activation screen. */
export type LicenseProblem = 'invalid_token' | 'expired' | 'suspended';

export class LicenseError extends Error {
  constructor(public code: string, message: string, public shop: ShopLicense | null = null) {
    super(message);
    this.name = 'LicenseError';
  }
}

export const isLicenseError = (e: unknown): e is LicenseError => e instanceof LicenseError;

let state: Stored = { token: null, deviceId: '', shop: null };
let loaded = false;
const listeners = new Set<(s: ShopLicense | null) => void>();
let problemHandler: ((p: LicenseProblem, shop: ShopLicense | null) => void) | null = null;

// ── storage ─────────────────────────────────────────────────────────────────

function randomId(): string {
  const c = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function readStored(): Promise<Stored | null> {
  try {
    if (IS_WEB) {
      const raw = globalThis.localStorage?.getItem(WEB_KEY);
      return raw ? JSON.parse(raw) : null;
    }
    const info = await FileSystem.getInfoAsync(FILE);
    if (!info.exists) return null;
    return JSON.parse(await FileSystem.readAsStringAsync(FILE));
  } catch {
    return null;
  }
}

async function save(): Promise<void> {
  const raw = JSON.stringify(state);
  try {
    if (IS_WEB) globalThis.localStorage?.setItem(WEB_KEY, raw);
    else await FileSystem.writeAsStringAsync(FILE, raw);
  } catch {
    // Non-fatal: the user would simply need to re-enter the code next launch.
  }
  listeners.forEach(fn => fn(state.shop));
}

/** Load the saved licence. Call once at startup before rendering screens. */
export async function loadLicense(): Promise<Stored> {
  if (!loaded) {
    const s = await readStored();
    state = { token: s?.token ?? null, deviceId: s?.deviceId || randomId(), shop: s?.shop ?? null };
    loaded = true;
    if (!s?.deviceId) await save();
  }
  return state;
}

export const getToken = () => state.token;
export const getShop = () => state.shop;
export const hasLicense = () => !!state.token;

/** Subscribe to licence changes (activation, refresh, sign-out). */
export function onLicenseChange(fn: (s: ShopLicense | null) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** App.tsx registers this to send the user to the activation screen. */
export function setLicenseProblemHandler(fn: typeof problemHandler) {
  problemHandler = fn;
}

// ── server calls ────────────────────────────────────────────────────────────

async function parseError(res: Response): Promise<LicenseError> {
  let body: any = null;
  try { body = await res.json(); } catch {}
  const code = body?.code ?? `http_${res.status}`;
  const msg = body?.message ?? body?.detail ?? `Ralat pelayan (${res.status}).`;
  return new LicenseError(code, String(msg), body?.shop ?? null);
}

function requireBackend() {
  if (!BACKEND_URL) {
    throw new LicenseError('no_backend', 'EXPO_PUBLIC_BACKEND_URL belum ditetapkan.');
  }
}

/** Exchange a licence code for a device token. Throws LicenseError with a BM message. */
export async function activate(code: string): Promise<ShopLicense> {
  requireBackend();
  await loadLicense();
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/license/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        device_id: state.deviceId,
        device_label: `${Platform.OS} ${String(Platform.Version ?? '')}`.trim(),
      }),
    });
  } catch {
    throw new LicenseError('offline', 'Tiada sambungan internet. Semak sambungan dan cuba lagi.');
  }
  if (!res.ok) throw await parseError(res);
  const data = await res.json();
  state = { ...state, token: data.token, shop: data.shop };
  await save();
  return data.shop;
}

/**
 * Ask the server for the latest status (name, plan, expiry). Returns the
 * cached licence when offline. Reports invalid/expired/suspended to the
 * problem handler.
 */
export async function refreshLicense(): Promise<ShopLicense | null> {
  await loadLicense();
  if (!state.token || !BACKEND_URL) return state.shop;
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/license/status`, {
      headers: { Authorization: `Bearer ${state.token}` },
    });
  } catch {
    return state.shop; // offline: keep using the cached status
  }
  if (res.ok) {
    state = { ...state, shop: (await res.json()).shop };
    await save();
    return state.shop;
  }
  await handleLicenseFailure(res);
  return state.shop;
}

/**
 * Called by API clients on a non-OK response. If it is a licence problem
 * (401 invalid token, 403 expired/suspended) it updates state, notifies the
 * app and returns the LicenseError to throw; otherwise returns null.
 */
export async function handleLicenseFailure(res: Response): Promise<LicenseError | null> {
  if (res.status !== 401 && res.status !== 403) return null;
  const err = await parseError(res);
  if (err.code === 'invalid_token') {
    state = { ...state, token: null };
    await save();
    problemHandler?.('invalid_token', state.shop);
    return err;
  }
  if (err.code === 'expired' || err.code === 'suspended') {
    if (err.shop) state = { ...state, shop: err.shop };
    await save();
    problemHandler?.(err.code, state.shop);
    return err;
  }
  return null;
}

/** Remove the code from this device (e.g. to enter another shop's code). */
export async function signOut(): Promise<void> {
  await loadLicense();
  state = { ...state, token: null, shop: null };
  await save();
}

// ── display helpers ─────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

/** "10 Dis 2027" in Malaysia time. */
export function formatExpiry(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 8 * 3600 * 1000); // shift to UTC+8
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Banner text when the shop should renew soon, else null. */
export function renewalWarning(shop: ShopLicense | null): string | null {
  if (!shop) return null;
  if (shop.status === 'grace') {
    const left = shop.grace_days + shop.days_left; // days_left is negative here
    return `Pakej telah tamat. Aplikasi akan berhenti dalam ${Math.max(left, 0)} hari. Sila perbaharui.`;
  }
  if (shop.status === 'active' && shop.days_left <= 7) {
    return shop.days_left <= 0
      ? 'Pakej tamat hari ini. Sila perbaharui.'
      : `Pakej tamat dalam ${shop.days_left} hari. Sila perbaharui.`;
  }
  return null;
}

export const SUPPORT_WHATSAPP = '60129190025';
