import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { BUSINESS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How wallMax collects, uses, processes, and protects customer order details, contact inquiries, and AI Room Studio photographs in Biratnagar, Nepal.",
  alternates: {
    canonical: "/privacy"
  },
  openGraph: {
    title: "Privacy Policy | wallMax",
    description:
      "Transparent privacy practices covering Cash on Delivery orders, room visualizer photos, cookies, and data access requests at wallMax.",
    type: "website"
  }
};

const dataCollectionRows = [
  {
    category: "Order & Delivery Details",
    fields: "Full name, Nepal phone number, delivery street address, city (Biratnagar), optional landmark, and delivery notes.",
    purpose: "To verify stock, schedule Cash on Delivery dispatch, and coordinate local wallpaper pasting."
  },
  {
    category: "Wall Measurements & Order Items",
    fields: "Selected wallpaper SKUs, roll quantities, installation preference, and optional multi-wall dimensions (width, height, deductions).",
    purpose: "To compute accurate roll requirements, preserve measurement notes for installers, and prepare orders."
  },
  {
    category: "AI Room Visualizer Photos",
    fields: "Uploaded or captured room image plus computed brightness, warmth, contrast, and wall coverage metrics.",
    purpose: "To fit wallpaper previews onto your wall photo and generate lighting/design guidance."
  },
  {
    category: "Contact & Inquiry Submissions",
    fields: "Name, phone number, and inquiry message submitted through the Contact page.",
    purpose: "To respond to wallpaper availability, design, scheduling, or support questions."
  },
  {
    category: "Account & Session Cookies",
    fields: "Authentication JWT session data (for signed-in accounts/administrators), order receipt verification cookie, and local browser cart/wishlist state.",
    purpose: "To keep your cart intact, protect admin dashboards, and restrict order receipts to authorized buyers."
  }
] as const;

export default function PrivacyPolicyPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" }
        ]}
      />

      <section className="border-b border-border bg-[#252622] py-12 text-[#F5F3EE] sm:py-16">
        <div className="container max-w-5xl">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#C4A48A]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Legal &amp; Data Transparency
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-[#F5F3EE] sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#D8D3C9]/90 sm:text-base sm:leading-8">
            This policy describes how {BUSINESS.name} collects, uses, stores, and restricts access to personal
            information when you browse collections, preview rooms with AI Room Studio, submit inquiries, or place
            Cash on Delivery orders in Biratnagar, Nepal.
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="container max-w-5xl">
          <div className="grid gap-8 lg:grid-cols-[0.34fr_0.66fr] lg:items-start">
            <aside className="space-y-4 lg:sticky lg:top-24">
              <Card className="p-5">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#A47755]">
                  Policy Sections
                </p>
                <nav aria-label="Privacy policy sections" className="mt-4 flex flex-col gap-2.5 text-sm">
                  <a href="#collected" className="text-muted-foreground transition hover:text-foreground">
                    1. Information We Collect
                  </a>
                  <a href="#orders-support" className="text-muted-foreground transition hover:text-foreground">
                    2. Orders, Delivery &amp; Installation
                  </a>
                  <a href="#ai-visualizer" className="text-muted-foreground transition hover:text-foreground">
                    3. AI Room Visualizer Photos
                  </a>
                  <a href="#third-parties" className="text-muted-foreground transition hover:text-foreground">
                    4. Infrastructure &amp; Third Parties
                  </a>
                  <a href="#access-retention" className="text-muted-foreground transition hover:text-foreground">
                    5. Access Control &amp; Retention
                  </a>
                  <a href="#your-rights" className="text-muted-foreground transition hover:text-foreground">
                    6. Your Requests &amp; Contact
                  </a>
                </nav>
                <Separator className="my-5" />
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">{BUSINESS.name}</p>
                  <p>{BUSINESS.address}</p>
                  <p>{BUSINESS.hours}</p>
                </div>
              </Card>
            </aside>

            <div className="space-y-8">
              <Card id="collected" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">01 · Collection</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Information We Collect &amp; Why
                </h2>
                <p className="mt-4 max-w-prose text-sm leading-7 text-muted-foreground sm:text-base">
                  We collect only the information needed to calculate wallpaper quantities, visualize patterns in your
                  room, answer inquiries, and fulfill Cash on Delivery orders within Biratnagar. We do not collect
                  credit card numbers or online banking credentials on the website.
                </p>

                <div className="mt-6 space-y-3">
                  {dataCollectionRows.map((row) => (
                    <div
                      key={row.category}
                      className="rounded-lg border border-border bg-muted/25 p-4"
                    >
                      <h3 className="text-sm font-bold text-foreground">{row.category}</h3>
                      <p className="mt-1.5 text-sm leading-6 text-foreground/90">{row.fields}</p>
                      <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
                        <span className="font-semibold text-[#A47755]">Purpose:</span> {row.purpose}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card id="orders-support" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">02 · Fulfillment</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Orders, Delivery, Installation &amp; Support
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    When you submit checkout details, your name, phone number, Biratnagar delivery address, optional
                    landmark, selected designs, and wall measurements are used to reserve roll stock, calculate server-verified
                    Cash on Delivery totals, call you to confirm availability, and dispatch rolls or installers.
                  </p>
                  <p>
                    If you submit a message through our Contact page, your name, phone number, and inquiry text are stored
                    so our Biratnagar showroom staff can respond regarding product selection, measurements, or installation timing.
                  </p>
                  <p>
                    Shopping cart contents, saved wishlist designs, and recently viewed wallpapers are stored locally in your
                    browser storage so your selections remain available across visits without requiring an account.
                  </p>
                </div>
              </Card>

              <Card id="ai-visualizer" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">03 · Visual Studio</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  How Room Photographs Are Handled in AI Room Studio
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    Wall detection masking and live wallpaper compositing run directly in your browser. Uploaded customer
                    room photographs are not added to our product catalog, saved to public galleries, or permanently stored
                    in our order database.
                  </p>
                  <p>
                    When you request AI design analysis for an uploaded room photo, your browser sends the image data and
                    selected wallpaper metadata to our room-analysis endpoint. Depending on server configuration, lighting and
                    wall-bound analysis either runs using local deterministic computer vision or transmits the uploaded image
                    to Google&apos;s Gemini API strictly for real-time interior layout and lighting guidance.
                  </p>
                </div>
              </Card>

              <Card id="third-parties" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">04 · Service Providers</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Third-Party &amp; Infrastructure Services Used
                </h2>
                <ul className="mt-4 max-w-prose space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
                  <li>
                    <strong className="text-foreground">Database &amp; Application Hosting:</strong> Order, inquiry,
                    account, and catalog records are stored in PostgreSQL (or local server storage in non-database
                    development setups).
                  </li>
                  <li>
                    <strong className="text-foreground">Google Gemini API (when enabled):</strong> Processes uploaded room
                    photographs and wallpaper context when cloud AI layout analysis is active on the server.
                  </li>
                  <li>
                    <strong className="text-foreground">Cloudinary (when configured):</strong> Hosts catalog and gallery
                    product photography uploaded by administrators.
                  </li>
                  <li>
                    <strong className="text-foreground">Upstash Redis (when configured):</strong> Processes temporary
                    request-rate-limiting counters (based on request IP/route key) to protect forms and endpoints from abuse.
                  </li>
                  <li>
                    <strong className="text-foreground">Maps &amp; WhatsApp Links:</strong> Opening showroom directions or
                    clicking WhatsApp buttons redirects you to external map or messaging services governed by their own policies.
                  </li>
                </ul>
              </Card>

              <Card id="access-retention" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">05 · Security &amp; Retention</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Access Control &amp; Data Retention
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    Customer orders, phone numbers, delivery addresses, customer history summaries, and contact inquiries are
                    accessible only to authenticated {BUSINESS.name} administrators inside the protected admin dashboard.
                  </p>
                  <p>
                    Order confirmation pages require authorization via a cryptographically random guest receipt cookie/token
                    generated at checkout, the authenticated buyer&apos;s account ID, or an authenticated administrator session.
                    An order ID alone cannot unlock another customer&apos;s order details.
                  </p>
                  <p>
                    Orders and contact inquiries remain stored on the server until manually updated or deleted by an
                    administrator (the platform does not run automated scheduled purging). Cart and wishlist state kept in
                    your browser remains until you clear it or clear browser site data.
                  </p>
                </div>
              </Card>

              <Card id="your-rights" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">06 · Requests &amp; Contact</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Access, Correction, Deletion &amp; Privacy Contact
                </h2>
                <p className="mt-4 max-w-prose text-sm leading-7 text-muted-foreground sm:text-base">
                  To ask what personal information we hold about your order or inquiry, or to request correction or
                  deletion of stored records, please reach out to our Biratnagar team using the verified contact channels
                  below. We may ask you to confirm your order ID and phone number before modifying or removing order records.
                </p>

                <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                  <a
                    href={`tel:${BUSINESS.phone}`}
                    className="flex items-center gap-3 rounded-lg border border-border p-3.5 transition hover:bg-muted/40"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#A47755]" />
                    <span>{BUSINESS.phone}</span>
                  </a>
                  <a
                    href={`mailto:${BUSINESS.email}`}
                    className="flex items-center gap-3 rounded-lg border border-border p-3.5 transition hover:bg-muted/40"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#A47755]" />
                    <span className="truncate">{BUSINESS.email}</span>
                  </a>
                  <div className="flex items-center gap-3 rounded-lg border border-border p-3.5 sm:col-span-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#A47755]" />
                    <span>{BUSINESS.address} · {BUSINESS.hours}</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild>
                    <Link href="/contact">
                      Contact wallMax
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/terms">Read Terms &amp; Conditions</Link>
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
