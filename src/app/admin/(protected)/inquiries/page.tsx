import { InquiriesList } from "@/components/admin/inquiries-list";
import { assertDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalContactMessages, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  await requireAdminPage("/admin/inquiries");
  const raw = localStoreEnabled()
    ? await getLocalContactMessages()
    : (assertDatabaseConfigured(),
      await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } }));

  const inquiries = raw.map((item) => ({
    id: item.id,
    name: item.name,
    phone: item.phone,
    message: item.message,
    isRead: item.isRead ?? false,
    isResolved: item.isResolved ?? false,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : item.createdAt.toISOString()
  }));

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Customer inquiries</h2>
        <p className="mt-2 text-muted-foreground">
          Review contact requests submitted by Biratnagar customers, track read/resolved states, and call directly.
        </p>
      </div>
      <InquiriesList inquiries={inquiries} />
    </div>
  );
}
