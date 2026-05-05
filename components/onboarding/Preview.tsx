import { Info } from "lucide-react";

import styles from "./Preview.module.css";

type PreviewRow = {
  label: string;
  value: string;
};

type OnboardingPreviewProps = {
  avatarInitial?: string;
  rows: PreviewRow[];
};

export function OnboardingPreview({
  avatarInitial,
  rows,
}: OnboardingPreviewProps): React.ReactElement {
  return (
    <div className={styles.preview}>
      {avatarInitial && (
        <div className={styles.avatar} aria-hidden="true">
          <span>{avatarInitial}</span>
        </div>
      )}
      <dl className={styles.rows}>
        {rows.map((row) => (
          <div key={row.label} className={styles.row}>
            <dt className={styles.label}>{row.label}</dt>
            <dd className={styles.value}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

type InfoBannerProps = {
  children: React.ReactNode;
};

export function InfoBanner({ children }: InfoBannerProps): React.ReactElement {
  return (
    <div className={styles.banner}>
      <Info size={16} aria-hidden="true" className={styles.bannerIcon} />
      <p className={styles.bannerText}>{children}</p>
    </div>
  );
}
