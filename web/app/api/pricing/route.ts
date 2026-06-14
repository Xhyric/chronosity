import { getPricingData } from "@/lib/pricing";

export const revalidate = 30;

export async function GET() {
  try {
    const pricing = await getPricingData();
    return Response.json(pricing);
  } catch (err) {
    console.error("Pricing fetch error:", err);
    return Response.json(
      { priceCents: 1000, soldCount: 0, earlyBirdLimit: 10000, spotsLeft: 10000, isEarlyBird: true },
      { status: 200 }
    );
  }
}
