"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { ImageUploader } from "@/components/product/ImageUploader";

import styles from "./ProductForm.module.css";

type ProductFormProps = {
  mode?: "create" | "edit";
  defaultValues?: {
    id?: string;
    name: string;
    description: string;
    price: number;
    imageUrl: string;
  };
};

export function ProductForm({
  mode = "create",
  defaultValues,
}: ProductFormProps): React.ReactElement {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState(defaultValues?.imageUrl ?? "");
  const [priceInput, setPriceInput] = useState<string>(
    defaultValues?.price ? String(defaultValues.price / 100) : "",
  );

  function handlePriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPriceInput(e.target.value);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    if (!imageUrl) {
      setError("Please add a product photo.");
      setIsLoading(false);
      return;
    }

    const naira = Number(priceInput);
    // Math.round guards against floating-point drift, e.g. 200.5 * 100 → 20049.999...
    const priceKobo = Math.round(naira * 100);
    if (!Number.isFinite(priceKobo) || priceKobo < 10000) {
      setError("Please set a price of at least ₦100.");
      setIsLoading(false);
      return;
    }

    const data = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      price: priceKobo,
      imageUrl,
    };

    try {
      const url =
        mode === "edit" && defaultValues?.id
          ? `/api/products/${defaultValues.id}`
          : "/api/products";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json();

      if (!res.ok || !body.ok) {
        setError(body.error ?? "Something went wrong. Please try again.");
        return;
      }

      if (mode === "create") {
            router.push(`/products/${body.data.id}/share`);
      } else {
            router.push("/products");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form} noValidate>
      <div className={styles.grid}>
        <div className={styles.left}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Basic Info</h2>
            <div className={styles.sectionBody}>
              <Input
                id="product-name"
                name="name"
                label="Product Name"
                type="text"
                required
                maxLength={100}
                placeholder="E.g. Vintage Leather Bag"
                defaultValue={defaultValues?.name}
              />
              <Textarea
                id="product-description"
                name="description"
                label="Description"
                maxLength={2000}
                placeholder="Describe your product details, materials, size, etc."
                rows={4}
                defaultValue={defaultValues?.description}
              />
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Pricing</h2>
            <div className={styles.sectionBody}>
              <Input
                id="product-price"
                label="Price (NGN)"
                type="number"
                step="0.01"
                min="100"
                required
                placeholder="E.g. 15000.00"
                value={priceInput}
                onChange={handlePriceChange}
              />
            </div>
          </section>
        </div>

        <div className={styles.right}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Product Image</h2>
            <div className={styles.sectionBody}>
              <ImageUploader
                onUploadComplete={setImageUrl}
                initialImageUrl={defaultValues?.imageUrl}
              />
            </div>
          </section>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.footer}>
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() => router.push("/products")}
        >
          Cancel
        </Button>
        <Button type="submit" size="md" isLoading={isLoading}>
          {mode === "edit" ? "Save changes" : "Create Product"}
        </Button>
      </div>
    </form>
  );
}
