"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { ImageUploader } from "@/components/product/ImageUploader";
import { sanitizePriceInput } from "@/lib/utils/sanitize-price";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { useCompleteOnboarding } from "@/components/onboarding/useCompleteOnboarding";

import ctaStyles from "./OnboardingCTA.module.css";
import styles from "./ReadyStep.module.css";

type ReadyStepProps = {
  // Preserved for API stability with OnboardingClient; not displayed in the
  // form-based redesign of step 3.
  firstName?: string;
};

export function ReadyStep(_props: ReadyStepProps = {}): React.ReactElement {
  const router = useRouter();
  const { isCompleting, complete } = useCompleteOnboarding();
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [imageUrl, setImageUrl] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  function handlePriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPriceInput(sanitizePriceInput(e.target.value));
    if (fieldErrors.price) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.price;
        return next;
      });
    }
  }

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setName(e.target.value);
    if (fieldErrors.name) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.name;
        return next;
      });
    }
  }

  function handleDescriptionChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setDescription(e.target.value);
    if (fieldErrors.description) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.description;
        return next;
      });
    }
  }

  function handleImageUpload(url: string) {
    setImageUrl(url);
    if (fieldErrors.image) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.image;
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = "This field cannot be empty";
    }

    if (!priceInput) {
      errors.price = "This field cannot be empty";
    } else {
      const naira = Number(priceInput);
      const priceKobo = Math.round(naira * 100);
      if (!Number.isFinite(priceKobo) || priceKobo < 10000) {
        errors.price = "Minimum price is ₦100";
      }
    }

    if (!description.trim()) {
      errors.description = "This field cannot be empty";
    }

    if (!imageUrl) {
      errors.image = "This field cannot be empty";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    // Math.round guards against floating-point drift, e.g. 200.5 * 100 → 20049.999...
    const priceKobo = Math.round(Number(priceInput) * 100);

    const data = {
      name: name.trim(),
      description,
      price: priceKobo,
      imageUrl,
    };

    setIsLoading(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json();

      if (!res.ok || !body.ok) {
        setFieldErrors({ form: body.error ?? "Something went wrong. Please try again." });
        return;
      }

      // Mark onboarding complete; failures don't block the redirect.
      try {
        await fetch("/api/onboarding/complete", { method: "POST" });
      } catch {
        // ignore — redirect anyway
      }

      router.replace("/dashboard");
    } catch {
      setFieldErrors({ form: "Network error. Please try again." });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <OnboardingStep
        step={3}
        title="Create your first product"
        titleIcon={<span style={{ fontSize: 24 }}>🛍️</span>}
        primaryAction={
          <button
            type="submit"
            disabled={isLoading}
            aria-busy={isLoading}
            className={ctaStyles.cta}
          >
            <span aria-live="polite">
              {isLoading ? (
                "Creating…"
              ) : (
"Create Product & Go To Dashboard"
              )}
            </span>
          </button>
        }
        footer={
          <button
            type="button"
            onClick={complete}
            disabled={isCompleting}
            aria-busy={isCompleting}
            className={ctaStyles.skip}
          >
            <span aria-live="polite">
              {isCompleting ? "Skipping…" : "Skip for now, I'll do this later"}
            </span>
          </button>
        }
      >
        <p className={styles.subtitleDesktopOnly}>
          Add a product to generate a shareable payment link instantly.
        </p>
        <div className={styles.fields}>
          <Input
            id="onboarding-product-name"
            name="name"
            label="Product Name"
            type="text"
            required
            maxLength={100}
            placeholder="E.g. Handmade Earrings"
            value={name}
            onChange={handleNameChange}
            error={fieldErrors.name}
          />
          <Textarea
            id="onboarding-product-description"
            name="description"
            label="Description"
            maxLength={2000}
            placeholder="Describe your product — material, size, what makes it special..."
            rows={3}
            value={description}
            onChange={handleDescriptionChange}
            error={fieldErrors.description}
          />
          <Input
            id="onboarding-product-price"
            label="Price (NGN)"
            type="text"
            inputMode="decimal"
            required
            placeholder="E.g. 5000.00"
            value={priceInput}
            onChange={handlePriceChange}
            error={fieldErrors.price}
          />
          <div className={styles.imageField}>
            <span className={styles.imageLabel}>Product Image</span>
            <ImageUploader onUploadComplete={handleImageUpload} />
            {fieldErrors.image && (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.image}
              </p>
            )}
          </div>
        </div>

        {fieldErrors.form && (
          <p className={styles.error} role="alert">
            {fieldErrors.form}
          </p>
        )}
      </OnboardingStep>
    </form>
  );
}
