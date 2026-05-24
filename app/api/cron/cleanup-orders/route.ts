import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/utils/logger";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH_SIZE = 500;
const STALE_AFTER_HOURS = 24;

export async function POST(request: Request): Promise<NextResponse> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    logger.warn("cron.unauthorized");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - STALE_AFTER_HOURS * 60 * 60 * 1000);
  let total = 0;

  try {
    while (true) {
      const rows = await prisma.order.findMany({
        where: {
          status: "pending",
          OR: [
            { expiresAt: { not: null, lte: new Date() } },
            { expiresAt: null, createdAt: { lt: cutoff } },
          ],
        },
        take: BATCH_SIZE,
        orderBy: { id: "asc" },
        select: { id: true },
      });

      if (rows.length === 0) break;

      await prisma.$transaction(
        rows.map((r) =>
          prisma.order.update({
            where: { id: r.id },
            data: { status: "expired" },
          }),
        ),
      );
      total += rows.length;
    }

    logger.info("cron.cleanup_complete", { expiredCount: total });
    return NextResponse.json({ ok: true, expired: total });
  } catch (err) {
    logger.error("cron.cleanup_failed", { error: String(err) });
    return NextResponse.json({ ok: false, error: "Cleanup failed" }, { status: 500 });
  }
}