"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import SectionHeading from "../utils/SectionHeading";
import { ViewReveal } from "../animation";
import { useCityStore } from "@/store/useCityStore";
import { CityItem } from "@/types/city";

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
    </svg>
  );
}


function CityCard({ item }: { item: CityItem }) {
  return (
    <Link
      href={item.communityLink || "#"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Join ${item.name} WhatsApp community`}
      className="group relative block w-full h-40 xs:h-44 sm:h-56 md:h-64 lg:h-72 rounded-2xl sm:rounded-3xl overflow-hidden shadow-md hover:-translate-y-1 transition-all duration-300"
    >
      {/* City Image */}
      <Image
        src={item.image?.url || "/assets/Images/cities/mumbai.png"}
        alt={`${item.name} flatmate community`}
        fill
        className="object-cover transition-transform duration-500 group-hover:scale-105"
        sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 33vw, 20vw"
      />

      {/* Dark Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

      {/* Content */}
      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 md:p-5 text-white">
        <h2 className="font-roboto-serif text-base sm:text-lg md:text-xl tracking-tight">
          {item.name}
        </h2>

        {/* WhatsApp Join Link */}
        <div className="flex items-center justify-between gap-2 mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-white/30 text-xs sm:text-sm font-medium text-white group-hover:text-[#25D366] transition-colors">
          <span className="inline-flex items-center gap-2 min-w-0">
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">Join Community</span>
          </span>

          <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </Link>
  );
}

interface CityCommunityListProps {
  initialCities?: CityItem[] | null;
}

export default function CityCommunityList({ initialCities }: CityCommunityListProps) {
  const { cities, loadingCities, errorCities, fetchCities } = useCityStore();
  const hasInitialData = Array.isArray(initialCities);

  useEffect(() => {
    if (hasInitialData) {
      useCityStore.setState({
        cities: initialCities,
        loadingCities: false,
        errorCities: null,
      });
      return;
    }
    fetchCities();
  }, [fetchCities, hasInitialData, initialCities]);

  const effectiveCities = cities.length > 0 ? cities : initialCities ?? [];
  const communities = effectiveCities.filter((item) => item.communityLink);

  return (
    <section className="w-full py-12 sm:py-14 md:py-16 lg:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto space-y-6 sm:space-y-8 md:space-y-10 lg:space-y-12">
        {/* Header Bar */}
        <ViewReveal duration={800}>
          <SectionHeading
            as="h1"
            title="Explore Our Growing Community"
            description="Join city-wise WhatsApp communities to connect with flatmates faster."
            className="text-black max-w-3xl"
          />
        </ViewReveal>

        {/* City Grid / Loading / Error / Empty */}
        <ViewReveal duration={900} startDelay={150}>
          {loadingCities ? (
            <div className="w-full grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 md:gap-8">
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
            <div className="w-full grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 md:gap-8 cursor-pointer">
              {communities.map((item, index) => (
                <CityCard key={`${item._id || item.slug}-${index}`} item={item} />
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
