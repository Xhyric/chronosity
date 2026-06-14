import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getSql } from "@/lib/db";

function appUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com").trim();
  if (/^https?:\/\//i.test(raw)) return raw.replace(/\/$/, "");
  return `https://${raw.replace(/^\/+/, "")}`;
}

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
    const priceCents = Number(
      tier && tier.sold_count < tier.early_bird_limit
        ? tier.early_bird_price_cents
        : (tier?.price_cents ?? 1000)
    );
    if (!Number.isFinite(priceCents) || priceCents < 50) {
      throw new Error(`Invalid price from database: ${priceCents}`);
    }

    const baseUrl = appUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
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
      success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/pricing`,
      metadata: { ref },
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("Checkout error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";

    if (err instanceof Stripe.errors.StripeError) {
      return Response.json({ error: err.message }, { status: 502 });
    }
    if (message.includes("STRIPE_SECRET_KEY") || message.includes("publishable key")) {
      return Response.json({ error: message }, { status: 503 });
    }
    if (message.includes("DATABASE_URL")) {
      return Response.json(
        { error: "Database is not configured. Check DATABASE_URL in Vercel." },
        { status: 503 }
      );
    }
    if (
      message.includes("does not exist") ||
      message.includes("parserOpenTable")
    ) {
      return Response.json(
        {
          error:
            "Database tables are missing. Run web/db/schema.sql in the Neon SQL editor, then try again.",
        },
        { status: 503 }
      );
    }
    return Response.json({ error: message }, { status: 500 });
  }
}
