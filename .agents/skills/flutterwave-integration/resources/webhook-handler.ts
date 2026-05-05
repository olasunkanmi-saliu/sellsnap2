/**
 * Reference implementation for the Flutterwave v3 webhook endpoint.
 *
 * Copy this into `app/api/webhooks/flutterwave/route.ts` and adapt imports
 * to your project. Read `skills/flutterwave-integration/SKILL.md` first.
 *
 * Key invariants this file enforces:
 *   1. Signature verification via constant-time string compare of `verif-hash`
 *      against FLW_SECRET_HASH (v3 scheme — not HMAC; that's v4).
 *   2. Server-to-server verification via GET /v3/transactions/:id/verify.
 *   3. Amount + currency match against the Order row, with kobo<->major
 *      conversion handled correctly.
 *   4. Idempotent `pending -> paid` transition.
 *   5. Email is sent AFTER the DB transaction commits.
 *   6. Always 200 on accepted, ignored, or replayed events to stop retries.
 *      (Flutterwave retries non-200 responses 3 times at 30-min intervals
 *       when retries are enabled in the dashboard.)
 */

import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { verifyTransaction } from "@/lib/flutterwave/client";
import { sendOrderPaidEmail } from "@/lib/email/send-order-paid";
import { env } from "@/lib/env";
import { koboToMajor } from "@/lib/utils/format-currency";
import { logger } from "@/lib/utils/logger";

// We only validate the fields we use; extra fields are allowed.
const webhookPayloadSchema = z.object({
  event: z.string(),
  data: z.object({
    id: z.number(),
    tx_ref: z.string(),
    status: z.string(),
    amount: z.number(),
    currency: z.string(),
  }),
});

/**
 * Constant-time string comparison to avoid timing side channels.
 * `timingSafeEqual` requires equal-length buffers, so we bail early
 * on length mismatch with a dummy compare to keep timing consistent.
 */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) {
    timingSafeEqual(ab, Buffer.alloc(ab.length));
    return false;
  }
  return timingSafeEqual(ab, bb);
}

export async function POST(request: Request): Promise<NextResponse> {
  // 1. Signature verification (v3: static string compare on `verif-hash`).
  const providedHash = request.headers.get("verif-hash") ?? "";
  if (!env.FLW_SECRET_HASH || !safeEqual(providedHash, env.FLW_SECRET_HASH)) {
    logger.warn("flutterwave.webhook.signature_mismatch");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // 2. Parse + validate body.
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    // Past signature, so this is malformed but signed — log and ack.
    logger.warn("flutterwave.webhook.invalid_json");
    return NextResponse.json({ ok: true });
  }

  const parsed = webhookPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    logger.warn("flutterwave.webhook.invalid_shape", {
      issues: parsed.error.flatten(),
    });
    return NextResponse.json({ ok: true });
  }
  const { event, data } = parsed.data;

  // 3. We only act on charge.completed. Acknowledge other events.
  if (event !== "charge.completed") {
    logger.info("flutterwave.webhook.ignored_event", { event });
    return NextResponse.json({ ok: true });
  }

  // 4. Look up the Order by tx_ref.
  const order = await prisma.order.findUnique({
    where: { transactionReference: data.tx_ref },
  });
  if (!order) {
    logger.warn("flutterwave.webhook.unknown_tx_ref", { txRef: data.tx_ref });
    return NextResponse.json({ ok: true });
  }

  // 5. Handle non-success statuses without server-to-server verification.
  //    Flutterwave's "failed" status is informational; don't bother re-verifying.
  if (data.status !== "successful") {
    await prisma.order.updateMany({
      where: { transactionReference: data.tx_ref, status: "pending" },
      data: { status: "failed" },
    });
    logger.info("flutterwave.webhook.not_successful", {
      txRef: data.tx_ref,
      status: data.status,
    });
    return NextResponse.json({ ok: true });
  }

  // 6. data.status === "successful" — but DO NOT trust the webhook body alone.
  //    Server-to-server verify with Flutterwave.
  let verified: Awaited<ReturnType<typeof verifyTransaction>>;
  try {
    verified = await verifyTransaction(data.id);
  } catch (err) {
    logger.error("flutterwave.webhook.verify_failed", {
      txRef: data.tx_ref,
      transactionId: data.id,
      error: String(err),
    });
    // 500 so Flutterwave retries — this is a transient failure on our side.
    return NextResponse.json({ error: "verify failed" }, { status: 500 });
  }

  const v = verified.data;

  // 7. Verified status must actually be successful.
  if (v.status !== "successful") {
    await prisma.order.updateMany({
      where: { transactionReference: data.tx_ref, status: "pending" },
      data: { status: "failed" },
    });
    logger.info("flutterwave.webhook.not_successful_on_verify", {
      txRef: data.tx_ref,
      verifiedStatus: v.status,
    });
    return NextResponse.json({ ok: true });
  }

  // 8. Already paid? Idempotent replay — no-op.
  if (order.status === "paid") {
    logger.info("flutterwave.webhook.replay", { txRef: data.tx_ref });
    return NextResponse.json({ ok: true });
  }

  // 9. Amount + currency must match what we recorded.
  //    DB stores kobo; Flutterwave returns major units. Convert before comparing.
  const expectedMajor = koboToMajor(order.amount);
  const amountMatches = Number(v.amount) === expectedMajor;
  const currencyMatches = v.currency === order.currency;

  if (!amountMatches || !currencyMatches) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "failed" },
    });
    logger.error("flutterwave.webhook.amount_mismatch", {
      txRef: data.tx_ref,
      expected: { amount: expectedMajor, currency: order.currency },
      actual: { amount: v.amount, currency: v.currency },
    });
    // 200 so Flutterwave stops retrying — we resolved on our side.
    return NextResponse.json({ ok: true });
  }

  // 10. Idempotent transition: pending -> paid, and write Payment row.
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.order.updateMany({
      where: { transactionReference: data.tx_ref, status: "pending" },
      data: { status: "paid" },
    });
    if (result.count === 0) {
      // Concurrent webhook beat us. No-op.
      return null;
    }
    await tx.payment.create({
      data: {
        orderId: order.id,
        gatewayReference: String(v.id),
        status: "successful",
        paidAt: v.created_at ? new Date(v.created_at) : new Date(),
      },
    });
    return await tx.order.findUnique({ where: { id: order.id } });
  });

  // 11. Notifications outside the transaction.
  if (updated) {
    try {
      await sendOrderPaidEmail(updated.id);
    } catch (err) {
      // Don't fail the webhook over email — Order is already paid.
      logger.error("flutterwave.webhook.email_failed", {
        orderId: updated.id,
        error: String(err),
      });
    }
  }

  return NextResponse.json({ ok: true });
}
