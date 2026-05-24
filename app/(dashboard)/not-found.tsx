import Link from "next/link";

import { Button } from "@/components/ui/Button";

import styles from "./not-found.module.css";

export default function DashboardNotFound() {
  return (
    <div className={styles.page}>
      <h1 className={styles.code}>404</h1>
      <p className={styles.title}>Page not found</p>
      <p className={styles.description}>
        The page you&apos;re looking for doesn&apos;t exist or has been removed.
      </p>
      <Link href="/dashboard">
        <Button variant="primary">Back to dashboard</Button>
      </Link>
    </div>
  );
}
