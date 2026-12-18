"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    question: "Can I see a wallpaper on my own room wall before buying?",
    answer:
      "Yes. Open our AI Room Studio, click a picture of your room with your phone or webcam (or upload a photo), select any wallpaper, and see it attached to your wall with live roll and NPR installation cost."
  },
  {
    question: "Do all wallpapers have an interactive 3D wall view and room pictures?",
    answer:
      "Yes. Every wallpaper features a full-size 3D Architectural Studio (with LED cove lighting, 1/2/3-wall wrap, matte/satin/foil finishes, and fullscreen mode) plus real room-attached interior previews."
  },
  {
    question: "How many rolls do I need and what does installation cost?",
    answer:
      "Each standard roll covers ~50 sq. ft after pattern alignment. Our built-in Wall Calculator computes your exact rolls from width × height, and professional Biratnagar pasting is NPR 600 per roll."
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
          <h2 className="mt-3 text-3xl font-black md:text-4xl">Frequently asked questions</h2>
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
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-bold">{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-gold-500 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen ? (
                  <div className="border-t bg-muted/25 px-5 py-4 text-sm leading-7 text-muted-foreground">
                    {faq.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
