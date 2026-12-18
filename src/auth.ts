import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { localStoreEnabled } from "@/server/local-store";

export const authConfig = {
  trustHost: true,
  secret:
    process.env.AUTH_SECRET ??
    (localStoreEnabled() ? "local-development-auth-secret-for-wallmax-only" : undefined),
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8
  },
  pages: {
    signIn: "/admin/login"
  },
  providers: [
    Credentials({
      name: "Admin credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        if (localStoreEnabled()) {
          const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@wallmax.com").toLowerCase();
          const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeThisStrongPassword123!";

          if (parsed.data.email === adminEmail && parsed.data.password === adminPassword) {
            return {
              id: "local-admin",
              name: process.env.ADMIN_NAME ?? "wallMax Admin",
              email: adminEmail,
              role: "ADMIN"
            };
          }

          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email }
        });

        if (!user?.password) return null;
        const validPassword = await bcrypt.compare(parsed.data.password, user.password);
        if (!validPassword) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        };
      }
    })
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.role) token.role = user.role;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role ?? "CUSTOMER";
      }
      return session;
    }
  }
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
