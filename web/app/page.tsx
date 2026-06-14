import { Hero } from "@/components/sections/Hero";
import { Features } from "@/components/sections/Features";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PricingSection } from "@/components/sections/PricingSection";
import { AffiliateSection } from "@/components/sections/AffiliateSection";
import { getPricingData } from "@/lib/pricing";

export const revalidate = 60;

export default async function Home() {
  const pricing = await getPricingData();

  return (
    <>
      <Hero />
      <Features />
      <HowItWorks />
      <PricingSection
        priceCents={pricing.priceCents}
        soldCount={pricing.soldCount}
        earlyBirdLimit={pricing.earlyBirdLimit}
      />
      <AffiliateSection />
    </>
  );
}
