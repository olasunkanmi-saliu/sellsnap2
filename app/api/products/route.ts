import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth";
import { createProduct, getProductsByUser } from "@/lib/products";
import { createProductSchema } from "@/lib/validation/product";
import { logger } from "@/lib/utils/logger";

export async function GET(): Promise<NextResponse> {
  const session = await requireSession();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const products = await getProductsByUser(session.user.id);
  return NextResponse.json({ ok: true, data: products });
}

export async function POST(request: Request): Promise<NextResponse> {
  const session = await requireSession();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const parsed = createProductSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const product = await createProduct(session.user.id, parsed.data);
    return NextResponse.json({ ok: true, data: product }, { status: 201 });
  } catch (err) {
    logger.error("products.create_failed", { userId: session.user.id, error: String(err) });
    return NextResponse.json({ ok: false, error: "internal error" }, { status: 500 });
  }
}
