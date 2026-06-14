import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env.STRIPE_SECRET_KEY?.trim();
    if (!key) throw new Error("STRIPE_SECRET_KEY environment variable is required");
    if (key.startsWith("pk_")) {
      throw new Error(
        "STRIPE_SECRET_KEY is a publishable key (pk_). Use the secret key (sk_test_ or sk_live_) instead."
      );
    }
    _stripe = new Stripe(key, { apiVersion: "2025-02-24.acacia" });
  }
  return _stripe;
}
