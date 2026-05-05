import styles from "./OrderStatusBadge.module.css";

type OrderStatusBadgeProps = {
  status: "pending" | "paid" | "failed";
};

export function OrderStatusBadge({
  status,
}: OrderStatusBadgeProps): React.ReactElement {
  const labels = {
    paid: "Paid",
    pending: "Pending",
    failed: "Failed",
  };

  return (
    <span className={`${styles.badge} ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}
