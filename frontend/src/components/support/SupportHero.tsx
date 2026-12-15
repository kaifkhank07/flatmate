"use client";

import React from "react";
import ViewReveal from "@/components/animation/ViewReveal";
import SectionHeading from "../utils/SectionHeading";
import SupportContactSection from "./SupportContactSection";

export default function SupportHero() {
  return (
    <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto space-y-6 sm:space-y-10 md:space-y-12">
        <ViewReveal duration={800}>
          {/* Header Top Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-12">
            {/* Left Title */}
            <SectionHeading
              as="h1"
              heading="Contact Us"
              title="We’re here, when you need us."
              className="text-black uppercase max-w-xl"
            />

            {/* Right Subtitle */}
            <p className="text-black text-sm sm:text-base md:text-lg lg:text-xl font-regular leading-relaxed max-w-md lg:max-w-lg md:text-right">
              Whether it&apos;s a question about your account, assistance with a
              listing or feedback about your experience, we&apos;re always open
              to help.
            </p>
          </div>
        </ViewReveal>

        <SupportContactSection />
      </div>
    </section>
  );
}
