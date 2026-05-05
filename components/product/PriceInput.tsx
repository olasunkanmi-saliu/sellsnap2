"use client";

import { useState } from "react";

import styles from "./PriceInput.module.css";

type PriceInputProps = {
  value: number; // kobo
  onChange: (kobo: number) => void;
  error?: string;
};

export function PriceInput({
  value,
  onChange,
  error,
}: PriceInputProps): React.ReactElement {
  const [displayValue, setDisplayValue] = useState(
    value > 0 ? (value / 100).toString() : "",
  );

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    setDisplayValue(raw);
    const naira = Number(raw);
    onChange(naira * 100); // convert to kobo
  }

  return (
    <div className={styles.field}>
      <label htmlFor="product-price" className={styles.label}>
        Price
      </label>
      <div className={`${styles.inputWrap} ${error ? styles.inputError : ""}`}>
        <span className={styles.prefix}>₦</span>
        <input
          id="product-price"
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          placeholder="0"
          className={styles.input}
          aria-invalid={!!error}
          aria-describedby={error ? "price-error" : "price-hint"}
        />
      </div>
      <p id="price-hint" className={styles.hint}>
        Minimum ₦100
      </p>
      {error && (
        <p id="price-error" className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
