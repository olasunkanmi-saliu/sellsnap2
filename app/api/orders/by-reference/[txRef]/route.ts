import { NextResponse } from "next/server";

import { getOrderByReference } from "@/lib/orders";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ txRef: string }> },
): Promise<NextResponse> {
  const limited = rateLimit(request, RATE_LIMITS.orderStatus);
  if (limited) return limited;

  const { txRef } = await params;
  const order = await getOrderByReference(txRef);

  if (!order) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  // Only expose the minimum — status — never id, amount, or other fields
  return NextResponse.json(
    { ok: true, data: { status: order.status } },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    },
  );
}
