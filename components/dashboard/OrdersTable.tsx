import { OrderStatusBadge } from "@/components/dashboard/OrderStatusBadge";
import { formatCurrency } from "@/lib/utils/format-currency";

import styles from "./OrdersTable.module.css";

type OrderRowData = {
  id: string;
  productName: string;
  amount: number;
  status: "pending" | "paid" | "failed";
  createdAt: Date | string;
};

type OrdersTableProps = {
  orders: OrderRowData[];
};

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatOrderDate(date: Date | string): string {
  return dateFormatter.format(new Date(date));
}

export function OrdersTable({ orders }: OrdersTableProps): React.ReactElement {
  return (
    <div className={styles.card}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Order ID</th>
              <th scope="col">Product</th>
              <th scope="col">Amount</th>
              <th scope="col">Status</th>
              <th scope="col">Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className={styles.orderId} title={order.id}>
                  {order.id.slice(0, 8)}
                </td>
                <td>{order.productName}</td>
                <td>{formatCurrency(order.amount)}</td>
                <td>
                  <OrderStatusBadge status={order.status} />
                </td>
                <td
                  className={styles.dateCell}
                  suppressHydrationWarning
                >
                  {formatOrderDate(order.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
