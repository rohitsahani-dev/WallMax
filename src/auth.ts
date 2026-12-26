import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { edgeAuthConfig } from "@/auth.config";
import { getAuthSecret, isLocalDevFallbackAllowed } from "@/lib/auth-secret";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { localStoreEnabled } from "@/server/local-store";

export const authConfig = {
  ...edgeAuthConfig,
  providers: [
    Credentials({
      name: "Admin credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!getAuthSecret()) return null;

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        if (localStoreEnabled()) {
          const allowDevDefaults = isLocalDevFallbackAllowed();
          const adminEmail = (
            process.env.ADMIN_EMAIL ?? (allowDevDefaults ? "admin@wallmax.com" : "")
          )
            .trim()
            .toLowerCase();
          const adminPassword =
            process.env.ADMIN_PASSWORD ??
            (allowDevDefaults ? "ChangeThisStrongPassword123!" : "");

          if (!adminEmail || !adminPassword) return null;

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
  ]
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
