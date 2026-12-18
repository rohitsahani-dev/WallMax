import type { Metadata } from "next";
import Image from "next/image";
import { BadgeCheck, Brush, Handshake, Home, Ruler } from "lucide-react";

import { Card } from "@/components/ui/card";
import { BUSINESS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about wallMax, a Biratnagar architectural wallpaper sales and installation studio."
};

const services = [
  { icon: Home, title: "Home wallpaper", text: "Living rooms, bedrooms, halls, kitchens, and feature walls." },
  { icon: Brush, title: "Wall decor guidance", text: "Design matching based on wall purpose, lighting, and interior style." },
  { icon: Ruler, title: "Installation support", text: "Professional pasting service with transparent per-roll pricing." },
  { icon: Handshake, title: "Local customer care", text: "Direct shop support for customers across Biratnagar." }
];

export default function AboutPage() {
  return (
    <>
      <section className="section-padding">
        <div className="container grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <p className="eyebrow">About us</p>
            <h1 className="mt-3 text-3xl font-black md:text-5xl">{BUSINESS.name}</h1>
            <p className="mt-5 leading-8 text-muted-foreground">
              wallMax is a Biratnagar-focused wallpaper studio for customers who
              want premium 3D and designer wall finishes without guesswork. The website brings product browsing,
              interior previews, installation pricing, cart, checkout, and shop contact into one
              professional buying experience.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {["Premium", "Local", "Professional"].map((item) => (
                <div key={item} className="flex items-center gap-2 rounded-lg border p-3">
                  <BadgeCheck className="h-4 w-4 text-gold-500" />
                  <span className="text-sm font-bold">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-premium">
            <Image
              src="/images/rooms/living-room.jpg"
              alt="Premium interior wallpaper installation"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="section-padding bg-muted/35">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Services</p>
            <h2 className="mt-3 text-3xl font-black md:text-4xl">Built for interior wall upgrades</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <Card key={service.title} className="p-5">
                <service.icon className="h-8 w-8 text-gold-500" />
                <h3 className="mt-5 font-black">{service.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{service.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container grid gap-6 md:grid-cols-3">
          {[
            ["Experience", "Practical product and wall-finishing guidance for home interiors."],
            ["Team", "A focused local team for wallpaper selection, order confirmation, and installation support."],
            ["Service Area", "Orders, delivery coordination, and installation are limited to Biratnagar."]
          ].map(([title, text]) => (
            <Card key={title} className="p-6">
              <h2 className="text-xl font-black">{title}</h2>
              <p className="mt-3 leading-7 text-muted-foreground">{text}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}

