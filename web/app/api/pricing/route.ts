import { getSql } from "@/lib/db";

export const revalidate = 30;

export async function GET() {
  try {
    const sql = getSql();
    const rows =
      await sql`SELECT price_cents, early_bird_price_cents, sold_count, early_bird_limit FROM pricing_tier WHERE id = 1`;
    const tier = rows[0] ?? {
      price_cents: 1000,
      early_bird_price_cents: 1000,
      sold_count: 0,
      early_bird_limit: 10000,
    };
    const isEarlyBird = tier.sold_count < tier.early_bird_limit;
    return Response.json({
      priceCents: isEarlyBird ? tier.early_bird_price_cents : tier.price_cents,
      soldCount: tier.sold_count,
      earlyBirdLimit: tier.early_bird_limit,
      spotsLeft: Math.max(0, tier.early_bird_limit - tier.sold_count),
      isEarlyBird,
    });
  } catch (err) {
    console.error("Pricing fetch error:", err);
    return Response.json(
      { priceCents: 1000, soldCount: 0, earlyBirdLimit: 10000, spotsLeft: 10000, isEarlyBird: true },
      { status: 200 }
    );
  }
}
