import { getStripe } from "@/lib/stripe";
import { getSql } from "@/lib/db";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

export async function POST(req: Request) {
  try {
    const sql = getSql();
    const stripe = getStripe();
    const body = await req.json().catch(() => ({}));
    const ref = typeof body.ref === "string" ? body.ref : "";

    // Get current price from Neon (Phase 4: early-bird counter)
    const rows =
      await sql`SELECT price_cents, early_bird_price_cents, sold_count, early_bird_limit FROM pricing_tier WHERE id = 1`;
    const tier = rows[0];
    const priceCents =
      tier && tier.sold_count < tier.early_bird_limit
        ? tier.early_bird_price_cents
        : (tier?.price_cents ?? 1000);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: priceCents,
            product_data: {
              name: "Chronosity — Lifetime License",
              description:
                "LAN file sync for all your devices. One-time payment, yours forever.",
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/pricing`,
      metadata: { ref },
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("Checkout error:", err);
    return Response.json({ error: "Failed to create checkout session" }, { status: 500 });
  }
}
