import { OrderStatusBadge } from "@/components/dashboard/OrderStatusBadge";
import { formatCurrency } from "@/lib/utils/format-currency";
import { relativeTime } from "@/lib/utils/relative-time";

import styles from "./OrderRow.module.css";

type OrderRowProps = {
  productName: string;
  amount: number;
  status: "pending" | "paid" | "failed";
  buyerEmail: string | null;
  createdAt: Date | string;
};

export function OrderRow({
  productName,
  amount,
  status,
  buyerEmail,
  createdAt,
}: OrderRowProps): React.ReactElement {
  return (
    <div className={styles.row}>
      <div className={styles.product}>
        <p className={styles.productName}>{productName}</p>
        <p className={styles.amount}>{formatCurrency(amount)}</p>
      </div>
      <div className={styles.meta}>
        <OrderStatusBadge status={status} />
        {buyerEmail && (
          <p className={styles.email}>{buyerEmail}</p>
        )}
        <time
          dateTime={new Date(createdAt).toISOString()}
          className={styles.time}
          suppressHydrationWarning
        >
          {relativeTime(createdAt)}
        </time>
      </div>
    </div>
  );
}
