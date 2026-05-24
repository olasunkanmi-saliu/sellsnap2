"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChevronUp, Home, LogOut, Package, ShoppingCart, User } from "lucide-react";

import { getInitials } from "@/lib/utils/initials";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

import styles from "./DashboardShell.module.css";

const SIDEBAR_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/products", label: "Products", icon: Package },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
];

// Mobile uses the bottom tab bar instead of the sidebar popover, so Profile
// stays in the tab bar to remain reachable on small screens.
const TAB_NAV_ITEMS = [
  ...SIDEBAR_NAV_ITEMS,
  { href: "/profile", label: "Profile", icon: User },
];

type DashboardShellProps = {
  businessName: string;
  userName?: string;
  children: React.ReactNode;
};

export function DashboardShell({
  businessName,
  userName,
  children,
}: DashboardShellProps): React.ReactElement {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const initials = getInitials(businessName);

  return (
    <div className={styles.shell}>
      {/* Desktop sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <Link href="/dashboard">SellSnap</Link>
        </div>
        <nav className={styles.sidebarNav}>
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.sidebarLink} ${isActive ? styles.active : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                <item.icon size={20} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className={styles.sidebarFooter} ref={menuRef}>
          {menuOpen && (
            <div
              className={styles.userMenu}
              role="menu"
              onClick={() => setMenuOpen(false)}
            >
              <Link
                href="/profile"
                role="menuitem"
                className={styles.userMenuItem}
              >
                <User size={16} aria-hidden="true" />
                Profile
              </Link>
              <ThemeToggle className={styles.userMenuItem} />
              <button
                type="button"
                role="menuitem"
                className={styles.userMenuItem}
                onClick={() => signOut({ callbackUrl: "/auth" })}
              >
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </div>
          )}
          <button
            type="button"
            className={styles.userTrigger}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className={styles.avatar} aria-hidden="true">{initials}</span>
            <span className={styles.userInfo}>
              <span className={styles.businessName}>{businessName}</span>
              {userName && <span className={styles.userName}>{userName}</span>}
            </span>
            <ChevronUp size={16} aria-hidden="true" className={styles.chevron} />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className={styles.main}>{children}</main>

      {/* Mobile bottom tab bar */}
      <nav className={styles.tabBar}>
        {TAB_NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.tab} ${isActive ? styles.tabActive : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <item.icon size={20} aria-hidden="true" />
              <span className={styles.tabLabel}>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
