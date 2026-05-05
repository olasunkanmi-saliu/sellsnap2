import Link from "next/link";
import { Button } from "@/components/ui/Button";
import styles from "./Hero.module.css";

export function Hero(): React.ReactElement {
  return (
    <section className={styles.hero}>
      <div className={styles.content}>
        <div className={styles.badge}>Link-based commerce for Nigeria</div>
        <h1 className={styles.headline}>
          <span className={styles.nowrap}>Sell anything in seconds</span>
          <br />
          <span className={styles.accent}>using just a link.</span>
        </h1>
        <p className={styles.subtitle}>
          Upload a product. Get a payment link. Share on WhatsApp.
          <br />
          Your customers pay instantly. No store needed.
        </p>
        <div className={styles.actions}>
          <Link href="/auth?mode=signup" style={{ width: "100%", maxWidth: "300px" }}>
            <Button size="lg" fullWidth>
              Get started — it&apos;s free
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
