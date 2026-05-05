/**
 * Convert kobo (integer) to a formatted NGN display string.
 * Used in ProductShowcase, OrderRow, StatsPanel.
 *
 * @example formatCurrency(125000) → "₦1,250"
 * @example formatCurrency(10000) → "₦100"
 */
export function formatCurrency(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(naira);
}

/**
 * Convert kobo to major units (naira) for Flutterwave API.
 * Flutterwave expects amounts in major units.
 */
export function koboToMajor(kobo: number): number {
  return Math.round(kobo) / 100;
}
