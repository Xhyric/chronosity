import { Hero } from "@/components/sections/Hero";
import { Features } from "@/components/sections/Features";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PricingSection } from "@/components/sections/PricingSection";
import { AffiliateSection } from "@/components/sections/AffiliateSection";

async function getPricingData() {
  try {
    const { getSql } = await import("@/lib/db");
    const sql = getSql();
    const rows = await sql`SELECT price_cents, sold_count, early_bird_limit FROM pricing_tier WHERE id = 1`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export const revalidate = 60; // Revalidate pricing every 60 seconds

export default async function Home() {
  const pricing = await getPricingData();

  return (
    <>
      <Hero />
      <Features />
      <HowItWorks />
      <PricingSection
        priceCents={pricing?.price_cents ?? 1000}
        soldCount={pricing?.sold_count ?? 0}
        earlyBirdLimit={pricing?.early_bird_limit ?? 10000}
      />
      <AffiliateSection />
    </>
  );
}
