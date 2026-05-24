import Link from "next/link";
import { Check } from "lucide-react";

import styles from "./OnboardingStep.module.css";

type OnboardingStepProps = {
  step: 1 | 2 | 3;
  totalSteps?: number;
  title: string;
  titleIcon?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  primaryAction: React.ReactNode;
  backHref?: string;
  footer?: React.ReactNode;
};

export function OnboardingStep({
  step,
  totalSteps = 3,
  title,
  titleIcon,
  subtitle,
  children,
  primaryAction,
  backHref,
  footer,
}: OnboardingStepProps): React.ReactElement {
  return (
    <div className={styles.wrapper}>
      <Link href="/" className={styles.logo}>SellSnap</Link>
      <div className={styles.progress} aria-label={`Step ${step} of ${totalSteps}`}>
        {Array.from({ length: totalSteps }, (_, i) => {
          const stepNum = i + 1;
          const isComplete = stepNum < step;
          const isActive = stepNum === step;
          return (
            <div key={stepNum} className={styles.progressItem}>
              <div
                className={`${styles.progressCircle} ${
                  isComplete ? styles.progressComplete : ""
                } ${isActive ? styles.progressActive : ""}`}
                aria-hidden="true"
              >
                {isComplete ? <Check size={14} strokeWidth={3} /> : <span>{stepNum}</span>}
              </div>
              {stepNum < totalSteps && (
                <div
                  className={`${styles.progressLine} ${
                    isComplete ? styles.progressLineComplete : ""
                  }`}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
      <div className={styles.card}>
        <h1 className={styles.title}>
          <span>{title}</span>
          {titleIcon && <span className={styles.titleIcon} aria-hidden="true">{titleIcon}</span>}
        </h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        {children && <div className={styles.body}>{children}</div>}
        <div className={styles.actions}>{primaryAction}</div>
        {backHref && (
          <Link href={backHref} className={styles.back}>Back</Link>
        )}
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );
}
