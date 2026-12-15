import type { Metadata } from "next";

export const SITE_URL = "https://flatandflatmate.in";
export const SITE_NAME = "Flat and Flatmate";
export const DEFAULT_OG_IMAGE = "/assets/Images/image-01.jpg";

export function buildCanonicalUrl(path: string = "/"): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (normalizedPath === "/") {
    return `${SITE_URL}/`;
  }
  return `${SITE_URL}${normalizedPath.replace(/\/+$/, "")}`;
}

export function resolveAbsoluteUrl(url?: string): string {
  if (!url) return `${SITE_URL}${DEFAULT_OG_IMAGE}`;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function stripHtmlToText(html?: string, maxLength = 160): string {
  if (!html) return "";
  const plain = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (plain.length <= maxLength) return plain;
  const sliced = plain.slice(0, maxLength - 3);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced}...`;
}

export function buildPublicPageMetadata({
  title,
  description,
  path,
  keywords,
  image,
  robots,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  robots?: Metadata["robots"];
  type?: "website" | "article";
}): Metadata {
  const canonicalUrl = buildCanonicalUrl(path);
  const ogImageUrl = resolveAbsoluteUrl(image);

  return {
    title,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(robots ? { robots } : {}),
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type,
      locale: "en_IN",
      images: [
        {
          url: ogImageUrl,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
};
