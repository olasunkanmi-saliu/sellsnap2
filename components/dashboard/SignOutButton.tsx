"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

import styles from "./SignOutButton.module.css";

export function SignOutButton(): React.ReactElement {
  return (
    <button
      type="button"
      className={styles.button}
      onClick={() => signOut({ callbackUrl: "/auth" })}
    >
      <LogOut size={18} aria-hidden="true" />
      Sign out
    </button>
  );
}
