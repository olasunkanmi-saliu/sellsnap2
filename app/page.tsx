import { SignupCta } from "./SignupCta";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SellSnap — Sell anything in seconds using just a link",
  description:
    "Upload a product, generate a payment link, share it on WhatsApp. Your customers pay instantly. No store needed.",
};

export default function LandingPage() {
  return (
    <div className={styles.landing}>
      <div className={styles.content}>
        <div className={styles.logo}>SellSnap</div>
        <h1 className={styles.headline}>
          Sell anything in seconds<br />using just a link.
        </h1>
        <p className={styles.subtitle}>
          Sell instantly. Share anywhere
        </p>
        <div className={styles.actions}>
          <SignupCta className={styles.cta}>
            Get started — it&apos;s free
          </SignupCta>
        </div>
      </div>
      <div className={styles.steps}>
        <div className={styles.step}>
          <span className={styles.stepIcon}>📸</span>
          <span className={styles.stepText}>Upload</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.step}>
          <span className={styles.stepIcon}>🔗</span>
          <span className={styles.stepText}>Share</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.step}>
          <span className={styles.stepIcon}>💰</span>
          <span className={styles.stepText}>Get paid</span>
        </div>
      </div>
    </div>
  );
}
