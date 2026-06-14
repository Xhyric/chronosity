import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Affiliate Program — Chronosity",
  description:
    "Earn 50% on every Chronosity sale you refer. Share your link, get paid via Stripe Connect.",
};

export default function AffiliateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
