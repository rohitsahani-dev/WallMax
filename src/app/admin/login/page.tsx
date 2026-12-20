import { Suspense } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginForm } from "@/components/admin/login-form";
import { getAuthSecret } from "@/lib/auth-secret";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = getAuthSecret() ? await auth() : null;
  if (session?.user?.role === "ADMIN") redirect("/admin");

  return (
    <div className="container flex min-h-[70vh] items-center justify-center py-12">
      <Suspense fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-lg bg-muted" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
