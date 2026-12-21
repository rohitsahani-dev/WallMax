"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useCartStore } from "@/hooks/use-cart-store";
import { calculateCartTotals } from "@/lib/pricing";
import { checkoutCustomerSchema } from "@/lib/validations";
import { formatNpr } from "@/lib/format";

type CheckoutFormInput = z.infer<typeof checkoutCustomerSchema>;

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 8)}`;
}

export function CheckoutForm() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const totals = useMemo(() => calculateCartTotals(items), [items]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const lastCartSignatureRef = useRef<string>("");

  const cartSignature = useMemo(
    () =>
      JSON.stringify(
        items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          installationSelected: item.installationSelected,
          walls: item.walls ?? []
        }))
      ),
    [items]
  );

  useEffect(() => {
    if (lastCartSignatureRef.current && lastCartSignatureRef.current !== cartSignature) {
      idempotencyKeyRef.current = createIdempotencyKey();
    }
    lastCartSignatureRef.current = cartSignature;
  }, [cartSignature]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<CheckoutFormInput>({
    resolver: zodResolver(checkoutCustomerSchema),
    defaultValues: {
      city: "Biratnagar"
    }
  });

  async function onSubmit(values: CheckoutFormInput) {
    if (submitLockRef.current) return;

    if (!items.length) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey();
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        idempotencyKey: idempotencyKeyRef.current,
        ...values,
        items: items.map((item) => ({
          wallpaperId: item.id,
          quantity: item.quantity,
          installationSelected: item.installationSelected,
          ...(item.walls?.length ? { walls: item.walls } : {})
        }))
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          typeof data?.error === "string" && data.error.trim().length > 0
            ? data.error
            : "Could not place order. Please review your details and retry.";

        if (response.status === 409 && message.toLowerCase().includes("idempotency")) {
          idempotencyKeyRef.current = createIdempotencyKey();
        }

        setSubmitError(message);
        toast.error(message);
        return;
      }

      idempotencyKeyRef.current = null;
      clearCart();
      toast.success("Order placed successfully.");
      router.push(`/order-success/${data.orderId}`);
    } catch {
      const retryMessage =
        "Network error while placing your order. Your cart is preserved — please try again to safely retry without duplicate charges.";
      setSubmitError(retryMessage);
      toast.error(retryMessage);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  if (!items.length) {
    return (
      <div className="container flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-3xl font-black">No items to checkout</h1>
        <p className="mt-3 text-muted-foreground">Please add wallpapers to your cart first.</p>
        <Button className="mt-6" onClick={() => router.push("/wallpapers")}>Browse wallpapers</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="container section-padding pb-24 md:pb-16">
      <div className="mb-8">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-3 text-3xl font-black md:text-5xl">Cash on delivery in Biratnagar</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="customerName">Full name</Label>
              <Input id="customerName" {...register("customerName")} />
              {errors.customerName ? <p className="text-sm text-destructive">{errors.customerName.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone number</Label>
              <Input id="phone" {...register("phone")} placeholder="98XXXXXXXX" />
              {errors.phone ? <p className="text-sm text-destructive">{errors.phone.message}</p> : null}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" {...register("address")} placeholder="Ward, tole, street or house area" />
              {errors.address ? <p className="text-sm text-destructive">{errors.address.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Delivery city</Label>
              <Select id="city" {...register("city")}>
                <option value="Biratnagar">Biratnagar</option>
              </Select>
              {errors.city ? <p className="text-sm text-destructive">{errors.city.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="landmark">Landmark</Label>
              <Input id="landmark" {...register("landmark")} placeholder="Near..." />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" {...register("notes")} placeholder="Preferred time, wall size, room type..." />
            </div>
          </div>
        </Card>

        <Card className="h-fit p-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-black">Order summary</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Estimated totals below are independently verified against catalog pricing when placing your order.
          </p>
          <div className="mt-5 space-y-3 text-sm">
            {items.map((item) => (
              <div key={item.id} className="space-y-0.5">
                <div className="flex justify-between gap-4">
                  <span>{item.name} × {item.quantity}</span>
                  <span className="font-semibold tabular-nums">{formatNpr(item.price * item.quantity)}</span>
                </div>
                {item.walls && item.walls.length > 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    {item.walls.length} wall{item.walls.length > 1 ? "s" : ""}:{" "}
                    {item.walls.map((w, i) => `W${i + 1} ${w.widthFt}×${w.heightFt}ft`).join(", ")}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="space-y-3 text-sm tabular-nums">
            <div className="flex justify-between">
              <span>Wallpaper subtotal</span>
              <span>{formatNpr(totals.wallpaperSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Installation subtotal</span>
              <span>{formatNpr(totals.installationSubtotal)}</span>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between text-lg font-black tabular-nums">
            <span>Confirmed COD Total</span>
            <span>{formatNpr(totals.grandTotal)}</span>
          </div>
          {submitError ? (
            <div
              role="alert"
              className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs leading-5 text-destructive"
            >
              {submitError}
            </div>
          ) : null}
          <Button type="submit" className="mt-5 w-full" disabled={isSubmitting || submitting}>
            {isSubmitting || submitting ? "Placing order..." : "Place COD order"}
          </Button>
          <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
            By placing your COD order, you agree to our{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
              Privacy Policy
            </Link>
            .
          </p>
        </Card>
      </div>
    </form>
  );
}
