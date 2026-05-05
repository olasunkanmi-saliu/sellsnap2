import { Check, X, Clock } from "lucide-react";

import styles from "./PaymentResult.module.css";

type PaymentResultProps = {
  status: "paid" | "failed" | "pending";
  productName?: string;
};

export function PaymentResult({
  status,
  productName,
}: PaymentResultProps): React.ReactElement {
  if (status === "paid") {
    return (
      <div className={styles.container}>
        <div className={`${styles.iconWrap} ${styles.successIcon}`}>
          <Check size={48} aria-hidden="true" />
        </div>
        <h1 className={styles.title}>Payment successful!</h1>
        <p className={styles.message}>
          {productName
            ? `Your payment for "${productName}" has been confirmed.`
            : "Your payment has been confirmed."}
        </p>
        <p className={styles.sub}>The seller has been notified.</p>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className={styles.container}>
        <div className={`${styles.iconWrap} ${styles.failedIcon}`}>
          <X size={48} aria-hidden="true" />
        </div>
        <h1 className={styles.title}>Payment failed</h1>
        <p className={styles.message}>
          Something went wrong with your payment. Please try again.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={`${styles.iconWrap} ${styles.pendingIcon}`}>
        <Clock size={48} aria-hidden="true" />
      </div>
      <h1 className={styles.title}>Payment pending</h1>
      <p className={styles.message}>
        We&apos;re still confirming your payment. Check back shortly.
      </p>
    </div>
  );
}
