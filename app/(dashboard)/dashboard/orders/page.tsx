import { ShoppingBag } from "lucide-react";

import { requireSession } from "@/lib/auth";
import { getOrdersByUser } from "@/lib/orders";
import { OrderRow } from "@/components/dashboard/OrderRow";
import { EmptyState } from "@/components/ui/EmptyState";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Orders — SellSnap",
};

const VALID_STATUSES = ["pending", "paid", "failed"] as const;

function toStatus(value: string): "pending" | "paid" | "failed" {
  if (VALID_STATUSES.includes(value as "pending" | "paid" | "failed")) {
    return value as "pending" | "paid" | "failed";
  }
  return "pending";
}

export default async function OrdersPage() {
  const session = await requireSession();
  if (!session?.user?.id) return null;

  const orders = await getOrdersByUser(session.user.id);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Orders</h1>
        <p className={styles.subtitle}>View and manage your customer orders.</p>
      </div>
      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={24} aria-hidden="true" />}
          title="No orders yet"
          description="When customers buy your products, their orders will appear here."
        />
      ) : (
        <div className={styles.list}>
          {orders.map((order) => (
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
    </div>
  );
}
