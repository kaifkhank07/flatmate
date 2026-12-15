import type { FAQPage, PublicFAQItem } from "@/lib/apiServices";
import type { BlogItem } from "@/types/blog";
import type { CityItem } from "@/types/city";
import type {
  ApiResponse,
  FlatmateRequirementItem,
  GetListingsResponseData,
  PaginationInfo,
  PropertyListingItem,
  UnifiedListingItem,
} from "@/types/listing";

function getServerApiBaseUrl(): string {
  const envUrl =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000";
  return `${envUrl.replace(/\/+$/, "").replace(/\/api$/, "")}/api`;
}

async function fetchServerJson<T>(
  path: string,
  revalidate: number = 120
): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${getServerApiBaseUrl()}${path}`, {
      next: { revalidate },
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }

    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "" && value !== "all") {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export interface ServerListingsResult {
  listings: UnifiedListingItem[];
  pagination: PaginationInfo;
}

export async function fetchPublicListingsServer(
  params: Record<string, string | number | boolean | undefined> = {},
  revalidate: number = 60
): Promise<ServerListingsResult | null> {
  const query = buildQuery({
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    sortBy: params.sortBy ?? "relevance",
    order: params.order ?? "desc",
    ...params,
  });

  const payload = await fetchServerJson<ApiResponse<GetListingsResponseData>>(
    `/listings${query}`,
    revalidate
  );

  if (!payload?.success || !payload.data) {
    return null;
  }

  return {
    listings: payload.data.listings || [],
    pagination: payload.data.pagination,
  };
}

export async function fetchLatestPropertiesServer(
  limit: number = 12
): Promise<UnifiedListingItem[] | null> {
  const result = await fetchPublicListingsServer(
    {
      page: 1,
      limit,
      sourceType: "property",
      sortBy: "createdAt",
      order: "desc",
    },
    120
  );

  return result ? result.listings : null;
}

export async function fetchPublicListingBySlugServer(
  slug: string
): Promise<UnifiedListingItem | null> {
  const trimmed = slug?.trim();
  if (!trimmed) return null;

  const encoded = encodeURIComponent(trimmed);
  const unified = await fetchServerJson<ApiResponse<UnifiedListingItem>>(
    `/listings/slug/${encoded}`,
    120
  );

  if (unified?.success && unified.data) {
    const status = String(unified.data.status || "").toLowerCase();
    return status === "approved" ? unified.data : null;
  }

  const prop = await fetchServerJson<ApiResponse<PropertyListingItem>>(
    `/properties/slug/${encoded}`,
    120
  );
  if (prop?.success && prop.data) {
    const status = String(prop.data.status || "").toLowerCase();
    return status === "approved"
      ? { ...prop.data, sourceType: "property" }
      : null;
  }

  const flatmate = await fetchServerJson<ApiResponse<FlatmateRequirementItem>>(
    `/flatmate-requirements/slug/${encoded}`,
    120
  );
  if (flatmate?.success && flatmate.data) {
    const status = String(flatmate.data.status || "").toLowerCase();
    return status === "approved"
      ? { ...flatmate.data, sourceType: "flatmate_requirement" }
      : null;
  }

  return null;
}

export async function fetchRelatedListingsServer(
  listingId: string,
  limit: number = 6
): Promise<UnifiedListingItem[]> {
  if (!listingId) return [];

  const payload = await fetchServerJson<
    ApiResponse<{ listings: UnifiedListingItem[] }>
  >(`/listings/related/${encodeURIComponent(listingId)}?limit=${limit}`, 120);

  if (!payload?.success || !Array.isArray(payload.data?.listings)) {
    return [];
  }

  return payload.data.listings;
}

export interface ServerBlogsResult {
  items: BlogItem[];
  total: number;
  page: number;
  totalPages: number;
}

export async function fetchPublicBlogsServer(
  params: { page?: number; limit?: number; search?: string; category?: string } = {},
  revalidate: number = 120
): Promise<ServerBlogsResult | null> {
  const query = buildQuery({
    page: params.page ?? 1,
    limit: params.limit ?? 12,
    search: params.search,
    category: params.category,
  });

  const payload = await fetchServerJson<ApiResponse<ServerBlogsResult | BlogItem[]>>(
    `/blogs/public${query}`,
    revalidate
  );

  if (!payload?.success || !payload.data) {
    return null;
  }

  if (Array.isArray(payload.data)) {
    return {
      items: payload.data,
      total: payload.data.length,
      page: 1,
      totalPages: 1,
    };
  }

  return {
    items: Array.isArray(payload.data.items) ? payload.data.items : [],
    total: payload.data.total ?? 0,
    page: payload.data.page ?? 1,
    totalPages: payload.data.totalPages ?? 1,
  };
}

export async function fetchPublicBlogBySlugServer(
  slug: string
): Promise<(BlogItem & { relatedBlogs?: BlogItem[] }) | null> {
  const trimmed = slug?.trim();
  if (!trimmed) return null;

  const payload = await fetchServerJson<
    ApiResponse<BlogItem & { relatedBlogs?: BlogItem[] }>
  >(`/blogs/public/${encodeURIComponent(trimmed)}`, 120);

  if (!payload?.success || !payload.data || payload.data.isActive === false) {
    return null;
  }

  return payload.data;
}

export async function fetchPublicCitiesServer(
  params: { page?: number; limit?: number; isPopular?: boolean } = {},
  revalidate: number = 300
): Promise<CityItem[] | null> {
  const query = buildQuery({
    isActive: true,
    page: params.page ?? 1,
    limit: params.limit ?? 50,
    ...(params.isPopular !== undefined ? { isPopular: params.isPopular } : {}),
  });

  const payload = await fetchServerJson<
    ApiResponse<{ items?: CityItem[] } | CityItem[]>
  >(`/cities${query}`, revalidate);

  if (!payload?.success || !payload.data) {
    return null;
  }

  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  return Array.isArray(payload.data.items) ? payload.data.items : [];
}

export async function fetchPublicCityBySlugServer(
  slug: string
): Promise<CityItem | null> {
  const trimmed = slug?.trim().toLowerCase();
  if (!trimmed) return null;

  const payload = await fetchServerJson<ApiResponse<CityItem>>(
    `/cities/slug/${encodeURIComponent(trimmed)}`,
    300
  );

  if (!payload?.success || !payload.data || payload.data.isActive === false) {
    return null;
  }

  return payload.data;
}

export async function fetchFaqsByPageServer(
  page: FAQPage = "general"
): Promise<PublicFAQItem[]> {
  const payload = await fetchServerJson<ApiResponse<PublicFAQItem[]>>(
    `/faqs/page/${encodeURIComponent(page)}`,
    300
  );

  if (payload?.success && Array.isArray(payload.data) && payload.data.length > 0) {
    return payload.data;
  }

  if (page !== "general") {
    const fallback = await fetchServerJson<ApiResponse<PublicFAQItem[]>>(
      "/faqs/page/general",
      300
    );
    if (fallback?.success && Array.isArray(fallback.data)) {
      return fallback.data;
    }
  }

  return [];
}

export async function fetchAllApprovedListingsForSitemap(): Promise<UnifiedListingItem[]> {
  const all: UnifiedListingItem[] = [];
  let page = 1;
  const limit = 100;

  while (page <= 50) {
    const res = await fetchPublicListingsServer({ page, limit }, 300);
    if (!res || res.listings.length === 0) break;
    all.push(...res.listings);
    if (!res.pagination?.hasNextPage || page >= (res.pagination?.totalPages || 1)) {
      break;
    }
    page += 1;
  }

  return all;
}

export async function fetchAllPublicBlogsForSitemap(): Promise<BlogItem[]> {
  const all: BlogItem[] = [];
  let page = 1;
  const limit = 100;

  while (page <= 50) {
    const res = await fetchPublicBlogsServer({ page, limit }, 300);
    if (!res || res.items.length === 0) break;
    all.push(...res.items);
    if (page >= res.totalPages) break;
    page += 1;
  }

  return all;
}

export async function fetchAllActiveCitiesForSitemap(): Promise<CityItem[]> {
  const res = await fetchPublicCitiesServer({ page: 1, limit: 100 }, 300);
  return res || [];
}
