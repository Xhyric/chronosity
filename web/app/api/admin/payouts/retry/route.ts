import { isAdminAuthenticated, adminUnauthorized } from "@/lib/admin-auth";
import { backfillAllPendingPayouts } from "@/lib/affiliate-payout";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAdminAuthenticated(req)) return adminUnauthorized();

  try {
    const result = await backfillAllPendingPayouts();
    return Response.json(result);
  } catch (err) {
    console.error("Payout retry error:", err);
    return Response.json({ error: "Payout retry failed" }, { status: 500 });
  }
}
