import React, { Suspense } from "react";
import type { Metadata } from "next";
import ListingBreadcrum from "@/components/listing/public/ListingBreadcrum";
import ListingManager from "@/components/listing/public/ListingManager";
import Faq from "@/components/ui/Faq";
import JoinCommunityBanner from "@/components/ui/JoinCommunityBanner";
import {
  buildStoreFiltersFromUrlState,
  parseListingQueryParams,
  recordToURLSearchParams,
} from "@/lib/listingUrlFilters";
import { SITE_URL, buildPublicPageMetadata } from "@/lib/seo/metadata";
import {
  fetchFaqsByPageServer,
  fetchPublicListingsServer,
} from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildFaqPageSchema,
} from "@/lib/seo/jsonLd";

export const dynamic = "force-dynamic";

type RawSearchParams = Promise<Record<string, string | string[] | undefined>>;

const CATEGORY_SEO_COPY: Record<
  string,
  { title: string; description: string; heading: string }
> = {
  Flat: {
    title: "Shared Rooms & Flatmates with Rooms Across India",
    description:
      "Browse verified shared rooms and available flatmate spaces with transparent rent, amenities, and move-in details across India.",
    heading: "Rooms & Shared Flats Available",
  },
  Flatmate: {
    title: "Find Compatible Flatmates & Roommates Across India",
    description:
      "Connect with verified flatmates and roommates looking for shared accommodation across major Indian cities.",
    heading: "Find Compatible Flatmates",
  },
  Property: {
    title: "Entire Flats, Houses & Rental Properties in India",
    description:
      "Explore verified entire flats, independent houses, and villas for rent across major Indian cities without brokerage hassles.",
    heading: "Entire Properties for Rent",
  },
  All: {
    title: "Browse Verified Rooms, Flats & Flatmates in India",
    description:
      "Explore verified rooms, shared flats, entire rental properties, and flatmate requirements with location, budget, and lifestyle filters.",
    heading: "Verified Rooms, Flats & Flatmates",
  },
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: RawSearchParams;
}): Promise<Metadata> {
  const resolved = await searchParams;
  const urlParams = recordToURLSearchParams(resolved);
  const parsed = parseListingQueryParams(urlParams);

  const hasExtraFilters = Boolean(
    parsed.location ||
    parsed.propertyType !== "all" ||
    parsed.bhk !== "all" ||
    parsed.furnishing !== "all" ||
    parsed.minBudget !== undefined ||
    parsed.maxBudget !== undefined ||
    parsed.gender !== "All" ||
    parsed.tenantPreference !== "All" ||
    parsed.availableFrom !== "flexible" ||
    parsed.occupancy !== "all" ||
    parsed.sortBy !== "relevance"
  );

  const baseCopy =
    CATEGORY_SEO_COPY[parsed.category] || CATEGORY_SEO_COPY.All;

  const title = parsed.location
    ? `${baseCopy.heading} in ${parsed.location}`
    : baseCopy.title;
  const description = parsed.location
    ? `Find ${baseCopy.heading.toLowerCase()} in ${parsed.location}. Filter by budget, furnishing, occupancy, and lifestyle preferences on Flat and Flatmate.`
    : baseCopy.description;

  const canonicalPath =
    parsed.category !== "All"
      ? `/listing?category=${encodeURIComponent(parsed.category)}`
      : "/listing";

  const metadata = buildPublicPageMetadata({
    title,
    description,
    path: canonicalPath,
    robots: hasExtraFilters
      ? { index: false, follow: true }
      : { index: true, follow: true },
  });

  if (parsed.category !== "All") {
    const canonicalFull = `${SITE_URL}${canonicalPath}`;
    return {
      ...metadata,
      alternates: { canonical: canonicalFull },
      openGraph: {
        ...metadata.openGraph,
        url: canonicalFull,
      },
    };
  }

  return metadata;
}

export default async function ListingPage({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const resolved = await searchParams;
  const urlParams = recordToURLSearchParams(resolved);
  const parsed = parseListingQueryParams(urlParams);
  const storeFilters = buildStoreFiltersFromUrlState(parsed);

  const [listingsResult, listingFaqs] = await Promise.all([
    fetchPublicListingsServer(
      {
        page: 1,
        limit: 10,
        sourceType: storeFilters.sourceType,
        postType: storeFilters.postType,
        propertyType: storeFilters.propertyType,
        bhk: storeFilters.bhk,
        furnishing: storeFilters.furnishing,
        minBudget: storeFilters.minBudget,
        maxBudget: storeFilters.maxBudget,
        userGender: storeFilters.userGender,
        genderPreference: storeFilters.genderPreference,
        tenantPreference: storeFilters.tenantPreference,
        availableFrom: storeFilters.availableFrom,
        occupancy: storeFilters.occupancy,
        sortBy: storeFilters.sortBy,
        q: parsed.location,
      },
      60
    ),
    fetchFaqsByPageServer("listing"),
  ]);

  const baseCopy =
    CATEGORY_SEO_COPY[parsed.category] || CATEGORY_SEO_COPY.All;
  const pageHeading = parsed.location
    ? `${baseCopy.heading} in ${parsed.location}`
    : baseCopy.heading;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Listing", path: "/listing" },
    ...(parsed.location ? [{ name: parsed.location }] : []),
  ]);
  const faqSchema = buildFaqPageSchema(listingFaqs);

  return (
    <main className="w-full min-h-screen pt-16 sm:pt-20">
      <JsonLd data={breadcrumbSchema} />
      {faqSchema && <JsonLd data={faqSchema} />}
      <ListingBreadcrum city={parsed.location} />
      <h1 className="sr-only">{pageHeading}</h1>
      <Suspense fallback={null}>
        <ListingManager
          initialListings={listingsResult?.listings ?? null}
          initialPagination={listingsResult?.pagination}
          initialQueryKey={urlParams.toString()}
        />
      </Suspense>
      <Faq page="listing" initialFaqs={listingFaqs} />
      <JoinCommunityBanner />
    </main>
  );
}
