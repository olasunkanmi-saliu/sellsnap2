import { NextResponse } from "next/server";

import { getOrderByReference } from "@/lib/orders";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ txRef: string }> },
): Promise<NextResponse> {
  const { txRef } = await params;
  const order = await getOrderByReference(txRef);

  if (!order) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    data: { id: order.id, status: order.status, amount: order.amount },
  });
}
