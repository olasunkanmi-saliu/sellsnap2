/**
 * Convert kobo (integer) to a formatted NGN display string.
 * Used in ProductShowcase, OrderRow, StatsPanel.
 *
 * Always shows 2 decimal places so kobo is visible to the seller.
 *
 * @example formatCurrency(125050) → "₦1,250.50"
 * @example formatCurrency(10000)  → "₦100.00"
 */
export function formatCurrency(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(naira);
}

/**
 * Convert kobo to major units (naira) for Flutterwave API.
 * Flutterwave expects amounts in major units.
 */
export function koboToMajor(kobo: number): number {
  return Math.round(kobo) / 100;
}
