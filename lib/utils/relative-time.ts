/**
 * Convert a Date or ISO string to a human-readable relative string.
 *
 * @example relativeTime(new Date(Date.now() - 120_000)) → "2m ago"
 * @example relativeTime(new Date(Date.now() - 7_200_000)) → "2h ago"
 */
export function relativeTime(date: Date | string): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60_000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(
    new Date(date),
  );
}
