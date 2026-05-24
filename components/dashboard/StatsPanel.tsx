import { ArrowDown, ArrowUp } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils/format-currency";

import styles from "./StatsPanel.module.css";

type StatsPanelProps = {
  totalRevenue: number;
  totalOrders: number;
  activeProducts: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  thisMonthOrders: number;
  lastMonthOrders: number;
  thisMonthProductsAdded: number;
  lastMonthProductsAdded: number;
};

type Direction = "up" | "down" | "steady";

function percentChange(current: number, previous: number): { direction: Direction; percent: number } {
  if (previous === 0 && current === 0) return { direction: "up", percent: 0 };
  if (previous === 0) return { direction: "up", percent: 100 };
  const change = ((current - previous) / previous) * 100;
  if (change > 0) return { direction: "up", percent: change };
  if (change < 0) return { direction: "down", percent: Math.abs(change) };
  return { direction: "up", percent: 0 };
}

function PercentTrend({
  direction,
  percent,
}: {
  direction: Direction;
  percent: number;
}): React.ReactElement {
  if (direction === "steady") {
    return <p className={styles.trendNeutral}>Steady</p>;
  }
  const className = direction === "up" ? styles.trendUp : styles.trendDown;
  const Icon = direction === "up" ? ArrowUp : ArrowDown;
  return (
    <p className={className}>
      <Icon size={14} aria-hidden="true" />
      {percent.toFixed(0)}% vs last month
    </p>
  );
}

function CountTrend({
  thisMonth,
  lastMonth,
}: {
  thisMonth: number;
  lastMonth: number;
}): React.ReactElement {
  const delta = thisMonth - lastMonth;
  if (delta === 0) return <p className={styles.trendNeutral}>Steady</p>;
  const Icon = delta > 0 ? ArrowUp : ArrowDown;
  const className = delta > 0 ? styles.trendUp : styles.trendDown;
  const word = delta > 0 ? "new" : "removed";
  return (
    <p className={className}>
      <Icon size={14} aria-hidden="true" />
      {Math.abs(delta)} {word} vs last month
    </p>
  );
}

export function StatsPanel({
  totalRevenue,
  totalOrders,
  activeProducts,
  thisMonthRevenue,
  lastMonthRevenue,
  thisMonthOrders,
  lastMonthOrders,
  thisMonthProductsAdded,
  lastMonthProductsAdded,
}: StatsPanelProps): React.ReactElement {
  const revenueTrend = percentChange(thisMonthRevenue, lastMonthRevenue);
  const ordersTrend = percentChange(thisMonthOrders, lastMonthOrders);

  return (
    <div className={styles.grid}>
      <Card className={styles.tile}>
        <p className={styles.label}>Total revenue</p>
        <p className={styles.value}>{formatCurrency(totalRevenue)}</p>
        <PercentTrend direction={revenueTrend.direction} percent={revenueTrend.percent} />
      </Card>
      <Card className={styles.tile}>
        <p className={styles.label}>Total orders</p>
        <p className={styles.value}>{totalOrders}</p>
        <PercentTrend direction={ordersTrend.direction} percent={ordersTrend.percent} />
      </Card>
      <Card className={styles.tile}>
        <p className={styles.label}>Active products</p>
        <p className={styles.value}>{activeProducts}</p>
        <CountTrend thisMonth={thisMonthProductsAdded} lastMonth={lastMonthProductsAdded} />
      </Card>
    </div>
  );
}
