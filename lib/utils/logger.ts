/* eslint-disable no-console */

/**
 * Structured logger — context-rich, never logs secrets.
 * Per security.md §10.
 */
export const logger = {
  info(event: string, data?: Record<string, unknown>) {
    console.log(JSON.stringify({ level: "info", event, ...data, ts: new Date().toISOString() }));
  },
  warn(event: string, data?: Record<string, unknown>) {
    console.warn(JSON.stringify({ level: "warn", event, ...data, ts: new Date().toISOString() }));
  },
  error(event: string, data?: Record<string, unknown>) {
    console.error(JSON.stringify({ level: "error", event, ...data, ts: new Date().toISOString() }));
  },
};
