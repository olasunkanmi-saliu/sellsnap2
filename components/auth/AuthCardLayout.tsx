import Link from "next/link";
import styles from "./AuthCardLayout.module.css";

type AuthCardLayoutProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  mode: "login" | "signup";
  hideToggle?: boolean;
};

export function AuthCardLayout({
  title,
  subtitle,
  children,
  mode,
  hideToggle,
}: AuthCardLayoutProps): React.ReactElement {
  return (
    <div className={styles.wrapper}>
      <Link href="/" className={styles.logo}>SellSnap</Link>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {children}
        {!hideToggle && (
          <div className={styles.toggle}>
            {mode === "login" ? (
              <>Don&apos;t have an account?{" "}
                <Link href="/auth?mode=signup" className={styles.toggleLink}>
                  Sign up
                </Link>
              </>
            ) : (
              <>Already have an account?{" "}
                <Link href="/auth?mode=login" className={styles.toggleLink}>
                  Log in
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
