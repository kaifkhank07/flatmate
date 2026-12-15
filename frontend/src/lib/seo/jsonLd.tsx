import React from "react";
import type { BlogItem } from "@/types/blog";
import type {
  FlatmateRequirementItem,
  LocationItem,
  PropertyListingItem,
  UnifiedListingItem,
} from "@/types/listing";
import { INFO_DATA } from "@/data/info";
import {
  SITE_NAME,
  SITE_URL,
  buildCanonicalUrl,
  resolveAbsoluteUrl,
  stripHtmlToText,
} from "./metadata";

export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  const serialized = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}

export function buildOrganizationSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: resolveAbsoluteUrl("/assets/Images/logo.png"),
    email: INFO_DATA.email,
    sameAs: INFO_DATA.social.map((item) => item.url).filter(Boolean),
  };
}

export function buildWebsiteSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/listing?location={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbSchema(
  items: { name: string; path?: string }[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: buildCanonicalUrl(item.path) } : {}),
    })),
  };
}

export function buildFaqPageSchema(
  faqs: Array<{ question: string; answer: string }>
): Record<string, unknown> | null {
  const validFaqs = faqs.filter(
    (faq) => faq.question?.trim() && faq.answer?.trim()
  );

  if (validFaqs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validFaqs.map((faq) => ({
      "@type": "Question",
      name: faq.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: stripHtmlToText(faq.answer, 1000) || faq.answer.trim(),
      },
    })),
  };
}

export function buildBlogPostingSchema(blog: BlogItem): Record<string, unknown> {
  const url = buildCanonicalUrl(`/blog/${blog.slug}`);
  const description =
    blog.seo?.description?.trim() || stripHtmlToText(blog.content, 160);
  const imageUrl = resolveAbsoluteUrl(blog.image?.url);
  const categoryName =
    typeof blog.categoryId === "object" ? blog.categoryId?.name : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    description,
    image: [imageUrl],
    datePublished: blog.createdAt,
    dateModified: blog.updatedAt || blog.createdAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: {
      "@type": "Organization",
      name: SITE_NAME,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: resolveAbsoluteUrl("/assets/Images/logo.png"),
      },
    },
    ...(categoryName ? { articleSection: categoryName } : {}),
    ...(blog.seo?.keywords?.length
      ? { keywords: blog.seo.keywords.join(", ") }
      : {}),
  };
}

export function buildListingSchema(
  listing: UnifiedListingItem
): Record<string, unknown> {
  const slug = listing.slug || listing._id;
  const url = buildCanonicalUrl(`/listing/${slug}`);
  const description = stripHtmlToText(listing.description, 220);

  const images =
    Array.isArray(listing.images) && listing.images.length > 0
      ? listing.images
          .map((img) => resolveAbsoluteUrl(typeof img === "string" ? img : img.url))
          .filter(Boolean)
      : [resolveAbsoluteUrl("/assets/Images/property-01.png")];

  const loc =
    typeof listing.location === "object" && listing.location
      ? (listing.location as LocationItem & {
          latitude?: number;
          longitude?: number;
          postalCode?: string;
        })
      : undefined;

  const city = loc?.address?.city || loc?.city;
  const state = loc?.address?.state || loc?.state;
  const postalCode = loc?.postalCode;
  const streetAddress = loc?.formattedAddress || loc?.name;

  const address =
    streetAddress || city || state
      ? {
          "@type": "PostalAddress",
          ...(streetAddress ? { streetAddress } : {}),
          ...(city ? { addressLocality: city } : {}),
          ...(state ? { addressRegion: state } : {}),
          ...(postalCode ? { postalCode } : {}),
          addressCountry: "IN",
        }
      : undefined;

  const lat = loc?.geometry?.location?.lat ?? loc?.latitude;
  const lng = loc?.geometry?.location?.lng ?? loc?.longitude;
  const geo =
    typeof lat === "number" && typeof lng === "number"
      ? {
          "@type": "GeoCoordinates",
          latitude: lat,
          longitude: lng,
        }
      : undefined;

  const isProperty = listing.sourceType === "property";
  const rent =
    typeof listing.rent === "number" && listing.rent > 0
      ? listing.rent
      : undefined;

  if (isProperty) {
    const property = listing as PropertyListingItem;
    return {
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: property.title,
      ...(description ? { description } : {}),
      url,
      image: images,
      ...(property.publishedAt || property.createdAt
        ? { datePosted: property.publishedAt || property.createdAt }
        : {}),
      ...(address || geo
        ? {
            about: {
              "@type": "Residence",
              name: property.title,
              ...(address ? { address } : {}),
              ...(geo ? { geo } : {}),
            },
          }
        : {}),
      ...(rent
        ? {
            offers: {
              "@type": "Offer",
              price: rent,
              priceCurrency: "INR",
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: rent,
                priceCurrency: "INR",
                unitCode: "MON",
              },
            },
          }
        : {}),
    };
  }

  const flatmate = listing as FlatmateRequirementItem;
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: flatmate.title,
    ...(description ? { description } : {}),
    url,
    image: images,
    ...(flatmate.createdAt ? { datePosted: flatmate.createdAt } : {}),
    ...(address || geo
      ? {
          about: {
            "@type": "Residence",
            name: flatmate.title,
            ...(address ? { address } : {}),
            ...(geo ? { geo } : {}),
          },
        }
      : {}),
    ...(rent
      ? {
          offers: {
            "@type": "Offer",
            price: rent,
            priceCurrency: "INR",
          },
        }
      : {}),
  };
}
