import type { Metadata } from "next";
import { Suspense } from "react";
import SuccessClient from "./SuccessClient";

export const metadata: Metadata = { title: "Thank you — Chronosity" };

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <p style={{ color: "var(--color-text-muted)" }}>Loading…</p>
        </div>
      }
    >
      <SuccessClient />
    </Suspense>
  );
}
