import Image from "next/image";
import Link from "next/link";

import { formatCurrency } from "@/lib/utils/format-currency";

import styles from "./ProductCard.module.css";

type ProductCardProps = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  slug: string;
  onDelete?: (id: string) => void;
};

export function ProductCard({
  id,
  name,
  price,
  imageUrl,
  slug,
  onDelete,
}: ProductCardProps): React.ReactElement {
  return (
    <article className={styles.card}>
      <div className={styles.imageWrap}>
        <Image
          src={imageUrl}
          alt={name}
          fill
          sizes="(min-width: 768px) 280px, 50vw"
          className={styles.image}
        />
      </div>
      <div className={styles.body}>
        <h3 className={styles.name}>{name}</h3>
        <p className={styles.price}>{formatCurrency(price)}</p>
        <div className={styles.actions}>
          <Link href={`/p/${slug}`} className={styles.link}>
            View link →
          </Link>
          <div className={styles.buttons}>
            <Link href={`/dashboard/products/${id}/edit`} className={styles.editBtn}>
              Edit
            </Link>
            {onDelete && (
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={() => onDelete(id)}
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
