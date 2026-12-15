import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ListingManager from "@/components/listing/public/ListingManager";
import CityCommunityFloatingButton from "@/components/city/CityCommunityFloatingButton";
import Faq from "@/components/ui/Faq";
import JoinCommunityBanner from "@/components/ui/JoinCommunityBanner";
import {
  buildStoreFiltersFromUrlState,
  parseListingQueryParams,
  recordToURLSearchParams,
} from "@/lib/listingUrlFilters";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import {
  fetchFaqsByPageServer,
  fetchPublicCityBySlugServer,
  fetchPublicListingsServer,
} from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildFaqPageSchema,
} from "@/lib/seo/jsonLd";

export const dynamic = "force-dynamic";

type RouteParams = Promise<{ slug: string }> | { slug: string };
type RawSearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: RouteParams;
  searchParams: RawSearchParams;
}): Promise<Metadata> {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const city = await fetchPublicCityBySlugServer(slug);

  if (!city) {
    return {
      title: "City Not Found",
      robots: { index: false, follow: false },
    };
  }

  const urlParams = recordToURLSearchParams(resolvedSearchParams);
  const parsed = parseListingQueryParams(urlParams);
  const hasFilters = Boolean(urlParams.toString());

  const seoTitle =
    city.seo?.title?.trim() ||
    (parsed.category !== "All"
      ? `${parsed.category} Listings in ${city.name}`
      : `Rooms, Shared Flats & Flatmates in ${city.name}`);
  const seoDescription =
    city.seo?.description?.trim() ||
    `Explore verified rooms, flats for rent, and compatible flatmates in ${city.name}${city.state ? `, ${city.state}` : ""} on Flat and Flatmate.`;

  return buildPublicPageMetadata({
    title: seoTitle,
    description: seoDescription,
    path: `/city/${city.slug}`,
    keywords: city.seo?.keywords,
    image: city.image?.url,
    robots: hasFilters
      ? { index: false, follow: true }
      : { index: true, follow: true },
  });
}

export default async function CityDetailsPage({
  params,
  searchParams,
}: {
  params: RouteParams;
  searchParams: RawSearchParams;
}) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const city = await fetchPublicCityBySlugServer(slug);

  if (!city) {
    notFound();
  }

  const urlParams = recordToURLSearchParams(resolvedSearchParams);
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
        q: parsed.location || city.name,
      },
      60
    ),
    fetchFaqsByPageServer("listing"),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Cities", path: "/city" },
    { name: city.name, path: `/city/${city.slug}` },
  ]);
  const faqSchema = buildFaqPageSchema(listingFaqs);

  return (
    <main className="w-full min-h-screen pt-16 sm:pt-20">
      <JsonLd data={breadcrumbSchema} />
      {faqSchema && <JsonLd data={faqSchema} />}

      {/* Breadcrumb */}
      <section className="w-full pt-8 md:pt-12 overflow-hidden">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-16 bg-background">
          <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto flex justify-start items-center gap-2 py-4 sm:py-6 flex-wrap">
            <Link
              href="/"
              className="text-gray-900 text-sm sm:text-base font-medium hover:text-brand-blue transition-colors"
            >
              Home
            </Link>
            <span className="text-gray-500 text-sm sm:text-base font-medium">/</span>
            <Link
              href="/city"
              className="text-gray-900 text-sm sm:text-base font-medium hover:text-brand-blue transition-colors"
            >
              Cities
            </Link>
            <span className="text-gray-500 text-sm sm:text-base font-medium">/</span>
            <span className="text-gray-500 text-sm sm:text-base font-medium">
              {city.name}
            </span>
          </div>
        </div>
      </section>

      <h1 className="sr-only">
        Rooms, Shared Flats &amp; Flatmates in {city.name}
      </h1>

      {/* Same Interactive Filter Bar & Listing Grid as /listing */}
      <Suspense fallback={null}>
        <ListingManager
          key={city.slug}
          basePath={`/city/${city.slug}`}
          defaultLocation={city.name}
          initialListings={listingsResult?.listings ?? null}
          initialPagination={listingsResult?.pagination}
          initialQueryKey={urlParams.toString()}
        />
      </Suspense>

      <CityCommunityFloatingButton
        cityName={city.name}
        communityLink={city.communityLink}
      />

      <Faq page="listing" initialFaqs={listingFaqs} />
      <JoinCommunityBanner />
    </main>
  );
}
