import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const BATCH_SIZE = 500;
const STALE_AFTER_HOURS = 24;

async function main() {
  const cutoff = new Date(Date.now() - STALE_AFTER_HOURS * 60 * 60 * 1000);
  let total = 0;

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

    try {
      await prisma.$transaction(
        rows.map((r) =>
          prisma.order.update({
            where: { id: r.id },
            data: { status: "expired" },
          }),
        ),
      );
      total += rows.length;
      console.log(`Expired ${total} stale orders so far…`);
    } catch (err) {
      console.error(`Batch failed at total=${total}:`, err);
      process.exit(1);
    }
  }

  console.log(`Cleanup complete. Total: ${total} orders expired.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
