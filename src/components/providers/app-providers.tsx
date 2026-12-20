"use client";

import * as React from "react";
import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "sonner";

import { ThemeProvider } from "@/components/providers/theme-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <LazyMotion features={domAnimation}>
          <MotionConfig reducedMotion="user">
            {children}
            <Toaster richColors closeButton position="top-right" />
          </MotionConfig>
        </LazyMotion>
      </ThemeProvider>
    </SessionProvider>
  );
}
