import styles from "./loading.module.css";

export default function DashboardLoading() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <div className={styles.skeletonTitle} />
          <div className={styles.skeletonSubtitle} />
        </div>
        <div className={styles.skeletonButton} />
      </div>
      <div className={styles.grid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={styles.skeletonCard}>
            <div className={styles.skeletonCardIcon} />
            <div className={styles.skeletonCardLine} />
            <div className={styles.skeletonCardLineShort} />
          </div>
        ))}
      </div>
    </div>
  );
}
