import { redirect } from "next/navigation";
import { Calendar, Mail } from "lucide-react";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SignOutButton } from "@/components/dashboard/SignOutButton";
import { Card } from "@/components/ui/Card";
import { getInitials } from "@/lib/utils/initials";

import styles from "./page.module.css";

export const metadata = {
  title: "Profile — SellSnap",
};

export default async function ProfilePage() {
  const session = await requireSession();
  if (!session?.user?.id) redirect("/auth");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, businessName: true, createdAt: true },
  });

  if (!user) redirect("/auth");

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-NG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const initials = getInitials(user.businessName);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>Manage your business and account.</p>
      </div>

      <Card className={styles.hero}>
        <div className={styles.avatar} aria-hidden="true">{initials}</div>
        <div className={styles.heroBody}>
          <h2 className={styles.businessName}>{user.businessName}</h2>
          <p className={styles.heroOwner}>{user.name}</p>
          <p className={styles.heroEmail}>
            <Mail size={14} aria-hidden="true" />
            {user.email}
          </p>
        </div>
        <div className={styles.heroBadge}>
          <Calendar size={14} aria-hidden="true" />
          <span>Member since {memberSince}</span>
        </div>
      </Card>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Business information</h2>
        <Card className={styles.infoCard}>
          <dl className={styles.dl}>
            <div className={styles.row}>
              <dt className={styles.dt}>Business name</dt>
              <dd className={styles.dd}>{user.businessName}</dd>
            </div>
            <div className={styles.row}>
              <dt className={styles.dt}>Owner name</dt>
              <dd className={styles.dd}>{user.name}</dd>
            </div>
            <div className={styles.row}>
              <dt className={styles.dt}>Email</dt>
              <dd className={styles.dd}>{user.email}</dd>
            </div>
            <div className={styles.row}>
              <dt className={styles.dt}>Member since</dt>
              <dd className={styles.dd}>{memberSince}</dd>
            </div>
          </dl>
        </Card>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Account actions</h2>
        <Card className={styles.dangerCard}>
          <div className={styles.dangerBody}>
            <p className={styles.dangerLabel}>Sign out</p>
            <p className={styles.dangerHint}>End your current session on this device.</p>
          </div>
          <SignOutButton />
        </Card>
      </section>
    </div>
  );
}
