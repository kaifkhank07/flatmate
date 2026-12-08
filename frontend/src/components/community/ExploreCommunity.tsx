"use client";

import React, { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import SectionHeading from "@/components/utils/SectionHeading";
import { ViewReveal } from "@/components/animation";
import { useCityStore } from "@/store/useCityStore";
import { CityItem } from "@/types/city";

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
    </svg>
  );
}

function CommunityCard({ item }: { item: CityItem }) {
  return (
    <a
      href={item.communityLink}
      target="_blank"
      rel="noopener noreferrer"
      className="w-full h-full bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 drop-shadow-lg border border-gray-100/90 hover:-translate-y-1 transition-all duration-300 group"
    >
      <div className="space-y-4">
        {/* City & Community Info */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366]/10 border border-[#25D366]/25 flex items-center justify-center shrink-0 text-[#1DA851]">
            <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-medium text-black tracking-tight truncate">
              {item.name}
            </h3>
            <p className="text-xs sm:text-sm font-regular text-black/50 truncate">
              {item.name}
            </p>
          </div>
        </div>

        {/* Community Description */}
        <p className="text-sm sm:text-base font-regular text-black/80 leading-relaxed">
          {`Connect with verified flatmates, rooms, and shared apartments in ${item.name}.`}
        </p>
      </div>

      {/* WhatsApp Join Link Row */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs sm:text-sm font-medium text-[#1DA851] group-hover:text-[#128C7E] transition-colors">
        <span className="inline-flex items-center gap-2">
          <WhatsAppIcon className="w-4 h-4" />
          Join WhatsApp Community
        </span>
        <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </a>
  );
}

/**
 * Displays city-wise WhatsApp community groups in a responsive grid layout matching CityList.
 */
export default function ExploreCommunity() {
  const { cities, loadingCities, errorCities, fetchCities } = useCityStore();

  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  const communities = cities.filter((item) => item.communityLink);

  return (
    <section className="w-full py-12 sm:py-14 md:py-16 lg:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto space-y-6 sm:space-y-8 md:space-y-10 lg:space-y-12">
        {/* Header Bar matching CityList */}
        <ViewReveal duration={800}>
          <SectionHeading
            title="Explore Our Growing Community"
            description="Join city-wise WhatsApp communities to connect with flatmates faster."
            className="text-black max-w-3xl"
          />
        </ViewReveal>

        {/* Community Grid matching CityList */}
        <ViewReveal duration={900} startDelay={150}>
          {loadingCities ? (
            <div className="w-full grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-full h-40 xs:h-44 sm:h-56 md:h-64 lg:h-72 bg-[#F2FAFD] rounded-2xl sm:rounded-3xl animate-pulse"
                />
              ))}
            </div>
          ) : errorCities ? (
            <div className="text-center py-12 px-4 bg-[#F2FAFD] rounded-2xl sm:rounded-3xl border border-gray-100/80">
              <p className="text-gray-600 font-medium text-base mb-4">
                Unable to load cities right now.
              </p>
              <button
                type="button"
                onClick={() => fetchCities()}
                className="px-6 py-2.5 bg-brand-blue text-white rounded-full text-sm font-medium hover:bg-blue-600 transition-colors cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : communities.length > 0 ? (
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 md:gap-8 cursor-pointer">
              {communities.map((item, index) => (
                <CommunityCard key={`${item._id || item.slug}-${index}`} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 bg-[#F2FAFD] rounded-2xl sm:rounded-3xl border border-gray-100/80">
              <p className="text-gray-500 font-medium text-base">
                No communities available at the moment.
              </p>
            </div>
          )}
        </ViewReveal>
      </div>
    </section>
  );
}
