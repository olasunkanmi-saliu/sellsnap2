import styles from "./Label.module.css";

import type { LabelHTMLAttributes } from "react";

type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ children, className, ...rest }: LabelProps): React.ReactElement {
  return (
    <label className={`${styles.label} ${className ?? ""}`} {...rest}>
      {children}
    </label>
  );
}
