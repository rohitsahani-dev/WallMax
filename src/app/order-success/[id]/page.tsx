import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MapPin, MessageCircle, Phone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { BUSINESS } from "@/lib/constants";
import { formatDate, formatNpr } from "@/lib/format";
import { getAuthorizedOrderReceipt } from "@/server/order-receipt";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const queryToken =
    typeof resolvedSearchParams?.token === "string" ? resolvedSearchParams.token : undefined;

  const order = await getAuthorizedOrderReceipt(id, queryToken);
  if (!order) {
    notFound();
  }

  return {
    title: "Order Placed",
    robots: {
      index: false,
      follow: false
    }
  };
}

export default async function OrderSuccessPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const queryToken =
    typeof resolvedSearchParams?.token === "string" ? resolvedSearchParams.token : undefined;

  // Fails closed with HTTP 404 before rendering any customer or order data.
  const order = await getAuthorizedOrderReceipt(id, queryToken);
  if (!order) {
    notFound();
  }

  const whatsappConfirm = encodeURIComponent(
    `Hello ${BUSINESS.name}, I placed COD order ${id} for ${formatNpr(order.total)}. Please confirm my schedule.`
  );

  return (
    <div className="container section-padding">
      <div className="mx-auto max-w-2xl text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-gold-500" />
        <p className="eyebrow mt-5">Order received</p>
        <h1 className="mt-3 text-3xl font-black md:text-5xl">Thank you for your order</h1>
        <p className="mt-4 leading-8 text-muted-foreground">
          Your Cash on Delivery order has been recorded. Our Biratnagar team will call you shortly
          to confirm availability, installation timing, and delivery address.
        </p>
        <p className="mt-4 inline-block rounded-md bg-muted px-4 py-2 text-sm font-semibold">
          Order ID: {id}
        </p>
      </div>

      {order ? (
        <Card className="mx-auto mt-8 max-w-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Order Receipt
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
            </div>
            <Badge variant="gold">{order.status.replace("_", " ")}</Badge>
          </div>

          <Separator className="my-4" />

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="font-bold">{order.customerName}</p>
              <p className="flex items-center gap-1 text-muted-foreground">
                <Phone className="h-3.5 w-3.5 text-gold-500" />
                {order.phone}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Delivery Location</p>
              <p className="flex items-start gap-1 font-semibold">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-500" />
                <span>
                  {order.address}, {order.city}
                  {order.landmark ? ` (${order.landmark})` : ""}
                </span>
              </p>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="space-y-2.5 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">
                    {item.wallpaper.name} × {item.quantity} rolls
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.installationSelected
                      ? `Includes installation (${formatNpr(item.installationCost)})`
                      : "Wallpaper rolls only"}
                  </p>
                </div>
                <p className="font-bold">{formatNpr(item.lineTotal)}</p>
              </div>
            ))}
          </div>

          <Separator className="my-4" />

          <div className="flex items-center justify-between text-lg font-black">
            <span>Total (Cash on Delivery)</span>
            <span className="text-gold-700 dark:text-gold-300">{formatNpr(order.total)}</span>
          </div>
        </Card>
      ) : null}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild variant="gold">
          <a href={`https://wa.me/${BUSINESS.whatsapp}?text=${whatsappConfirm}`} target="_blank" rel="noreferrer">
            <MessageCircle className="h-4 w-4" />
            Confirm on WhatsApp
          </a>
        </Button>
        <Button asChild>
          <Link href="/wallpapers">Continue browsing</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/ai-visualizer">Try AI Room Studio</Link>
        </Button>
      </div>
    </div>
  );
}
