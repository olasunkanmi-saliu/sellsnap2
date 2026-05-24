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
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  thisMonthOrders: number;
  lastMonthOrders: number;
  thisMonthProductsAdded: number;
  lastMonthProductsAdded: number;
}> {
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const notExpired = { product: { userId }, status: { not: "expired" as const } };

  const [
    totalOrders,
    paidOrders,
    revenue,
    activeProducts,
    thisMonthRevenue,
    lastMonthRevenue,
    thisMonthOrders,
    lastMonthOrders,
    thisMonthProductsAdded,
    lastMonthProductsAdded,
  ] = await Promise.all([
    prisma.order.count({ where: notExpired }),
    prisma.order.count({ where: { product: { userId }, status: "paid" } }),
    prisma.order.aggregate({
      where: { product: { userId }, status: "paid" },
      _sum: { amount: true },
    }),
    prisma.product.count({ where: { userId } }),
    prisma.order.aggregate({
      where: {
        product: { userId },
        status: "paid",
        createdAt: { gte: startOfThisMonth },
      },
      _sum: { amount: true },
    }),
    prisma.order.aggregate({
      where: {
        product: { userId },
        status: "paid",
        createdAt: { gte: startOfLastMonth, lt: startOfThisMonth },
      },
      _sum: { amount: true },
    }),
    prisma.order.count({
      where: { ...notExpired, createdAt: { gte: startOfThisMonth } },
    }),
    prisma.order.count({
      where: {
        ...notExpired,
        createdAt: { gte: startOfLastMonth, lt: startOfThisMonth },
      },
    }),
    prisma.product.count({
      where: { userId, createdAt: { gte: startOfThisMonth } },
    }),
    prisma.product.count({
      where: {
        userId,
        createdAt: { gte: startOfLastMonth, lt: startOfThisMonth },
      },
    }),
  ]);

  return {
    totalOrders,
    paidOrders,
    totalRevenue: revenue._sum.amount ?? 0,
    activeProducts,
    thisMonthRevenue: thisMonthRevenue._sum.amount ?? 0,
    lastMonthRevenue: lastMonthRevenue._sum.amount ?? 0,
    thisMonthOrders,
    lastMonthOrders,
    thisMonthProductsAdded,
    lastMonthProductsAdded,
  };
}
