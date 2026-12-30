"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ProcessStepper } from "@/components/ui/process-stepper-line-art";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F7F8F3] dark:bg-[#161310] text-[#2D221A] dark:text-[#F5EFEB] transition-colors duration-200">
      {/* Header Chrome */}
      <header className="w-full border-b border-[#CFC6B9]/45 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 sm:py-5 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#6B5D50] dark:text-[#C2B2A3] hover:text-[#2D221A] dark:hover:text-[#F5EFEB] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2.5 no-underline group"
            aria-label="NIVARAN Home"
          >
            <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2D221A] dark:bg-[#261E18] text-[#FAF8F5] dark:text-[#F2D9BD] ring-1 ring-[#6E4F37]/30 dark:ring-[#C59648]/35">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[2px] rounded-[6px] border border-[#C59648]/45 dark:border-[#E2BA91]/40"
              />
              <span className="relative text-xs font-medium tracking-[0.06em] leading-none">
                N
              </span>
            </span>
            <span className="font-mono text-xs uppercase tracking-[0.24em] font-medium text-[#2D221A] dark:text-[#F5EFEB]">
              NIVARAN
            </span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      {/* Breathing Space Intro before Sticky Stepper */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-10 sm:pb-14 text-center space-y-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#6B5D50] dark:text-[#C2B2A3]">
          The Clinical Rhythm
        </p>
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1] text-[#2D221A] dark:text-[#F5EFEB]">
          Steady recovery, designed to hold.
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[#6B5D50] dark:text-[#C2B2A3] max-w-xl mx-auto">
          Scroll gently to walk through how NIVARAN turns an honest baseline check-in into daily rituals, forged milestones, and lasting rhythm.
        </p>
        <div className="pt-2 flex items-center justify-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#837364] dark:text-[#A8988B]">
          <span>Scroll to explore</span>
          <span aria-hidden="true">↓</span>
        </div>
      </section>

      {/* Scroll-Driven Architectural Process Stepper */}
      <ProcessStepper />

      {/* Calm Footer CTA Row */}
      <footer className="w-full border-t border-[#CFC6B9]/45 dark:border-white/10 mt-10 sm:mt-16">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-16 sm:py-24 text-center space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#6B5D50] dark:text-[#C2B2A3]">
              Ready when you are
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#2D221A] dark:text-[#F5EFEB]">
              Begin your first honest cycle.
            </h2>
            <p className="text-sm text-[#6B5D50] dark:text-[#C2B2A3] max-w-md mx-auto">
              Preview the full protocol without an account, or create a private sanctuary to track every day.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
            <Link
              href="/explore"
              className="group w-full sm:w-auto h-11 px-6 rounded-xl font-medium text-[13px] text-[#2D221A] dark:text-[#F5EFEB] bg-transparent border border-[#C9BEAE] hover:border-[#6E4F37] hover:bg-[#EFEAE1] dark:border-white/15 dark:hover:border-[#C69A70]/60 dark:hover:bg-white/5 inline-flex items-center justify-center gap-2 transition-colors no-underline"
            >
              <Compass className="w-4 h-4" strokeWidth={1.8} />
              <span>Explore as Guest</span>
            </Link>

            <Link
              href="/auth"
              className="group w-full sm:w-auto h-11 px-6 rounded-xl font-medium text-[13px] text-[#FAF8F5] bg-[#2D221A] hover:bg-[#3F3025] dark:bg-[#EFE7DC] dark:hover:bg-[#F5EFEB] dark:text-[#1C1612] inline-flex items-center justify-center gap-2 transition-colors no-underline"
            >
              <Sparkles className="w-4 h-4" strokeWidth={1.8} />
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
