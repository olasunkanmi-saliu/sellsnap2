import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { requirePageSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDashboardStats } from "@/lib/orders";
import { toOrderStatus } from "@/lib/utils/order-status";
import { StatsPanel } from "@/components/dashboard/StatsPanel";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard — SellSnap",
};

export default async function DashboardPage() {
  const session = await requirePageSession();

  const [stats, recentOrders] = await Promise.all([
    getDashboardStats(session.user.id),
    prisma.order.findMany({
      where: { product: { userId: session.user.id } },
      include: { product: { select: { name: true, imageUrl: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const userName = session.user.name ?? "";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Dashboard</h1>
          {userName && (
            <p className={styles.subtitle}>Welcome back, {userName}</p>
          )}
        </div>
        <Link href="/products/new">
          <Button variant="primary" size="md">
            Create product
          </Button>
        </Link>
      </div>

      <StatsPanel
        totalRevenue={stats.totalRevenue}
        totalOrders={stats.totalOrders}
        activeProducts={stats.activeProducts}
        thisMonthRevenue={stats.thisMonthRevenue}
        lastMonthRevenue={stats.lastMonthRevenue}
        thisMonthOrders={stats.thisMonthOrders}
        lastMonthOrders={stats.lastMonthOrders}
        thisMonthProductsAdded={stats.thisMonthProductsAdded}
        lastMonthProductsAdded={stats.lastMonthProductsAdded}
      />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Recent orders</h2>
        {recentOrders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={24} aria-hidden="true" />}
            title="No orders yet"
            description="Share your products to start receiving orders."
          />
        ) : (
          <OrdersTable
            orders={recentOrders.map((order) => ({
              id: order.id,
              productName: order.product.name,
              amount: order.amount,
              status: toOrderStatus(order.status),
              createdAt: order.createdAt,
            }))}
          />
        )}
      </section>
    </div>
  );
}
