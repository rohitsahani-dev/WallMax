import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FileText, Mail, MapPin, Phone } from "lucide-react";

import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  BUSINESS,
  INSTALLATION_PRICE_PER_ROLL,
  STANDARD_ROLL_LENGTH_M,
  STANDARD_ROLL_RAW_SQFT,
  STANDARD_ROLL_USABLE_SQFT,
  STANDARD_ROLL_WIDTH_M
} from "@/lib/constants";
import { formatNpr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms governing wallpaper browsing, multi-wall roll calculations, optional Biratnagar installation, and Cash on Delivery orders at wallMax.",
  alternates: {
    canonical: "/terms"
  },
  openGraph: {
    title: "Terms & Conditions | wallMax",
    description:
      "Verified roll coverage, pricing rules, Biratnagar Cash on Delivery scope, and customer responsibilities at wallMax.",
    type: "website"
  }
};

export default function TermsPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Terms & Conditions", path: "/terms" }
        ]}
      />

      <section className="border-b border-border bg-[#252622] py-12 text-[#F5F3EE] sm:py-16">
        <div className="container max-w-5xl">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#C4A48A]">
            <FileText className="h-3.5 w-3.5" />
            Service &amp; Ordering Terms
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-[#F5F3EE] sm:text-5xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#D8D3C9]/90 sm:text-base sm:leading-8">
            These terms outline how {BUSINESS.name} provides architectural wallpaper previews, multi-wall roll
            calculations, optional pasting services, and Cash on Delivery orders inside Biratnagar, Nepal.
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="container max-w-5xl">
          <div className="grid gap-8 lg:grid-cols-[0.34fr_0.66fr] lg:items-start">
            <aside className="space-y-4 lg:sticky lg:top-24">
              <Card className="p-5">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#A47755]">
                  Terms Sections
                </p>
                <nav aria-label="Terms sections" className="mt-4 flex flex-col gap-2.5 text-sm">
                  <a href="#website-use" className="text-muted-foreground transition hover:text-foreground">
                    1. Website Use &amp; Accuracy
                  </a>
                  <a href="#previews-materials" className="text-muted-foreground transition hover:text-foreground">
                    2. Previews &amp; Physical Materials
                  </a>
                  <a href="#measurements-pricing" className="text-muted-foreground transition hover:text-foreground">
                    3. Measurements, Rolls &amp; Pricing
                  </a>
                  <a href="#orders-cod" className="text-muted-foreground transition hover:text-foreground">
                    4. Order Confirmation &amp; COD Scope
                  </a>
                  <a href="#changes-complaints" className="text-muted-foreground transition hover:text-foreground">
                    5. Cancellations, Returns &amp; Issues
                  </a>
                  <a href="#disputes-contact" className="text-muted-foreground transition hover:text-foreground">
                    6. Contact &amp; Resolution
                  </a>
                </nav>
                <Separator className="my-5" />
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">Verified Calculator Constants</p>
                  <p>Usable roll coverage: {STANDARD_ROLL_USABLE_SQFT} sq. ft</p>
                  <p>Optional pasting: {formatNpr(INSTALLATION_PRICE_PER_ROLL)} / roll</p>
                  <p>Service area: Biratnagar, Nepal</p>
                </div>
              </Card>
            </aside>

            <div className="space-y-8">
              <Card id="website-use" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">01 · General</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Website Use &amp; Customer Responsibilities
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    By using this website, you agree to provide accurate contact information, a reachable Nepal telephone
                    number, and a clear Biratnagar delivery address when placing an order or sending a contact inquiry.
                  </p>
                  <p>
                    Automated scraping, abusive submission bursts, falsified price payloads, or unauthorized attempts to
                    access administrative routes or another person&apos;s order receipt are prohibited.
                  </p>
                </div>
              </Card>

              <Card id="previews-materials" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">02 · Product Presentation</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Product Descriptions, 3D Previews &amp; Physical Finishes
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    Our Interactive 3D Architectural Studio and AI Room Visualizer provide digital simulations to help you
                    judge pattern scale, color harmony, and lighting mood before purchasing. Digital room previews are
                    illustrations and are not presented as past customer installations unless explicitly noted.
                  </p>
                  <p>
                    Physical wallpapers may vary slightly from screen displays due to monitor color calibration, ambient room
                    lighting, surface gloss (matte, satin, or metallic foil), and natural print lot variations.
                  </p>
                </div>
              </Card>

              <Card id="measurements-pricing" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">03 · Pricing &amp; Rolls</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Wall Measurements, Roll Coverage &amp; Pricing Rules
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    Customers are responsible for taking accurate width, height, and door/window deduction measurements for
                    their walls, or requesting verification with our team prior to pasting.
                  </p>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-muted/25 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#A47755]">Roll Coverage Rule</p>
                    <p className="mt-1.5 text-sm leading-6 text-foreground">
                      Each standard roll ({STANDARD_ROLL_WIDTH_M}m × {STANDARD_ROLL_LENGTH_M}m, ~{STANDARD_ROLL_RAW_SQFT} sq. ft raw)
                      is calculated at <strong>{STANDARD_ROLL_USABLE_SQFT} sq. ft usable coverage</strong> to account for pattern
                      repeat matching and trimming allowance.
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/25 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#A47755]">Multi-Wall Calculation</p>
                    <p className="mt-1.5 text-sm leading-6 text-foreground">
                      Net area (width × height minus valid deductions) is summed across all entered walls first, then
                      rounded up once to the next whole roll across the combined project.
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/25 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#A47755]">Optional Installation</p>
                    <p className="mt-1.5 text-sm leading-6 text-foreground">
                      Professional pasting inside Biratnagar is optional and priced transparently at{" "}
                      <strong>{formatNpr(INSTALLATION_PRICE_PER_ROLL)} per roll</strong> for the total required rolls.
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/25 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#A47755]">Authoritative Totals</p>
                    <p className="mt-1.5 text-sm leading-6 text-foreground">
                      Selected product prices come from the catalog database. When placing an order, the server
                      independently validates stock and recalculates final NPR totals.
                    </p>
                  </div>
                </div>
              </Card>

              <Card id="orders-cod" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">04 · Orders &amp; Delivery</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Order Placement, Verification &amp; Cash on Delivery
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    Orders submitted online are currently accepted for delivery and optional installation strictly within{" "}
                    <strong className="text-foreground">Biratnagar, Nepal</strong>, with payment via Cash on Delivery (COD).
                  </p>
                  <p>
                    Submitting checkout records a <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PENDING</code> order
                    and reserves stock. Final dispatch and installation timing are confirmed only after our team verifies stock
                    and contacts you by telephone or WhatsApp. Any separate local transport charges or site conditions not listed
                    at checkout are confirmed verbally prior to dispatch.
                  </p>
                </div>
              </Card>

              <Card id="changes-complaints" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">05 · Post-Order Handling</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Cancellations, Returns, Damages &amp; Installation Issues
                </h2>
                <div className="mt-4 max-w-prose space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  <p>
                    <strong className="text-foreground">Order Cancellations &amp; Edits:</strong> Because orders are Cash on Delivery
                    and verified before dispatch, please contact our team as soon as possible if you need to adjust roll
                    quantities, reschedule, or cancel an order prior to cutting or dispatch.
                  </p>
                  <p>
                    <strong className="text-foreground">Inspection at Delivery, Damages &amp; Wrong Items:</strong> Please
                    inspect wallpaper rolls, SKU labels, and roll counts upon delivery before handing over payment or opening
                    sealed rolls. If an item arrives damaged or differs from your confirmed order, notify our team immediately
                    upon inspection so a replacement or correction can be arranged.
                  </p>
                  <p>
                    <strong className="text-foreground">Returns &amp; Refunds:</strong> Unopened rolls, opened/cut rolls, and any
                    return eligibility or refund handling are reviewed case by case by the {BUSINESS.name} showroom team in
                    accordance with product condition and order confirmation.
                  </p>
                  <p>
                    <strong className="text-foreground">Installation Preparation &amp; Follow-Up:</strong> Walls should be clean,
                    dry, smooth, and free of active dampness or flaking paint prior to pasting. For any workmanship concern
                    after installation, please contact our Biratnagar team directly with your order ID so we can inspect the
                    wall.
                  </p>
                </div>
              </Card>

              <Card id="disputes-contact" className="scroll-mt-24 p-6 sm:p-8">
                <p className="eyebrow">06 · Support &amp; Resolution</p>
                <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                  Contact &amp; Dispute Resolution
                </h2>
                <p className="mt-4 max-w-prose text-sm leading-7 text-muted-foreground sm:text-base">
                  If you have questions about pricing, measurements, an order confirmation, or an installation issue, we ask
                  that you contact our Biratnagar showroom first so we can resolve the matter directly and fairly.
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
                    <Link href="/privacy">Read Privacy Policy</Link>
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
