"use client";

import React from "react";
import { useAssets } from "@/data/assets";
import SectionHeading from "../utils/SectionHeading";
import { AnimatedImage } from "../animation";

export default function OurStory() {
  const assets = useAssets();

  return (
    <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto">
        <div className="space-y-4 sm:space-y-6">
          <SectionHeading title="Our Story" className="text-black lg:text-center" />

          <div className="space-y-4">
            <p className="text-black text-base md:text-lg lg:text-xl font-regular leading-relaxed lg:text-center">
              Finding the right place to live is about more than four walls. It is about finding a space that fits your lifestyle, an arrangement that works for you and people you feel comfortable sharing it with. Yet, navigating accommodation options can often be complicated, time-consuming and overwhelming.
            </p>

            <p className="text-black text-base md:text-lg lg:text-xl font-regular leading-relaxed lg:text-center">
              With over a decade of experience in the real-estate landscape, we understood the need for a more organised and accessible way to discover accommodation. That understanding inspired Flat & Flatmate - a platform built to bring property listings and individual requirements together. Whether you are looking for a room, an entire flat, a compatible flatmate or someone to share your available space with, we make it easier to explore opportunities and connect directly. Our vision is simple: make finding a place and finding the right people a more seamless experience.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
