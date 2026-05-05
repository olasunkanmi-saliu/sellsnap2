import Image from "next/image";

import { formatCurrency } from "@/lib/utils/format-currency";

import styles from "./ProductShowcase.module.css";

type ProductShowcaseProps = {
  imageUrl: string;
  name: string;
  price: number;
  description: string;
  sellerName: string;
};

export function ProductShowcase({
  imageUrl,
  name,
  price,
  description,
  sellerName,
}: ProductShowcaseProps): React.ReactElement {
  return (
    <div className={styles.showcase}>
      <div className={styles.imageWrap}>
        <Image
          src={imageUrl}
          alt={name}
          fill
          priority
          sizes="(min-width: 480px) 480px, 100vw"
          className={styles.image}
        />
      </div>
      <div className={styles.content}>
        <p className={styles.seller}>{sellerName}</p>
        <h1 className={styles.name}>{name}</h1>
        <p className={styles.price}>{formatCurrency(price)}</p>
        {description && (
          <p className={styles.description}>{description}</p>
        )}
      </div>
    </div>
  );
}
