"use client";

import { useState, useCallback } from "react";
import { Upload } from "lucide-react";

import styles from "./ImageUploader.module.css";

type ImageUploaderProps = {
  onUploadComplete: (url: string) => void;
  initialImageUrl?: string;
};

export function ImageUploader({
  onUploadComplete,
  initialImageUrl,
}: ImageUploaderProps): React.ReactElement {
  const [preview, setPreview] = useState<string | null>(initialImageUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState(false);

  const uploadFile = useCallback(
    async (file: File) => {
      const validTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        setError("Please upload a JPEG, PNG, or WebP image.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("Image must be smaller than 5MB.");
        return;
      }

      setError(null);
      setJustUploaded(false);

      const previewUrl = URL.createObjectURL(file);
      setPreview(previewUrl);

      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/uploads", {
          method: "POST",
          body: formData,
        });

        const body = await res.json();
        if (!res.ok || !body.ok) {
          setError("Upload failed. Please try again.");
          setPreview(null);
          return;
        }

        onUploadComplete(body.data.url);
        setJustUploaded(true);
      } catch {
        setError("Upload failed. Please try again.");
        setPreview(null);
      } finally {
        setIsUploading(false);
      }
    },
    [onUploadComplete],
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void uploadFile(file);
    },
    [uploadFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void uploadFile(file);
    },
    [uploadFile],
  );

  return (
    <div className={styles.uploader}>
      <input
        id="product-image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileInput}
        className="srOnly"
        aria-describedby="image-upload-hint"
      />
      <label
        htmlFor="product-image"
        className={`${styles.uploadArea} ${isDragOver ? styles.uploadAreaDragOver : ""} ${preview ? styles.uploadAreaWithPreview : ""}`}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Product preview" className={styles.preview} />
        ) : (
          <div className={styles.placeholder}>
            <div className={styles.iconWrap} aria-hidden="true">
              <Upload size={20} />
            </div>
            <p className={styles.placeholderTitle}>
              {isUploading ? "Uploading…" : "Click or drag file to upload"}
            </p>
            <p className={styles.placeholderHint}>Max size 5MB</p>
          </div>
        )}
        {isUploading && (
          <div className={styles.overlay} role="status">Uploading…</div>
        )}
      </label>
      <p id="image-upload-hint" className="srOnly">
        Upload a product photo. Accepted formats: JPEG, PNG, WebP. Maximum size: 5MB.
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {justUploaded && !isUploading && !error && (
        <p className={styles.success} role="status">
          Image uploaded successfully
        </p>
      )}
    </div>
  );
}
