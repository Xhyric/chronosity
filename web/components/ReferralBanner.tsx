"use client";

import { useEffect, useState } from "react";
import { getStoredReferral } from "@/lib/referral";

export function ReferralBanner() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(getStoredReferral() !== null);
  }, []);

  if (!active) return null;

  return (
    <div
      style={{
        background: "rgba(40,201,240,0.08)",
        border: "1px solid rgba(40,201,240,0.2)",
        borderRadius: 8,
        padding: "10px 16px",
        marginBottom: 20,
        fontSize: 13,
        color: "var(--color-primary)",
        textAlign: "center",
      }}
    >
      You&apos;re buying through a referral link — thanks for supporting a Chronosity user.
    </div>
  );
}
