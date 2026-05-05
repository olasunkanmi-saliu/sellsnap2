import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/utils/logger";

export async function POST(): Promise<NextResponse> {
  const session = await requireSession();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { hasCompletedOnboarding: true },
    });

    logger.info("onboarding.completed", { userId: session.user.id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    logger.error("onboarding.complete_failed", { userId: session.user.id, error: String(err) });
    return NextResponse.json({ ok: false, error: "internal error" }, { status: 500 });
  }
}
