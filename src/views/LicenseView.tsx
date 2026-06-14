import { useState, useEffect } from "react";
import { activateLicense, getLicenseStatus } from "../lib/api";
import type { LicenseStatus } from "../lib/types";
import { KeyRound, CheckCircle2, ExternalLink } from "lucide-react";

export default function LicenseView() {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    getLicenseStatus().then(setStatus).catch(() => null);
  }, []);

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await activateLicense(key.trim());
      const updated = await getLicenseStatus();
      setStatus(updated);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  if (status?.activated) {
    return (
      <div className="p-6 max-w-lg">
        <h1 className="text-xl font-semibold text-text mb-1">License</h1>
        <p className="text-text-muted text-sm mb-6">Your copy of Chronosity is activated.</p>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <CheckCircle2 size={22} className="text-success" />
            <span className="font-semibold text-text">Active</span>
          </div>
          <div className="mb-4">
            <p className="text-xs font-semibold text-text-muted uppercase tracking-widest mb-1">
              License key
            </p>
            <p className="font-mono text-sm text-primary">{status.key}</p>
          </div>
          {status.activatedAtMs && (
            <p className="text-xs text-text-muted">
              Activated {new Date(status.activatedAtMs).toLocaleDateString()}
            </p>
          )}
          <a
            href="https://chronosity.com/account"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            View affiliate dashboard <ExternalLink size={12} />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-lg">
      <h1 className="text-xl font-semibold text-text mb-1">Activate License</h1>
      <p className="text-text-muted text-sm mb-6">
        Enter the license key from your purchase confirmation email to activate Chronosity.
      </p>

      <div className="bg-card border border-border rounded-xl p-6">
        <form onSubmit={handleActivate} className="space-y-4">
          <div>
            <label
              htmlFor="license-key"
              className="block text-xs font-semibold text-text-muted uppercase tracking-widest mb-2"
            >
              License key
            </label>
            <div className="flex items-center gap-2 bg-bg border border-border rounded-lg px-3">
              <KeyRound size={15} className="text-text-muted shrink-0" />
              <input
                id="license-key"
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="CHRON-XXXXXX-XXXXXX-XXXXXX"
                className="flex-1 bg-transparent py-2.5 text-sm text-text placeholder:text-text-muted/50 font-mono outline-none"
                required
              />
            </div>
          </div>

          {error && (
            <p className="text-[hsl(0,80%,65%)] text-sm">{error}</p>
          )}

          {success && (
            <p className="text-success text-sm flex items-center gap-1.5">
              <CheckCircle2 size={14} /> License activated!
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !key.trim()}
            className="w-full py-2.5 rounded-lg bg-primary text-[hsl(222,47%,8%)] font-semibold text-sm transition hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Activating…" : "Activate"}
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-border">
          <p className="text-xs text-text-muted">
            Don&apos;t have a license?{" "}
            <a
              href="https://chronosity.com/pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Buy one for $10 →
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
