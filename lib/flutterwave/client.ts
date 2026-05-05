import { env } from "@/lib/env";

import type {
  InitiatePaymentInput,
  InitiatePaymentResponse,
  VerifyTransactionResponse,
} from "./types";

const BASE = env.FLW_BASE_URL;

async function flwFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.FLW_SECRET_KEY}`,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000), // 10s timeout — protects 60s webhook budget
  });

  const body = (await res.json()) as {
    status: "success" | "error";
    message: string;
    data: unknown;
  };

  if (!res.ok || body.status !== "success") {
    throw new Error(
      `Flutterwave ${path} failed: ${res.status} ${body.message ?? ""}`,
    );
  }

  return body as T;
}

export async function initiatePayment(
  input: InitiatePaymentInput,
): Promise<InitiatePaymentResponse> {
  return flwFetch<InitiatePaymentResponse>("/v3/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: input.txRef,
      amount: input.amount, // major units (e.g. 7500 for ₦7,500)
      currency: input.currency, // "NGN"
      redirect_url: input.redirectUrl,
      customer: input.customer,
      customizations: input.customizations,
      meta: input.meta,
      payment_options: input.paymentOptions ?? "card,banktransfer,ussd",
    }),
  });
}

export async function verifyTransaction(
  transactionId: number,
): Promise<VerifyTransactionResponse> {
  return flwFetch<VerifyTransactionResponse>(
    `/v3/transactions/${transactionId}/verify`,
  );
}
