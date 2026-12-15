import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ListingBreadcrum from "@/components/listing/public/ListingBreadcrum";
import ListingDetails from "@/components/listing/public/ListingDetails";
import {
  buildPublicPageMetadata,
  resolveAbsoluteUrl,
  stripHtmlToText,
} from "@/lib/seo/metadata";
import {
  fetchPublicListingBySlugServer,
  fetchRelatedListingsServer,
} from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildListingSchema,
} from "@/lib/seo/jsonLd";
import type { LocationItem } from "@/types/listing";

export const revalidate = 120;

type RouteParams = Promise<{ slug: string }> | { slug: string };

function extractListingLocationParts(listing: {
  location?: LocationItem | string;
}): { city?: string; formattedAddress?: string } {
  if (!listing.location) return {};
  if (typeof listing.location === "string") {
    return { city: listing.location, formattedAddress: listing.location };
  }
  return {
    city: listing.location.address?.city || listing.location.city,
    formattedAddress:
      listing.location.formattedAddress ||
      listing.location.city ||
      listing.location.name,
  };
}

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await fetchPublicListingBySlugServer(slug);

  if (!listing) {
    return {
      title: "Listing Not Found",
      robots: { index: false, follow: false },
    };
  }

  const { city, formattedAddress } = extractListingLocationParts(listing);
  const rentText =
    typeof listing.rent === "number" && listing.rent > 0
      ? `Rs ${listing.rent.toLocaleString("en-IN")}/month`
      : undefined;

  const titleParts = [listing.title, city].filter(Boolean);
  const seoTitle = titleParts.join(" - ");

  const rawDesc = stripHtmlToText(listing.description, 120);
  const summaryPrefix = [
    listing.sourceType === "property"
      ? "Rental Property"
      : "Flatmate Requirement",
    formattedAddress,
    rentText,
  ]
    .filter(Boolean)
    .join(" | ");

  const seoDescription =
    rawDesc ||
    `${summaryPrefix} - Explore verified listing details and connect directly on Flat and Flatmate.`;

  const firstImg =
    Array.isArray(listing.images) && listing.images.length > 0
      ? typeof listing.images[0] === "string"
        ? listing.images[0]
        : listing.images[0]?.url
      : undefined;

  return buildPublicPageMetadata({
    title: seoTitle,
    description: seoDescription,
    path: `/listing/${listing.slug || slug}`,
    image: firstImg ? resolveAbsoluteUrl(firstImg) : undefined,
  });
}

export default async function ListingDetailsPage({
  params,
}: {
  params: RouteParams;
}) {
  const { slug } = await params;
  const listing = await fetchPublicListingBySlugServer(slug);

  if (!listing) {
    notFound();
  }

  const relatedListings = listing._id
    ? await fetchRelatedListingsServer(listing._id, 6)
    : [];

  const { city } = extractListingLocationParts(listing);
  const canonicalSlug = listing.slug || slug;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Listing", path: "/listing" },
    ...(city
      ? [{ name: city, path: `/listing?location=${encodeURIComponent(city)}` }]
      : []),
    { name: listing.title, path: `/listing/${canonicalSlug}` },
  ]);

  const listingSchema = buildListingSchema(listing);

  return (
    <main className="w-full min-h-screen pt-16 sm:pt-20">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={listingSchema} />
      <Suspense fallback={null}>
        <ListingBreadcrum
          city={city}
          title={listing.title}
          slug={canonicalSlug}
        />
      </Suspense>
      <ListingDetails
        slug={canonicalSlug}
        initialListing={listing}
        initialRelatedListings={relatedListings}
      />
    </main>
  );
}
