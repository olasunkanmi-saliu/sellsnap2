export const VALID_ORDER_STATUSES = ["pending", "paid", "failed"] as const;

export type OrderStatus = (typeof VALID_ORDER_STATUSES)[number];

export function toOrderStatus(value: string): OrderStatus {
  if (VALID_ORDER_STATUSES.includes(value as OrderStatus)) {
    return value as OrderStatus;
  }
  return "pending";
}
