import styles from "./Card.module.css";

import type { HTMLAttributes } from "react";

type CardProps = {
  children: React.ReactNode;
  className?: string;
} & HTMLAttributes<HTMLDivElement>;

export function Card({ children, className, ...rest }: CardProps): React.ReactElement {
  return (
    <div className={`${styles.card} ${className ?? ""}`} {...rest}>
      {children}
    </div>
  );
}
