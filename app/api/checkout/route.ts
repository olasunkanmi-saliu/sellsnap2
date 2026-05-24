import { NextResponse } from "next/server";

import { createCheckoutSession } from "@/lib/checkout";
import { checkoutSchema } from "@/lib/validation/checkout";
import { logger } from "@/lib/utils/logger";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  const limited = rateLimit(request, RATE_LIMITS.checkout);
  if (limited) return limited;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await createCheckoutSession(
      parsed.data.productId,
      parsed.data.buyerEmail,
    );

    return NextResponse.json({ ok: true, data: result });
  } catch (err) {
    logger.error("checkout.failed", { error: String(err) });

    if ((err as Error).name === "NotFoundError") {
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: false, error: "Checkout failed. Please try again." }, { status: 500 });
  }
}
