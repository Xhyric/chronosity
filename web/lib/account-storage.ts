const LICENSE_KEY_STORAGE = "chronosity_license_key";

export function saveLicenseKey(key: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LICENSE_KEY_STORAGE, key.trim().toUpperCase());
}

export function getSavedLicenseKey(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(LICENSE_KEY_STORAGE);
}

export function clearSavedLicenseKey(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LICENSE_KEY_STORAGE);
}
