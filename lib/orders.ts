import { prisma } from "@/lib/db";

import type { Order, Payment } from "@prisma/client";

export async function getOrdersByUser(
  userId: string,
): Promise<(Order & { product: { name: string; imageUrl: string } })[]> {
  return prisma.order.findMany({
    where: { product: { userId } },
    include: { product: { select: { name: true, imageUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderByReference(
  transactionReference: string,
): Promise<Order | null> {
  return prisma.order.findUnique({
    where: { transactionReference },
  });
}

export async function markOrderPaid(
  transactionReference: string,
  gatewayReference: string,
  paidAt: Date,
): Promise<{ order: Order; payment: Payment } | null> {
  return prisma.$transaction(async (tx) => {
    // Only update if still pending — idempotent per security §6.3
    const result = await tx.order.updateMany({
      where: { transactionReference, status: "pending" },
      data: { status: "paid" },
    });

    if (result.count === 0) return null; // already settled

    const order = await tx.order.findUnique({
      where: { transactionReference },
    });

    if (!order) return null;

    const payment = await tx.payment.create({
      data: {
        orderId: order.id,
        gatewayReference,
        status: "successful",
        paidAt,
      },
    });

    return { order, payment };
  });
}

export async function markOrderFailed(
  transactionReference: string,
): Promise<void> {
  await prisma.order.updateMany({
    where: { transactionReference, status: "pending" },
    data: { status: "failed" },
  });
}

export async function getDashboardStats(userId: string): Promise<{
  totalOrders: number;
  totalRevenue: number;
  paidOrders: number;
  activeProducts: number;
}> {
  const [totalOrders, paidOrders, revenue, activeProducts] = await Promise.all([
    prisma.order.count({ where: { product: { userId } } }),
    prisma.order.count({ where: { product: { userId }, status: "paid" } }),
    prisma.order.aggregate({
      where: { product: { userId }, status: "paid" },
      _sum: { amount: true },
    }),
    prisma.product.count({ where: { userId } }),
  ]);

  return {
    totalOrders,
    paidOrders,
    totalRevenue: revenue._sum.amount ?? 0,
    activeProducts,
  };
}
