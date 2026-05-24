import Image from "next/image";

import { formatCurrency } from "@/lib/utils/format-currency";
import { getInitials } from "@/lib/utils/initials";

import styles from "./ProductShowcase.module.css";

type ProductShowcaseProps = {
  imageUrl: string;
  name: string;
  price: number;
  description: string;
  checkout: React.ReactNode;
};

export function ProductShowcase({
  imageUrl,
  name,
  price,
  description,
  checkout,
}: ProductShowcaseProps): React.ReactElement {
  const initial = getInitials(name).charAt(0);

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <span className={styles.avatar} aria-hidden="true">{initial}</span>
        <span className={styles.sellerName}>{name}</span>
      </header>
      <div className={styles.body}>
        <div className={styles.imageCol}>
          <Image
            src={imageUrl}
            alt={name}
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className={styles.image}
          />
        </div>
        <div className={styles.rightCol}>
          <div className={styles.info}>
            <p className={styles.price}>{formatCurrency(price)}</p>
            {description && (
              <>
                <hr className={styles.divider} />
                <div className={styles.descriptionBlock}>
                  <p className={styles.descriptionLabel}>Description</p>
                  <p className={styles.descriptionText}>{description}</p>
                </div>
              </>
            )}
          </div>
          {checkout}
        </div>
      </div>
    </article>
  );
}
