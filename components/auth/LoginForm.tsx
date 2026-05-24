"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

import styles from "./LoginForm.module.css";

export function LoginForm(): React.ReactElement {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [showPassword, setShowPassword] = useState(false);
  const [passwordHasContent, setPasswordHasContent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const email = (formData.get("email") as string)?.trim() ?? "";
    const password = (formData.get("password") as string) ?? "";

    const errors: { email?: string; password?: string } = {};
    if (!email) errors.email = "Field cannot be empty";
    if (!password) errors.password = "Field cannot be empty";

    if (errors.email || errors.password) {
      setFieldErrors(errors);
      setIsLoading(false);
      return;
    }

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password. Please try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form} noValidate onFocus={() => setError(null)}>
      <Input
        id="login-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        error={fieldErrors.email}
        onChange={() => setFieldErrors((prev) => ({ ...prev, email: undefined }))}
      />
      <Input
        id="login-password"
        name="password"
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        required
        error={fieldErrors.password}
        onChange={(e) => {
          setPasswordHasContent(e.target.value.length > 0);
          setFieldErrors((prev) => ({ ...prev, password: undefined }));
        }}
        labelEnd={<Link href="/auth/forgot-password" className={styles.forgotLink}>Forgot password?</Link>}
        endAdornment={
          passwordHasContent ? (
            <button
              type="button"
              className={styles.togglePassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          ) : undefined
        }
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
       <Button type="submit" size="lg" fullWidth isLoading={isLoading}>
         Log in
       </Button>
     </form>
   );
 }
