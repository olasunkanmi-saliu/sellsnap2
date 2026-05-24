"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

import styles from "./SignupForm.module.css";

const passwordRules: { id: string; label: string; test: (v: string) => boolean }[] = [
  { id: "uppercase", label: "Password must contain an uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { id: "lowercase", label: "Password must contain a lowercase letter", test: (v) => /[a-z]/.test(v) },
  { id: "number", label: "Password must contain a number", test: (v) => /[0-9]/.test(v) },
  { id: "special", label: "Password must contain a special character", test: (v) => /[^A-Za-z0-9]/.test(v) },
  { id: "length", label: "Password must be at least 8 characters", test: (v) => v.length >= 8 },
];

export function SignupForm(): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const step = searchParams.get("step") === "2" ? 2 : 1;

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const nextUnmetRule = passwordRules.find(r => !r.test(password));
  const allPasswordRulesMet = !nextUnmetRule;
  const submitFailureMessage = submitAttempted
    ? (!password ? "Password is required" : nextUnmetRule?.label)
    : undefined;
  const passwordError = submitFailureMessage ?? fieldErrors.password;

  useEffect(() => {
    if (step !== 1) return;
    if (sessionStorage.getItem("signup-autofocus-name") !== "1") return;
    sessionStorage.removeItem("signup-autofocus-name");
    document.getElementById("signup-name")?.focus();
  }, [step]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!businessName.trim()) {
      errors.businessName = "Business name field cannot be empty";
    }
    if (!allPasswordRulesMet) {
      setPasswordTouched(true);
    }
    if (Object.keys(errors).length > 0 || !allPasswordRulesMet) {
      setSubmitAttempted(true);
      setFieldErrors(errors);
      const firstInvalidId = errors.businessName ? "signup-business" : "signup-password";
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});

    const data = { name, email, businessName, password };

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json();

      if (!res.ok || !body.ok) {
        if (body.details?.fieldErrors) {
          const errors: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(body.details.fieldErrors)) {
            errors[key] = (msgs as string[])[0] ?? "";
          }
          setFieldErrors(errors);
        } else {
          setError(body.error ?? "Something went wrong. Please try again.");
        }
        setIsLoading(false);
        return;
      }

      const signInResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      // On success paths we deliberately do NOT reset isLoading — router.push
      // is non-blocking, so flipping the button back to "Create account"
      // before the next page mounts causes a visible label flash.
      if (signInResult?.error) {
        router.push("/auth");
        return;
      }

      router.push("/onboarding");
    } catch {
      setError("Network error. Please try again.");
      setIsLoading(false);
    }
  }

  const clearFieldError = (field: string) => {
    setFieldErrors(prev => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setError(null);
  };

  if (step === 1) {
    return (
      <div className={styles.form}>
        <Input
          id="signup-name"
          label="Enter Full Name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (e.target.value.length > 0 && e.target.value.length < 2) {
              setFieldErrors(prev => ({ ...prev, name: "Name must be at least 2 characters" }));
            } else {
              clearFieldError("name");
            }
          }}
          onBlur={() => {
            const trimmed = name.trim();
            if (!trimmed) {
              setFieldErrors(prev => ({ ...prev, name: "This field cannot be empty" }));
            }
          }}
          error={fieldErrors.name}
        />
        <Input
          id="signup-email"
          label="Enter Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            const emailVal = e.target.value;
            if (emailVal.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
              setFieldErrors(prev => ({ ...prev, email: "Enter a valid email address" }));
            } else {
              clearFieldError("email");
            }
          }}
          error={fieldErrors.email}
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className={styles.continueBtn}
          onClick={() => {
            const errors: Record<string, string> = {};
            const trimmedName = name.trim();
            if (!trimmedName) {
              errors.name = "Name field cannot be empty";
            } else if (trimmedName.length < 2) {
              errors.name = "Name must be at least 2 characters";
            }
            if (!email.trim()) errors.email = "Email field cannot be empty";
            if (Object.keys(errors).length > 0) {
              setFieldErrors(errors);
              const firstInvalidId = errors.name ? "signup-name" : "signup-email";
              document.getElementById(firstInvalidId)?.focus();
              return;
            }
            setFieldErrors({});
            router.push("/auth?mode=signup&step=2");
          }}
        >
          Continue
          <span className={styles.continueBtnIcon}>
            <ArrowRight size={20} aria-hidden="true" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form} noValidate>
      <Input
        id="signup-business"
        label="Business name"
        type="text"
        autoComplete="organization"
        required
        value={businessName}
        onChange={(e) => {
          setBusinessName(e.target.value);
          clearFieldError("businessName");
        }}
        onBlur={() => {
          const trimmed = businessName.trim();
          if (!trimmed) {
            setFieldErrors(prev => ({ ...prev, businessName: "This field cannot be empty" }));
          }
        }}
        error={fieldErrors.businessName}
      />
      <Input
        id="signup-password"
        label="Choose your password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        required
        value={password}
        onFocus={() => setPasswordTouched(true)}
        onChange={(e) => {
          setPassword(e.target.value);
          setSubmitAttempted(false);
          clearFieldError("password");
        }}
        error={passwordError}
        endAdornment={
          password.length > 0 ? (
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
      {passwordTouched && nextUnmetRule && !passwordError && (
        <div className={styles.passwordRule} aria-live="polite" key={nextUnmetRule.id}>
          {nextUnmetRule.label}
        </div>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        fullWidth
        disabled={isLoading}
        aria-busy={isLoading}
      >
        <span aria-live="polite">
          {isLoading ? "Creating account…" : "Create account"}
        </span>
      </Button>
      <button
        type="button"
        className={styles.back}
        onClick={() => router.push("/auth?mode=signup")}
      >
        Back
      </button>
    </form>
  );
}
