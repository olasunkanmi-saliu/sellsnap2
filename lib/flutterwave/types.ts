export type InitiatePaymentInput = {
  txRef: string;
  amount: number; // major units of currency (naira, not kobo)
  currency: "NGN";
  redirectUrl: string;
  customer: {
    email: string;
    name?: string;
    phonenumber?: string;
  };
  customizations?: {
    title?: string;
    description?: string;
    logo?: string;
  };
  meta?: Record<string, unknown>;
  paymentOptions?: string; // comma-separated, e.g. "card,banktransfer,ussd"
};

export type InitiatePaymentResponse = {
  status: "success";
  message: string;
  data: {
    link: string; // the hosted checkout URL
  };
};

export type VerifyTransactionResponse = {
  status: "success";
  message: string;
  data: {
    id: number;
    tx_ref: string;
    flw_ref: string;
    amount: number; // major units
    currency: string;
    charged_amount: number;
    status: "successful" | "failed" | "pending";
    payment_type: string;
    created_at: string;
    customer: {
      id: number;
      email: string;
      name: string;
      phone_number: string | null;
    };
  };
};
