import styles from "./Spinner.module.css";

type SpinnerProps = {
  size?: number;
  className?: string;
};

export function Spinner({
  size = 24,
  className,
}: SpinnerProps): React.ReactElement {
  return (
    <div
      className={`${styles.spinner} ${className ?? ""}`}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    >
      <span className="srOnly">Loading…</span>
    </div>
  );
}
