import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const limited = rateLimit(request, RATE_LIMITS.forgotPassword);
    if (limited) return limited;

    const { email } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

    if (user) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken, resetTokenExpiry },
      });

      const resetUrl = `${process.env.APP_URL ?? ""}/auth/reset-password?token=${resetToken}`;
      // Fire-and-forget: sendPasswordResetEmail catches its own errors, and the
      // route always responds 200 anyway (timing-attack mitigation), so awaiting
      // would only add Resend's round-trip to the user's response time.
      void sendPasswordResetEmail(user.email, resetUrl);
    }

    // Always respond 200 — never reveal whether the email exists in the DB.
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
