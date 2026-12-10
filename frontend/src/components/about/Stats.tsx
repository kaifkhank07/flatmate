'use client';

import React from "react";
import { useStatsData } from "@/data/stats";
import SectionHeading from "../utils/SectionHeading";
import NumberRoller from "@/components/animation/NumberRoller";

export default function Stats() {
    const stats = useStatsData();

    return (
        <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 bg-accent overflow-hidden">
            <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-12">
                {/* Left Content */}
                <div className="flex flex-col justify-start">
                    <SectionHeading
                        title="Where better spaces meet better connections."
                        description="Finding accommodation is easier when the right opportunities and the right people come together. That's what Flat & Flatmate is built around."
                        className="text-white max-w-lg"
                    />
                </div>

                {/* Right Stats */}
                <div className="space-y-12 lg:space-y-20">
                    {stats.map((item, index) => (
                        <div key={index}>
                            <div className="w-full lg:max-w-2xl lg:ml-auto">
                                <h3 className="font-roboto-serif text-white text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight">
                                    {item.title}
                                </h3>

                                <p className="text-white/75 text-sm sm:text-base mt-3 leading-relaxed">
                                    {item.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}


{/* Right Stats */ }
{/* <div className="space-y-12 lg:space-y-24">
    {stats.map((item, index) => (
        <div
            key={index}
            className="grid grid-cols-[minmax(180px,auto)_1fr] gap-12 lg:gap-x-16 items-start"
        >
            <div className="flex-shrink-0">
                <NumberRoller
                    value={item.value}
                    suffix={item.suffix}
                    className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-medium text-white -tracking-[0.03em]"
                />
            </div>

            <div className="max-w-sm lg:ml-auto">
                <p className="text-white text-xs sm:text-sm md:text-base text-text-light mt-2 md:mt-4 font-regular opacity-90">
                    {item.description}
                </p>
            </div>
        </div>
    ))}
</div> */}