import styles from "./Input.module.css";

import type { InputHTMLAttributes } from "react";

type InputProps = {
  label: string;
  error?: string;
  id: string;
  labelEnd?: React.ReactNode;
  endAdornment?: React.ReactNode;
} & InputHTMLAttributes<HTMLInputElement>;

export function Input({
  label,
  error,
  id,
  className,
  labelEnd,
  endAdornment,
  ...rest
}: InputProps): React.ReactElement {
  return (
    <div className={`${styles.field} ${className ?? ""}`}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {labelEnd}
      </div>
      <div className={`${styles.inputWrapper} ${error ? styles.inputWrapperError : ""} ${endAdornment ? styles.inputWrapperAdorned : ""}`}>
        <input
          id={id}
          className={`${styles.input} ${endAdornment ? styles.inputWithAdornment : ""}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...rest}
        />
        {endAdornment}
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
