const STORAGE_KEY = "chronosity_ref";
const EXPIRY_DAYS = 30;
const REF_PATTERN = /^[a-f0-9]{10}$/;

interface StoredReferral {
  code: string;
  expiresAt: number;
}

function isClient(): boolean {
  return typeof window !== "undefined";
}

export function isValidReferralCode(code: string): boolean {
  return REF_PATTERN.test(code.toLowerCase());
}

export function captureReferralFromUrl(): void {
  if (!isClient()) return;

  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref")?.trim().toLowerCase();
  if (!ref || !isValidReferralCode(ref)) return;

  const stored: StoredReferral = {
    code: ref,
    expiresAt: Date.now() + EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
}

export function getStoredReferral(): string | null {
  if (!isClient()) return null;

  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const stored = JSON.parse(raw) as StoredReferral;
    if (!stored.code || !stored.expiresAt || Date.now() > stored.expiresAt) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return isValidReferralCode(stored.code) ? stored.code : null;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearStoredReferral(): void {
  if (!isClient()) return;
  sessionStorage.removeItem(STORAGE_KEY);
}

export function hasStoredReferral(): boolean {
  return getStoredReferral() !== null;
}
