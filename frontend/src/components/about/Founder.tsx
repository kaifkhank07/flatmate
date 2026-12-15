"use client";

import React from "react";
import { useAssets } from "@/data/assets";
import SectionHeading from "../utils/SectionHeading";
import { AnimatedImage } from "../animation";

export default function Founder() {
  const assets = useAssets();

  return (
    <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-0">
        {/* Left Column - Portrait Image */}
        <div className="relative w-full lg:pr-12">
          <div className="relative w-full rounded-2xl sm:rounded-3xl lg:rounded-4xl overflow-hidden shadow-lg aspect-[4/3] sm:aspect-[1.15/1]">
            <AnimatedImage
              src={assets.founder}
              alt="Founder Yogendra Raj Pachouri - Flat & Flatmate"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>

        {/* Right Column - Text Content */}
        <div className="space-y-4 sm:space-y-6">
          <div className="space-y-0">
            <SectionHeading
              title="Building Better Connections, One Home at a Time."
              className="text-[#0066F9]" />

            <p className="font-roboto-serif text-black text-base md:text-lg lg:text-xl font-medium leading-relaxed">
              Founder: Yogendra Raj Pachouri
            </p>
            <p className="font-roboto-serif text-black text-base md:text-lg lg:text-xl font-medium leading-relaxed">
              Designation: Founder, Flat & Flatmate
            </p>
          </div>

          <div className="space-y-4">
            <p className="text-black text-base md:text-lg lg:text-xl font-regular leading-relaxed">
              <span className="text-[#0066F9] font-medium">Flat & Flatmate</span> was created with a simple belief: finding accommodation should be a more organised, accessible and connected experience. Having spent over a decade in the real-estate industry, I have seen how important the right information, suitable options and meaningful connections are when finding a place to live.
            </p>

            <p className="text-black text-base md:text-lg lg:text-xl font-regular leading-relaxed">
              With Flat & Flatmate, our aim is to bring these opportunities together on one platform, making it easier for people to discover spaces, share their requirements and connect with others. We are building this platform with a long-term vision — to create a more connected accommodation marketplace and community, where finding a place and finding the right people become easier.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
