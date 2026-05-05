import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth";
import { getOrdersByUser } from "@/lib/orders";

export async function GET(): Promise<NextResponse> {
  const session = await requireSession();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const orders = await getOrdersByUser(session.user.id);
  return NextResponse.json({ ok: true, data: orders });
}
