"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, MailOpen, Phone, RotateCcw, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatDate } from "@/lib/format";

type Inquiry = {
  id: string;
  name: string;
  phone: string;
  message: string;
  isRead: boolean;
  isResolved: boolean;
  createdAt: string;
};

type InquiryFilter = "ALL" | "UNREAD" | "OPEN" | "RESOLVED";

export function InquiriesList({ inquiries }: { inquiries: Inquiry[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<InquiryFilter>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (filter === "UNREAD" && item.isRead) return false;
      if (filter === "OPEN" && item.isResolved) return false;
      if (filter === "RESOLVED" && !item.isResolved) return false;
      if (!q) return true;
      return `${item.name} ${item.phone} ${item.message}`.toLowerCase().includes(q);
    });
  }, [inquiries, search, filter]);

  async function updateStatus(id: string, patch: { isRead?: boolean; isResolved?: boolean }) {
    setBusyId(id);
    const response = await fetch(`/api/contact/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    });
    const data = await response.json().catch(() => ({}));
    setBusyId(null);

    if (!response.ok) {
      toast.error(data.error ?? "Unable to update inquiry status.");
      return;
    }
    toast.success("Inquiry updated.");
    router.refresh();
  }

  async function removeInquiry(id: string) {
    if (!confirm("Delete this inquiry permanently?")) return;
    setBusyId(id);
    const response = await fetch(`/api/contact?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    setBusyId(null);
    if (!response.ok) {
      toast.error("Unable to delete inquiry.");
      return;
    }
    toast.success("Inquiry deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inquiries by name, phone, or message..."
              className="pl-9"
              aria-label="Search inquiries"
            />
          </div>
          <Select
            value={filter}
            onChange={(e) => setFilter(e.target.value as InquiryFilter)}
            aria-label="Filter inquiries"
          >
            <option value="ALL">All inquiries ({inquiries.length})</option>
            <option value="UNREAD">Unread ({inquiries.filter((i) => !i.isRead).length})</option>
            <option value="OPEN">Unresolved ({inquiries.filter((i) => !i.isResolved).length})</option>
            <option value="RESOLVED">Resolved ({inquiries.filter((i) => i.isResolved).length})</option>
          </Select>
        </div>
      </Card>

      {!filtered.length ? (
        <Card className="p-8 text-center text-muted-foreground">
          {inquiries.length
            ? "No inquiries match your current search or filter."
            : "No customer inquiries yet. Messages submitted via the Contact page appear here."}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((inquiry) => (
            <Card key={inquiry.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black">{inquiry.name}</h3>
                      {!inquiry.isRead ? <Badge variant="bronze">Unread</Badge> : null}
                      <Badge variant={inquiry.isResolved ? "outline" : "gold"}>
                        {inquiry.isResolved ? "Resolved" : "Open"}
                      </Badge>
                    </div>
                    <a
                      href={`tel:${inquiry.phone}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#7E583B] hover:underline dark:text-[#C4A48A]"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {inquiry.phone}
                    </a>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(inquiry.createdAt)}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete inquiry"
                    disabled={busyId === inquiry.id}
                    onClick={() => removeInquiry(inquiry.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <p className="mt-4 rounded-md bg-muted/50 p-3 text-sm leading-6">{inquiry.message}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === inquiry.id}
                  onClick={() => updateStatus(inquiry.id, { isRead: !inquiry.isRead })}
                >
                  <MailOpen className="h-3.5 w-3.5" />
                  {inquiry.isRead ? "Mark unread" : "Mark read"}
                </Button>
                <Button
                  type="button"
                  variant={inquiry.isResolved ? "outline" : "default"}
                  size="sm"
                  disabled={busyId === inquiry.id}
                  onClick={() => updateStatus(inquiry.id, { isResolved: !inquiry.isResolved })}
                >
                  {inquiry.isResolved ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reopen
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark resolved
                    </>
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
