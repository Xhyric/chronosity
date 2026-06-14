import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***@***";
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export async function GET(req: Request) {
  const sessionId = new URL(req.url).searchParams.get("session_id");
  if (!sessionId) {
    return Response.json({ error: "session_id required" }, { status: 400 });
  }

  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return Response.json({ error: "Payment not completed" }, { status: 402 });
    }

    const email = session.customer_details?.email ?? "";
    return Response.json({
      paid: true,
      amountCents: session.amount_total ?? 0,
      emailMasked: email ? maskEmail(email) : null,
    });
  } catch (err) {
    console.error("Session lookup error:", err);
    return Response.json({ error: "Session not found" }, { status: 404 });
  }
}
