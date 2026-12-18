import { Clock, ExternalLink, MapPin, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BUSINESS } from "@/lib/constants";

export function MapSection() {
  return (
    <section className="section-padding bg-muted/40">
      <div className="container grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div>
          <p className="eyebrow">Visit our showroom</p>
          <h2 className="mt-3 text-3xl font-black md:text-4xl">Wallpaper studio in Biratnagar</h2>
          <p className="mt-4 leading-8 text-muted-foreground">
            Compare physical 3D embossed rolls, metallic foils, and textured finishes in person,
            or book a measurement &amp; pasting visit anywhere in Biratnagar.
          </p>
          <div className="mt-6 space-y-3">
            <div className="flex items-start gap-3 rounded-xl border bg-card p-4">
              <MapPin className="mt-0.5 h-5 w-5 text-gold-500" />
              <div>
                <p className="font-bold">{BUSINESS.address}</p>
                <p className="text-xs text-muted-foreground">Local showroom &amp; delivery hub</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border bg-card p-4">
              <Clock className="mt-0.5 h-5 w-5 text-gold-500" />
              <div>
                <p className="font-bold">{BUSINESS.hours}</p>
                <p className="text-xs text-muted-foreground">Call {BUSINESS.phone}</p>
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="gold">
              <a href={BUSINESS.directionsUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" />
                Get directions
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={`tel:${BUSINESS.phone}`}>
                <Phone className="h-4 w-4" />
                Call showroom
              </a>
            </Button>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-premium">
          <iframe
            src={BUSINESS.mapEmbedUrl}
            title={`${BUSINESS.name} Google Maps location`}
            className="h-[280px] w-full border-0 sm:h-[360px] lg:h-[420px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
