import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";
import { MapSection } from "@/components/sections/map-section";
import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BUSINESS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact wallMax — Biratnagar Wallpaper Studio",
  description:
    "Contact wallMax for 3D, luxury, and modern wallpaper orders and installation scheduling in Biratnagar, Nepal.",
  alternates: {
    canonical: "/contact"
  }
};

export default function ContactPage() {
  const whatsappMessage = encodeURIComponent("Hello, I want wallpaper service in Biratnagar.");

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" }
        ]}
      />
      <section className="section-padding">
        <div className="container grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="eyebrow">Contact</p>
            <h1 className="mt-3 text-3xl font-black md:text-5xl">Talk to the wallpaper team</h1>
            <p className="mt-5 leading-8 text-muted-foreground">
              Ask about wallpaper availability, room matching, installation timing, or shop directions.
              Orders and installation service are currently available inside Biratnagar.
            </p>
            <div className="mt-7 space-y-3">
              <a href={`tel:${BUSINESS.phone}`} className="flex items-center gap-3 rounded-lg border p-4 transition hover:bg-muted">
                <Phone className="h-5 w-5 text-gold-500" />
                <span className="font-semibold">{BUSINESS.phone}</span>
              </a>
              <a
                href={`https://wa.me/${BUSINESS.whatsapp}?text=${whatsappMessage}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-lg border p-4 transition hover:bg-muted"
              >
                <MessageCircle className="h-5 w-5 text-gold-500" />
                <span className="font-semibold">WhatsApp</span>
              </a>
              <a href={`mailto:${BUSINESS.email}`} className="flex items-center gap-3 rounded-lg border p-4 transition hover:bg-muted">
                <Mail className="h-5 w-5 text-gold-500" />
                <span className="font-semibold">{BUSINESS.email}</span>
              </a>
              <div className="flex items-start gap-3 rounded-lg border p-4">
                <MapPin className="mt-0.5 h-5 w-5 text-gold-500" />
                <span className="font-semibold">{BUSINESS.address}</span>
              </div>
              <div className="flex items-start gap-3 rounded-lg border p-4">
                <Clock className="mt-0.5 h-5 w-5 text-gold-500" />
                <span className="font-semibold">{BUSINESS.hours}</span>
              </div>
            </div>
            <Button asChild className="mt-6">
              <a href={BUSINESS.directionsUrl} target="_blank" rel="noreferrer">Get directions</a>
            </Button>
          </div>
          <Card className="p-5 md:p-7">
            <h2 className="text-2xl font-black">Send an inquiry</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The message is stored securely for the shop team to follow up.
            </p>
            <div className="mt-6">
              <ContactForm />
            </div>
          </Card>
        </div>
      </section>
      <MapSection />
    </>
  );
}

