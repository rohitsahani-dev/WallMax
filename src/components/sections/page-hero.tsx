"use client";

import Image from "next/image";
import { m } from "framer-motion";
import type { ReactNode } from "react";

export function PageHero({
  imageSrc,
  imageAlt,
  eyebrow,
  title,
  description,
  actions
}: {
  imageSrc: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-[#252622] text-[#F5F3EE]">
      <m.div
        initial={{ opacity: 0.82, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0"
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-50"
        />
      </m.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#252622]/95 via-[#252622]/80 to-[#252622]/45" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(164,119,85,0.16),transparent_52%)]" />

      <div className="container relative z-10 py-10 sm:py-14 lg:py-16">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#C4A48A]">
              {eyebrow}
            </p>
            <h1 className="mt-2.5 font-display text-3xl font-semibold leading-[1.08] text-[#F5F3EE] sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#D8D3C9]/90 sm:text-base sm:leading-8">
              {description}
            </p>
          </m.div>
          {actions ? (
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3"
            >
              {actions}
            </m.div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
