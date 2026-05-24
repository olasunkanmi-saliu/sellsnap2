import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          password,
          user.passwordHash,
        );

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          businessName: user.businessName,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.businessName = (user as { businessName?: string }).businessName;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { businessName?: string }).businessName =
          token.businessName as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth",
  },
});

/**
 * Require an authenticated session. Returns the session or null.
 * Use in API routes that need to handle the missing-session case explicitly
 * (e.g., return a 401 JSON response).
 */
export async function requireSession() {
  const session = await auth();
  return session;
}

/**
 * Require an authenticated session for a Server Component / page. Redirects
 * to /auth if there is no session. Return type is the non-null session, so
 * callers can read `session.user.id` without a defensive null check.
 *
 * Do NOT use in API routes — `redirect()` produces a 307 response, not the
 * 401 JSON those routes are expected to return.
 */
export async function requirePageSession() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth");
  }
  // redirect() has type `never` so this code is only reachable when the
  // session is fully populated. Cast widens the inferred type so callers can
  // read `session.user.id` without further narrowing.
  return session as NonNullable<typeof session> & {
    user: NonNullable<NonNullable<typeof session>["user"]> & { id: string };
  };
}
