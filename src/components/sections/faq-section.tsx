"use client";

import { AnimatePresence, m } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    question: "Can I see a wallpaper on my own room wall before buying?",
    answer:
      "Yes. Open our AI Room Studio, capture a picture of your room or upload a photo, select any wallpaper, and wallMax automatically sizes and fits it around furniture with multi-wall NPR cost."
  },
  {
    question: "Do all wallpapers have an interactive 3D wall view and room simulation?",
    answer:
      "Yes. Every wallpaper includes a 3D Architectural Studio (daylight/warm/spot lighting, LED cove wash, 1/2/3-wall wrap, matte/satin/foil finishes, and fullscreen mode) plus digital room previews."
  },
  {
    question: "How many rolls do I need for multiple walls and what does installation cost?",
    answer:
      "Each standard roll covers ~50 sq. ft after pattern matching. Our Multi-Wall Calculator adds net areas across Wall 1, Wall 2, Wall 3, and beyond before rounding up combined rolls, with optional Biratnagar pasting at NPR 600 per roll."
  },
  {
    question: "Do you offer Cash on Delivery (COD) inside Biratnagar?",
    answer:
      "Yes. Orders are Cash on Delivery inside Biratnagar after our local team confirms stock availability, roll count, and your preferred installation schedule."
  }
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <section className="section-padding">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">FAQ</p>
          <h2 className="mt-3 text-3xl md:text-4xl">Frequently asked questions</h2>
        </div>
        <div className="mx-auto mt-10 max-w-3xl space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.question}
                className={`overflow-hidden rounded-2xl border bg-card transition ${
                  isOpen ? "border-gold-300 shadow-premium" : "hover:border-pine-300/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 p-4 text-left sm:p-5"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-bold sm:text-base">{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-gold-500 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <m.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t bg-muted/25 px-4 py-4 text-sm leading-7 text-muted-foreground sm:px-5">
                        {faq.answer}
                      </div>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
