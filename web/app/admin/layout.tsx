import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Admin — Chronosity",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "80px 24px", textAlign: "center", color: "var(--color-text-muted)" }}>
          Loading…
        </div>
      }
    >
      {children}
    </Suspense>
  );
}