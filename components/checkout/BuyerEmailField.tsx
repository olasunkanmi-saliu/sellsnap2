import { Input } from "@/components/ui/Input";

import type { InputHTMLAttributes } from "react";

type BuyerEmailFieldProps = {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "id" | "name">;

export function BuyerEmailField({
  value,
  onChange,
  error,
  ...rest
}: BuyerEmailFieldProps): React.ReactElement {
  return (
    <Input
      id="buyer-email"
      name="buyerEmail"
      type="email"
      label="Your Email"
      value={value}
      onChange={onChange}
      error={error}
      placeholder="Where should we send your receipt?"
      inputMode="email"
      autoComplete="email"
      {...rest}
    />
  );
}
