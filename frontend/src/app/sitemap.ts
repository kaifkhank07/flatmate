import type { MetadataRoute } from "next";
import { buildCanonicalUrl } from "@/lib/seo/metadata";
import {
  fetchAllActiveCitiesForSitemap,
  fetchAllApprovedListingsForSitemap,
  fetchAllPublicBlogsForSitemap,
} from "@/lib/seo/serverApi";

export const revalidate = 3600;

function toValidDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [listings, blogs, cities] = await Promise.all([
    fetchAllApprovedListingsForSitemap(),
    fetchAllPublicBlogsForSitemap(),
    fetchAllActiveCitiesForSitemap(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: buildCanonicalUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: buildCanonicalUrl("/listing"),
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: buildCanonicalUrl("/city"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: buildCanonicalUrl("/community"),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: buildCanonicalUrl("/blog"),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: buildCanonicalUrl("/about"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: buildCanonicalUrl("/support"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: buildCanonicalUrl("/privacy-policy"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: buildCanonicalUrl("/terms-conditions"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const cityRoutes: MetadataRoute.Sitemap = cities
    .filter((city) => city.isActive !== false && Boolean(city.slug))
    .map((city) => {
      const lastModified = toValidDate(city.updatedAt || city.createdAt);
      return {
        url: buildCanonicalUrl(`/city/${city.slug}`),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
    });

  const blogRoutes: MetadataRoute.Sitemap = blogs
    .filter((blog) => blog.isActive !== false && Boolean(blog.slug))
    .map((blog) => {
      const lastModified = toValidDate(blog.updatedAt || blog.createdAt);
      return {
        url: buildCanonicalUrl(`/blog/${blog.slug}`),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    });

  const listingRoutes: MetadataRoute.Sitemap = listings
    .filter((item) => {
      const slug = item.slug || item._id;
      const status = String(item.status || "approved").toLowerCase();
      return Boolean(slug) && status === "approved";
    })
    .map((item) => {
      const slug = item.slug || item._id;
      const lastModified = toValidDate(
        item.updatedAt ||
          ("publishedAt" in item ? item.publishedAt : undefined) ||
          item.createdAt
      );
      return {
        url: buildCanonicalUrl(`/listing/${slug}`),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "daily" as const,
        priority: 0.8,
      };
    });

  return [...staticRoutes, ...cityRoutes, ...blogRoutes, ...listingRoutes];
}
