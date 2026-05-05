"use client";

import { CopyToClipboard } from "@/components/ui/CopyToClipboard";
import { Button } from "@/components/ui/Button";

import styles from "./ShareLinkCard.module.css";

type ShareLinkCardProps = {
  productName: string;
  productLink: string;
  formattedPrice: string;
};

export function ShareLinkCard({
  productName,
  productLink,
  formattedPrice,
}: ShareLinkCardProps): React.ReactElement {
  const whatsappMessage = encodeURIComponent(
    `Check out *${productName}* for ${formattedPrice} → ${productLink}`,
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappMessage}`;

  function handleWebShare() {
    if (navigator.share) {
      void navigator.share({
        title: productName,
        text: `Check out ${productName} for ${formattedPrice}`,
        url: productLink,
      });
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.checkIcon}>✅</span>
        <h2 className={styles.title}>Your product link is ready!</h2>
        <p className={styles.subtitle}>
          Share it anywhere to start selling
        </p>
      </div>

      <div className={styles.linkBox}>
        <input
          type="text"
          readOnly
          value={productLink}
          className={styles.linkInput}
          aria-label="Product link"
        />
        <CopyToClipboard text={productLink} />
      </div>

      <div className={styles.actions}>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => window.open(whatsappUrl, "_blank")}
        >
          Share on WhatsApp
        </Button>

        {typeof navigator !== "undefined" && "share" in navigator && (
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={handleWebShare}
          >
            More sharing options
          </Button>
        )}
      </div>
    </div>
  );
}
