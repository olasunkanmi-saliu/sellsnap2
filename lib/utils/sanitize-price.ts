/**
 * Sanitize a price input string for display in a controlled text field.
 *
 * - Strips any non-digit, non-dot characters.
 * - Allows at most one decimal point.
 * - Limits the fractional part to 2 digits (kobo precision).
 *
 * @example sanitizePriceInput("₦20,000.50") → "20000.50"
 * @example sanitizePriceInput("12.345")     → "12.34"
 * @example sanitizePriceInput("1.2.3")      → "1.23"
 */
export function sanitizePriceInput(value: string): string {
  const stripped = value.replace(/[^\d.]/g, "");
  const firstDot = stripped.indexOf(".");
  if (firstDot === -1) return stripped;
  const whole = stripped.slice(0, firstDot);
  const dec = stripped
    .slice(firstDot + 1)
    .replace(/\./g, "")
    .slice(0, 2);
  return `${whole}.${dec}`;
}
