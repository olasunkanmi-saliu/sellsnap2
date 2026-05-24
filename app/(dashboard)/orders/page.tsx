import { ShoppingBag } from "lucide-react";

import { requirePageSession } from "@/lib/auth";
import { getOrdersByUser } from "@/lib/orders";
import { toOrderStatus } from "@/lib/utils/order-status";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { EmptyState } from "@/components/ui/EmptyState";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Orders — SellSnap",
};

export default async function OrdersPage() {
  const session = await requirePageSession();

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
        <OrdersTable
          orders={orders.map((order) => ({
            id: order.id,
            productName: order.product.name,
            amount: order.amount,
            status: toOrderStatus(order.status),
            createdAt: order.createdAt,
          }))}
        />
      )}
    </div>
  );
}
