import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  if (!session?.user) {
    redirect("/auth");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { hasCompletedOnboarding: true, businessName: true },
  });

  if (user && !user.hasCompletedOnboarding) {
    redirect("/onboarding?step=welcome");
  }

  const businessName = user?.businessName ?? session.user.name ?? "Seller";

  return (
    <DashboardShell businessName={businessName}>{children}</DashboardShell>
  );
}
