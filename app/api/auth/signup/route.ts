import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { signupSchema } from "@/lib/validation/auth";
import { logger } from "@/lib/utils/logger";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(request: Request): Promise<NextResponse> {
  const limited = rateLimit(request, RATE_LIMITS.signup);
  if (limited) return limited;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON" },
      { status: 400 },
    );
  }

  const parsed = signupSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Validation failed",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const { name, email, businessName, password } = parsed.data;

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return NextResponse.json(
      { ok: false, error: "An account with this email already exists" },
      { status: 409 },
    );
  }

  try {
    // bcrypt cost ≥ 12 per security.md §3
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        businessName,
        passwordHash,
      },
    });

    logger.info("user.created", { userId: user.id });

    return NextResponse.json(
      { ok: true, data: { id: user.id, email: user.email } },
      { status: 201 },
    );
  } catch (err) {
    logger.error("signup.failed", { error: String(err) });
    return NextResponse.json(
      { ok: false, error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
