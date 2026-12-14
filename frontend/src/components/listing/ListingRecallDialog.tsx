"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Home, X } from "lucide-react";
import { useListingRecall } from "@/hooks/useListingRecall";

interface LenisInstance {
  stop?: () => void;
  start?: () => void;
}

export default function ListingRecallDialog() {
  const { isOpen, dismiss, navigateToAction } = useListingRecall();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const lenis = (window as unknown as { lenis?: LenisInstance }).lenis;
    lenis?.stop?.();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismiss();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      lenis?.start?.();
    };
  }, [isOpen, dismiss]);

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-recall-title"
      data-lenis-prevent
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-gray-100 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#F2FAFD] border border-[#D1E4F5] text-[#0066F9] flex items-center justify-center shadow-xs">
          <Home className="w-7 h-7" />
        </div>

        <h2
          id="listing-recall-title"
          className="font-roboto-serif text-xl sm:text-2xl font-medium text-gray-900 tracking-tight mb-2.5"
        >
          Have a Room or Looking for One?
        </h2>

        <p className="text-sm sm:text-base text-gray-600 leading-relaxed mb-6">
          Whether you want to rent out your property or find your next room, get started today.
        </p>

        <button
          type="button"
          onClick={navigateToAction}
          className="w-full py-3.5 px-6 rounded-full bg-[#0066F9] hover:bg-[#0052C7] text-white text-sm sm:text-base font-medium transition-all shadow-md hover:shadow-lg active:scale-[0.99] inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Get Started</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}
