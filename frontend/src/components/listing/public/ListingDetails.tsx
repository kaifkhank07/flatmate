"use client";

import React, { useEffect } from "react";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useListingStore } from "@/store/useListingStore";
import {
  PropertyListingItem,
  FlatmateRequirementItem,
  UnifiedListingItem,
} from "@/types/listing";
import PropertyDetails from "./details/PropertyDetails";
import FlatmateRequirementPropertyDetails from "./details/FlatmateRequirementPropertyDetails";
import FlatmateRequirementPartnerDetails from "./details/FlatmateRequirementPartnerDetails";
import RelatedListings from "./RelatedListings";

interface ListingDetailsProps {
  slug?: string;
  listingData?: any;
  initialListing?: UnifiedListingItem | null;
  initialRelatedListings?: UnifiedListingItem[];
}

export default function ListingDetails({
  slug: propSlug,
  listingData,
  initialListing,
  initialRelatedListings,
}: ListingDetailsProps) {
  const params = useParams();
  const activeSlug = propSlug || (params?.slug as string);

  const {
    selectedListing,
    loadingDetails,
    fetchListingBySlug,
    options,
    fetchListingOptions,
  } = useListingStore();

  const matchesInitial = Boolean(
    initialListing &&
      activeSlug &&
      (initialListing.slug === activeSlug || initialListing._id === activeSlug)
  );

  useEffect(() => {
    if (!activeSlug) return;
    if (matchesInitial && initialListing) {
      useListingStore.setState({
        selectedListing: initialListing,
        loadingDetails: false,
        error: null,
      });
      return;
    }
    fetchListingBySlug(activeSlug);
  }, [activeSlug, fetchListingBySlug, matchesInitial, initialListing]);

  useEffect(() => {
    if (options.amenities.length === 0 || options.lifestylePreferences.length === 0) {
      fetchListingOptions();
    }
  }, [fetchListingOptions, options.amenities.length, options.lifestylePreferences.length]);

  const activeListing =
    selectedListing &&
    (selectedListing.slug === activeSlug || selectedListing._id === activeSlug)
      ? selectedListing
      : matchesInitial
        ? initialListing
        : selectedListing;

  if (loadingDetails && !activeListing) {
    return (
      <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto rounded-[32px] sm:rounded-[40px] border border-gray-200 p-12 flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="w-10 h-10 text-[#0066FF] animate-spin mb-3" />
          <p className="text-gray-500 font-medium text-sm">Loading listing details...</p>
        </div>
      </section>
    );
  }

  if (!activeListing) {
    if (listingData) {
      return <PropertyDetails listing={{} as PropertyListingItem} slug={activeSlug} listingData={listingData} />;
    }

    return (
      <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto rounded-[32px] sm:rounded-[40px] border border-gray-200 p-12 flex flex-col items-center justify-center min-h-[400px] text-center">
          <p className="text-gray-500 font-medium text-base mb-2">Listing not found or unavailable.</p>
        </div>
      </section>
    );
  }

  const renderDetails = () => {
    // 1. Property listing — sourceType: "property"
    if (activeListing.sourceType === "property") {
      return (
        <PropertyDetails
          listing={activeListing as PropertyListingItem}
          slug={activeSlug}
          listingData={listingData}
        />
      );
    }

    // 2 & 3. Flatmate Requirement listings — sourceType: "flatmate_requirement"
    if (activeListing.sourceType === "flatmate_requirement") {
      const flatmateListing = activeListing as FlatmateRequirementItem;

      if (flatmateListing.postType === "partner") {
        return (
          <FlatmateRequirementPartnerDetails
            listing={flatmateListing}
            slug={activeSlug}
            listingData={listingData}
          />
        );
      }

      return (
        <FlatmateRequirementPropertyDetails
          listing={flatmateListing}
          slug={activeSlug}
          listingData={listingData}
        />
      );
    }

    return (
      <PropertyDetails
        listing={activeListing as PropertyListingItem}
        slug={activeSlug}
        listingData={listingData}
      />
    );
  };

  return (
    <>
      {renderDetails()}
      {activeListing?._id && (
        <RelatedListings
          listingId={activeListing._id}
          initialListings={initialRelatedListings}
        />
      )}
    </>
  );
}
