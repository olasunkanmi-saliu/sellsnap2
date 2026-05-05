import styles from "./Skeleton.module.css";

type SkeletonProps = {
  width?: string;
  height?: string;
  className?: string;
};

export function Skeleton({
  width,
  height,
  className,
}: SkeletonProps): React.ReactElement {
  return (
    <div
      className={`${styles.skeleton} ${className ?? ""}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
