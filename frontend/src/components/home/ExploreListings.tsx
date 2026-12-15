"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bike, Check } from "lucide-react";

import SectionHeading from "../utils/SectionHeading";
import ArrowLink from "../utils/ArrowLink";
import { useListingStore } from "@/store/useListingStore";

import {
  UnifiedListingItem,
  PropertyListingItem,
  FlatmateRequirementItem,
  LocationItem,
} from "@/types/listing";

interface ExploreListingCardItem {
  id: string;
  title: string;
  slug: string;
  location: string;
  price: string;
  details: string;
  isVerified: boolean;
  parkingAvailable: boolean;
  image: string;
}

/**
 * Convert unified listing data into the format
 * required by the Explore Listings card.
 */
function mapUnifiedToExploreCard(
  item: UnifiedListingItem
): ExploreListingCardItem {
  const id =
    item._id ||
    (item as any).id ||
    item.slug ||
    `listing-${item.sourceType}`;

  const title = item.title || "Listing";
  const slug = item.slug || "";

  // -----------------------------
  // Location
  // -----------------------------

  let location = "Location N/A";

  if (item.location) {
    if (typeof item.location === "object") {
      const loc = item.location as LocationItem;

      const parts = [
        loc.formattedAddress,
        loc.city,
        loc.state,
      ].filter(Boolean);

      if (parts.length > 0) {
        location = parts.join(", ");
      }
    } else if (typeof item.location === "string") {
      location = item.location;
    }
  }

  // -----------------------------
  // Image
  // -----------------------------

  let image = "/assets/Images/property-01.png";

  if (
    item.images &&
    Array.isArray(item.images) &&
    item.images.length > 0 &&
    item.images[0]?.url
  ) {
    image = item.images[0].url;
  }

  // -----------------------------
  // Property
  // -----------------------------

  if (item.sourceType === "property") {
    const property = item as PropertyListingItem;

    const price =
      typeof property.rent === "number" && property.rent > 0
        ? `₹ ${property.rent.toLocaleString("en-IN")} / month`
        : "Contact Owner";

    const detailParts: string[] = [];
    const pType = property.propertyType || property.listingType;

    if (pType) {
      if (typeof pType === "object") {
        const catStr = ((pType as any).category || (pType as any).type || "").replace(/_/g, " ");
        detailParts.push(
          catStr.replace(/\b\w/g, (char: string) => char.toUpperCase())
        );
      } else {
        detailParts.push(
          String(pType)
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char: string) => char.toUpperCase())
        );
      }
    }

    if (property.area) {
      const areaVal = typeof property.area === "object" ? (property.area as any).value : property.area;
      if (areaVal) detailParts.push(`${areaVal} sqft`);
    }

    if (property.furnishing) {
      detailParts.push(
        property.furnishing
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase())
      );
    }

    const details =
      detailParts.length > 0
        ? detailParts.join(" | ")
        : "Property Listing";

    const isVerified = Boolean((property.userId || property.ownerId)?.profileVerified);

    const parkingAvailable = Boolean(
      typeof property.parking === "boolean" ? property.parking : property.parking?.available
    );

    return {
      id,
      title,
      slug,
      location,
      price,
      details,
      isVerified,
      parkingAvailable,
      image,
    };
  }

  // -----------------------------
  // Flatmate Requirement
  // -----------------------------

  const requirement = item as FlatmateRequirementItem;

  const reqRent = requirement.rent ?? (requirement as any).budget;
  const price =
    typeof reqRent === "number" && reqRent > 0
      ? `₹ ${reqRent.toLocaleString("en-IN")} / month`
      : "Flexible";

  const detailParts: string[] = [];

  if (
    requirement.propertyType &&
    (requirement.propertyType as string) !== "all"
  ) {
    detailParts.push(
      requirement.propertyType
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    );
  } else if (
    requirement.postType &&
    requirement.postType !== "all"
  ) {
    detailParts.push(
      requirement.postType
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    );
  } else {
    detailParts.push("Flatmate");
  }

  if (
    requirement.genderPreference &&
    requirement.genderPreference !== "any" &&
    requirement.genderPreference !== "all"
  ) {
    detailParts.push(
      `${requirement.genderPreference
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())} Preferred`
    );
  }

  if (
    requirement.occupationPreference &&
    requirement.occupationPreference !== "any" &&
    requirement.occupationPreference !== "all"
  ) {
    detailParts.push(
      requirement.occupationPreference
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    );
  }

  const details =
    detailParts.length > 0
      ? detailParts.join(" | ")
      : "Flatmate Requirement";

  const isVerified = Boolean(
    requirement.userId?.profileVerified
  );

  const parkingAvailable = Boolean(
    requirement.parking ??
    ((requirement.userPreferences && requirement.userPreferences.length > 0) ||
      ((requirement as any).lifestylePreferences && (requirement as any).lifestylePreferences.length > 0))
  );

  return {
    id,
    title,
    slug,
    location,
    price,
    details,
    isVerified,
    parkingAvailable,
    image,
  };
}

/**
 * Listing Card
 */
function ListingCard({
  item,
  isClone = false,
}: {
  item: ExploreListingCardItem;
  isClone?: boolean;
}) {
  const router = useRouter();
  const cardClass =
    "group hover:-translate-y-1 transition-all duration-300 overflow-hidden shrink-0 w-[320px] sm:w-[360px] md:w-[380px] lg:w-[400px] h-[490px] sm:h-[530px] md:h-[540px] bg-[#F2FAFD] rounded-2xl sm:rounded-3xl border border-gray-100/80 shadow-md flex flex-col justify-between";

  const innerContent = (
    <>
      {/* Image */}
      <div className="relative h-56 sm:h-64 w-full shrink-0">
        <div className="relative w-full h-full overflow-hidden rounded-t-2xl sm:rounded-t-3xl">
          <Image
            src={item.image}
            alt={item.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 320px, 400px"
          />
        </div>

        {/* Verified Badge */}
        {/* {item.isVerified && ( */}
        <span className="absolute -bottom-4 left-4 z-20 bg-brand-blue text-white text-sm sm:text-base font-medium px-4 py-1.5 rounded-full shadow-md flex items-center gap-1.5 whitespace-nowrap">
          Verified
          <Check size={16} strokeWidth={3} />
        </span>
        {/* )} */}
      </div>

      {/* Content */}
      <div className="p-5 sm:p-6 flex flex-col justify-between flex-1 min-h-0">
        <div className="space-y-1.5 sm:space-y-2">
          {/* Title: Maximum 1 line */}
          {isClone ? (
            <p className="text-black text-sm sm:text-base md:text-lg font-medium tracking-tight uppercase line-clamp-1">
              {item.title}
            </p>
          ) : (
            <h3 className="text-black text-sm sm:text-base md:text-lg font-medium tracking-tight uppercase line-clamp-1">
              {item.title}
            </h3>
          )}

          {/* Location: Maximum 2 lines with min-height for uniform alignment */}
          <p className="text-black text-sm sm:text-base md:text-lg font-medium tracking-tight line-clamp-2 leading-snug min-h-[2.5rem] sm:min-h-[2.75rem] md:min-h-[3rem]">
            Location:{" "}
            <span className="text-black/80 font-regular">
              {item.location}
            </span>
          </p>

          {/* Price: Maximum 1 line */}
          <p className="text-black text-sm sm:text-base md:text-lg font-medium tracking-tight line-clamp-1 leading-snug">
            Price:{" "}
            <span className="text-black/80 font-regular">
              {item.price}
            </span>
          </p>

          {/* Details: Maximum 2 lines with min-height for uniform alignment */}
          <p className="text-black text-sm sm:text-base md:text-lg font-medium tracking-tight line-clamp-2 leading-snug min-h-[2.5rem] sm:min-h-[2.75rem] md:min-h-[3rem]">
            Details:{" "}
            <span className="text-black/80 font-regular">
              {item.details}
            </span>
          </p>
        </div>

        {/* Parking button aligned at bottom, maintaining consistent layout when not present */}
        <div className="mt-auto pt-3 min-h-[44px] sm:min-h-[48px] flex items-center">

          <div className="bg-brand-blue text-white text-sm sm:text-base md:text-lg font-regular px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center justify-center gap-1.5 w-fit shadow-sm">
            <Bike size={20} className="shrink-0" />
            <span>{item.parkingAvailable ? "Parking Available" : "Parking Not Available"}</span>
          </div>

        </div>
      </div>
    </>
  );

  if (isClone) {
    return (
      <div
        aria-hidden="true"
        onClick={() => router.push(`/listing/${item.slug}`)}
        className={`${cardClass} cursor-pointer`}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <Link href={`/listing/${item.slug}`} className={cardClass}>
      {innerContent}
    </Link>
  );
}

interface ExploreListingsProps {
  initialListings?: UnifiedListingItem[] | null;
}

export default function ExploreListings({ initialListings }: ExploreListingsProps) {
  const {
    latestListings,
    loadingLatestListings,
    latestListingsError,
    fetchLatestListings,
  } = useListingStore();

  const hasInitialData = Array.isArray(initialListings);

  useEffect(() => {
    if (hasInitialData) {
      useListingStore.setState({
        latestListings: initialListings,
        loadingLatestListings: false,
        latestListingsError: null,
      });
      return;
    }
    fetchLatestListings();
  }, [fetchLatestListings, hasInitialData, initialListings]);

  /**
   * Backend already returns 12 latest listings.
   * Slice again as a defensive frontend safeguard.
   */
  const effectiveListings =
    latestListings.length > 0 ? latestListings : initialListings ?? [];
  const displayListings = effectiveListings.slice(0, 12);

  /**
   * Duplicate the listings so the marquee can
   * continuously loop just like ExploreCities.
   */
  const trackListings = displayListings.length
    ? [...displayListings, ...displayListings]
    : [];



  return (
    <section className="w-full py-16 md:py-20 overflow-hidden">
      {/* Header */}
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto px-4 sm:px-6 lg:px-16 space-y-6 sm:space-y-10 md:space-y-12">
        <div className="flex flex-col sm:flex-row items-end justify-between gap-4">
          <SectionHeading
            title="Explore Entire Properties"
            description="Discover Verified Listings Near You."
          />

          <ArrowLink
            text="View All Listings"
            href="/listing?category=Property"
            className="hidden sm:inline-flex text-black text-xs sm:text-sm font-medium px-6 py-2.5 bg-transparent hover:bg-brand-blue/5 transition-all cursor-pointer whitespace-nowrap rounded-full border-2 border-brand-blue"
          />
        </div>
      </div>

      {/* Listings */}
      <div className="relative w-full overflow-hidden mt-8 sm:mt-10 py-2">
        {/* Loading */}
        {loadingLatestListings && (
          <div className="flex gap-6 sm:gap-8 px-4 sm:px-6 lg:px-16">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="shrink-0 w-[320px] sm:w-[360px] md:w-[380px] lg:w-[400px] h-[490px] sm:h-[530px] md:h-[540px] bg-[#F2FAFD] rounded-2xl sm:rounded-3xl animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Error */}
        {!loadingLatestListings && latestListingsError && (
          <div className="max-w-8xl 3xl:max-w-[1450px] mx-auto px-4 sm:px-6 lg:px-16">
            <div className="text-center py-12 px-4 bg-[#F2FAFD] rounded-2xl sm:rounded-3xl border border-gray-100/80">
              <p className="text-gray-600 font-medium text-base mb-4">
                Unable to load latest listings right now.
              </p>

              <button
                type="button"
                onClick={fetchLatestListings}
                className="px-6 py-2.5 bg-brand-blue text-white rounded-full text-sm font-medium hover:bg-blue-600 transition-colors cursor-pointer"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Empty */}
        {!loadingLatestListings &&
          !latestListingsError &&
          displayListings.length === 0 && (
            <div className="max-w-8xl 3xl:max-w-[1450px] mx-auto px-4 sm:px-6 lg:px-16">
              <div className="text-center py-12 px-4 bg-[#F2FAFD] rounded-2xl sm:rounded-3xl border border-gray-100/80">
                <p className="text-gray-500 font-medium text-base">
                  No listings available at the moment.
                </p>
              </div>
            </div>
          )}

        {/* Marquee */}
        {!loadingLatestListings &&
          !latestListingsError &&
          displayListings.length > 0 && (
            <>
              {/* Left Fade */}
              <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-28 md:w-36 z-10 bg-gradient-to-r from-white/50 to-transparent" />

              {/* Right Fade */}
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-28 md:w-36 z-10 bg-gradient-to-l from-white/50 to-transparent" />

              <div className="animate-marquee-listings flex items-center gap-6 sm:gap-8 cursor-pointer">
                {trackListings.map((item, index) => {
                  const cardData = mapUnifiedToExploreCard(item);

                  return (
                    <ListingCard
                      key={`${cardData.id}-${index}`}
                      item={cardData}
                      isClone={index >= displayListings.length}
                    />
                  );
                })}
              </div>
            </>
          )}
      </div>

      {/* Mobile View All */}
      <div className="mt-8 px-4 sm:hidden">
        <ArrowLink
          text="View All Listings"
          href="/listing?category=Property"
          className="flex sm:hidden w-fit mx-auto text-black text-xs sm:text-sm font-medium px-6 py-2.5 bg-transparent hover:bg-brand-blue/5 transition-all cursor-pointer whitespace-nowrap rounded-full border-2 border-brand-blue"
        />
      </div>

      {/* Marquee Animation */}
      <style>{`
        @keyframes marqueeListings {
          0% {
            transform: translateX(0%);
          }

          100% {
            transform: translateX(-50%);
          }
        }

        .animate-marquee-listings {
          display: flex;
          width: max-content;
          animation: marqueeListings 35s linear infinite;
          will-change: transform;
        }

        .animate-marquee-listings:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
}
