"use client";

import { Phone, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";

type Inquiry = {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
};

export function InquiriesList({ inquiries }: { inquiries: Inquiry[] }) {
  const router = useRouter();

  async function removeInquiry(id: string) {
    if (!confirm("Delete this inquiry?")) return;
    const response = await fetch(`/api/contact?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    if (!response.ok) {
      toast.error("Unable to delete inquiry.");
      return;
    }
    toast.success("Inquiry deleted.");
    router.refresh();
  }

  if (!inquiries.length) {
    return (
      <Card className="p-8 text-center text-muted-foreground">
        No customer inquiries yet. Messages sent via the Contact page appear here.
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {inquiries.map((inquiry) => (
        <Card key={inquiry.id} className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-black">{inquiry.name}</h3>
              <a
                href={`tel:${inquiry.phone}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 hover:underline dark:text-gold-300"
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
              onClick={() => removeInquiry(inquiry.id)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
          <p className="mt-4 rounded-md bg-muted/50 p-3 text-sm leading-6">{inquiry.message}</p>
        </Card>
      ))}
    </div>
  );
}
