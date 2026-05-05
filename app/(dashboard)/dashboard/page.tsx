import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDashboardStats } from "@/lib/orders";
import { StatsPanel } from "@/components/dashboard/StatsPanel";
import { OrderRow } from "@/components/dashboard/OrderRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard — SellSnap",
};

const VALID_STATUSES = ["pending", "paid", "failed"] as const;
function toStatus(value: string): "pending" | "paid" | "failed" {
  if (VALID_STATUSES.includes(value as "pending" | "paid" | "failed")) {
    return value as "pending" | "paid" | "failed";
  }
  return "pending";
}

export default async function DashboardPage() {
  const session = await requireSession();
  if (!session?.user?.id) return null;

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
        <Link href="/dashboard/products/new">
          <Button variant="primary" size="md">
            Create product
          </Button>
        </Link>
      </div>

      <StatsPanel
        totalRevenue={stats.totalRevenue}
        totalOrders={stats.totalOrders}
        activeProducts={stats.activeProducts}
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
          <div className={styles.list}>
            {recentOrders.map((order) => (
              <OrderRow
                key={order.id}
                productName={order.product.name}
                amount={order.amount}
                status={toStatus(order.status)}
                buyerEmail={order.buyerEmail}
                createdAt={order.createdAt}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
