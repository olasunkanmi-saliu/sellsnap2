import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils/format-currency";

import styles from "./StatsPanel.module.css";

type StatsPanelProps = {
  totalRevenue: number;
  totalOrders: number;
  activeProducts: number;
};

export function StatsPanel({
  totalRevenue,
  totalOrders,
  activeProducts,
}: StatsPanelProps): React.ReactElement {
  return (
    <div className={styles.grid}>
      <Card className={styles.tile}>
        <p className={styles.label}>Total revenue</p>
        <p className={styles.value}>{formatCurrency(totalRevenue)}</p>
      </Card>
      <Card className={styles.tile}>
        <p className={styles.label}>Total orders</p>
        <p className={styles.value}>{totalOrders}</p>
      </Card>
      <Card className={styles.tile}>
        <p className={styles.label}>Active products</p>
        <p className={styles.value}>{activeProducts}</p>
      </Card>
    </div>
  );
}
