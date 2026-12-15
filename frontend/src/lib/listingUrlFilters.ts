import {
  ListingCategory,
  GenderFilter,
  ListingSortOption,
  FurnishingType,
  TenantPreference,
  DateFilterOption,
  OccupancyFilterOption,
  ListingQueryParams,
  getCategoryFilters,
} from "@/types/listing";

export interface ListingFilterUrlState {
  location?: string;
  category: ListingCategory;
  propertyType: string;
  bhk: string;
  furnishing: FurnishingType;
  minBudget?: number;
  maxBudget?: number;
  gender: GenderFilter;
  tenantPreference: string;
  availableFrom: DateFilterOption;
  occupancy: OccupancyFilterOption;
  sortBy: ListingSortOption;
}

const CATEGORY_MAP: Record<string, ListingCategory> = {
  all: "All",
  "all listing": "All",
  "all listings": "All",
  flat: "Flat",
  room: "Flat",
  "shared room": "Flat",
  "find a room": "Flat",
  "need a room": "Flat",
  flatmate: "Flatmate",
  "find a flatmate": "Flatmate",
  "need a flatmate": "Flatmate",
  property: "Property",
  "entire property": "Property",
  "find a property": "Property",
  "find a flat": "Property",
  "find an entire property": "Property",
  "need an entire property": "Property",
};

const VALID_PROPERTY_TYPES = new Set(["flat_apartment", "house", "villa"]);

const PROPERTY_TYPE_ALIASES: Record<string, string> = {
  flat: "flat_apartment",
  apartment: "flat_apartment",
  "flat/apartment": "flat_apartment",
  "flat / apartment": "flat_apartment",
  flats_apartments: "flat_apartment",
  house: "house",
  "independent house": "house",
  villa: "villa",
  "house / villa": "house",
  "houses / villas": "house",
  houses_villas: "house",
};

const VALID_BHK = new Set([
  "1_rk",
  "1_bhk",
  "2_bhk",
  "3_bhk",
  "4_bhk",
  "5_bhk",
  "5_plus_bhk",
]);

const BHK_ALIASES: Record<string, string> = {
  "1 rk": "1_rk",
  "1rk": "1_rk",
  "1": "1_bhk",
  "1 bhk": "1_bhk",
  "1bhk": "1_bhk",
  "2": "2_bhk",
  "2 bhk": "2_bhk",
  "2bhk": "2_bhk",
  "3": "3_bhk",
  "3 bhk": "3_bhk",
  "3bhk": "3_bhk",
  "4": "4_bhk",
  "4 bhk": "4_bhk",
  "4bhk": "4_bhk",
  "5": "5_bhk",
  "5 bhk": "5_bhk",
  "5bhk": "5_bhk",
  "5+": "5_plus_bhk",
  "5+ bhk": "5_plus_bhk",
  "5+bhk": "5_plus_bhk",
};

const VALID_FURNISHING = new Set<FurnishingType>([
  "fully_furnished",
  "semi_furnished",
  "unfurnished",
]);

const FURNISHING_ALIASES: Record<string, FurnishingType> = {
  "fully furnished": "fully_furnished",
  "semi furnished": "semi_furnished",
  "semi-furnished": "semi_furnished",
};

const VALID_SORTS = new Set<ListingSortOption>([
  "relevance",
  "recent",
  "price_low_high",
  "price_high_low",
]);

const GENDER_PARAM_TO_UI: Record<string, GenderFilter> = {
  male: "Male",
  female: "Female",
  any: "Any",
  all: "All",
};

const TENANT_PARAM_TO_UI: Record<string, string> = {
  bachelors: "Bachelor's",
  "bachelor's": "Bachelor's",
  bachelor: "Bachelor's",
  family: "Family",
  anyone: "Anyone",
  all: "All",
};

const DATE_PARAM_MAP: Record<string, DateFilterOption> = {
  immediately: "immediately",
  immediate: "immediately",
  within_15_days: "within_15_days",
  "within 15 days": "within_15_days",
  "within-15-days": "within_15_days",
  "15_days": "within_15_days",
  "15 days": "within_15_days",
  "15days": "within_15_days",
  within_30_days: "within_30_days",
  "within 30 days": "within_30_days",
  "within-30-days": "within_30_days",
  "30_days": "within_30_days",
  "30 days": "within_30_days",
  "30days": "within_30_days",
  flexible: "flexible",
  all: "flexible",
};

const OCCUPANCY_PARAM_MAP: Record<string, OccupancyFilterOption> = {
  all: "all",
  single: "single",
  private_room: "single",
  "private room": "single",
  shared: "shared",
  shared_room: "shared",
  "shared room": "shared",
  any: "any",
  any_available: "any",
  "any available": "any",
};

export function mapUiGenderToApi(
  gender: GenderFilter
): "male" | "female" | "any" | undefined {
  if (gender === "Male") return "male";
  if (gender === "Female") return "female";
  if (gender === "Any") return "any";
  return undefined;
}

export function mapUiTenantPrefToApi(
  pref: string
): TenantPreference | undefined {
  if (pref === "Bachelor's") return "bachelors";
  if (pref === "Family") return "family";
  if (pref === "Anyone") return "anyone";
  return undefined;
}

function parseNonNegativeNumber(raw: string | null): number | undefined {
  if (!raw || !raw.trim()) return undefined;
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

function parseBudgetToken(digits: string, hasKSuffix?: string): number | undefined {
  const numeric = Number(digits.replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric < 0) return undefined;
  return hasKSuffix ? numeric * 1000 : numeric;
}

function parseBudgetParam(raw: string | null): {
  minBudget?: number;
  maxBudget?: number;
} {
  if (!raw || !raw.trim()) return {};
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (normalized === "any" || normalized === "any budget" || normalized === "all") {
    return {};
  }

  const underMatch = normalized.match(
    /^(?:under|below|upto|up to|<)[_\s]*₹?\s*([\d,.]+)\s*(k)?$/
  );
  if (underMatch) {
    const maxBudget = parseBudgetToken(underMatch[1], underMatch[2]);
    return maxBudget !== undefined ? { maxBudget } : {};
  }

  const aboveMatch = normalized.match(
    /^(?:(?:above|over|>)[_\s]*₹?\s*([\d,.]+)\s*(k)?|₹?\s*([\d,.]+)\s*(k)?\s*\+)$/
  );
  if (aboveMatch) {
    const minBudget = parseBudgetToken(
      aboveMatch[1] || aboveMatch[3],
      aboveMatch[2] || aboveMatch[4]
    );
    return minBudget !== undefined ? { minBudget } : {};
  }

  const rangeMatch = normalized.match(
    /^₹?\s*([\d,.]+)\s*(k)?\s*(?:-|–|—|_|to)\s*₹?\s*([\d,.]+)\s*(k)?$/
  );
  if (rangeMatch) {
    const minBudget = parseBudgetToken(rangeMatch[1], rangeMatch[2]);
    const maxBudget = parseBudgetToken(rangeMatch[3], rangeMatch[4]);
    if (minBudget !== undefined && maxBudget !== undefined && minBudget <= maxBudget) {
      return { minBudget, maxBudget };
    }
    return {};
  }

  const singleMatch = normalized.match(/^₹?\s*([\d,.]+)\s*(k)?$/);
  if (singleMatch) {
    const maxBudget = parseBudgetToken(singleMatch[1], singleMatch[2]);
    return maxBudget !== undefined ? { maxBudget } : {};
  }

  return {};
}

function getFirstParam(
  searchParams: Pick<URLSearchParams, "get">,
  ...keys: string[]
): string | null {
  for (const key of keys) {
    const val = searchParams.get(key);
    if (val !== null) return val;
  }
  return null;
}

/**
 * Parses URL search params into validated listing filter UI state.
 * Supports `location` (with legacy `city` fallback) plus budget, furnishing, gender, tenantPreference, bhk, propertyType, and sortBy.
 */
export function parseListingQueryParams(
  searchParams: Pick<URLSearchParams, "get">
): ListingFilterUrlState {
  const rawLocation = (
    getFirstParam(searchParams, "location", "city") || ""
  ).trim();

  const rawCategory = (getFirstParam(searchParams, "category") || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const category: ListingCategory = CATEGORY_MAP[rawCategory] || "All";

  const rawPropertyType = (
    getFirstParam(
      searchParams,
      "propertyType",
      "propertytype",
      "property_type",
      "listingType",
      "listingtype"
    ) || ""
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const normalizedPropertyType =
    PROPERTY_TYPE_ALIASES[rawPropertyType] || rawPropertyType;
  const propertyType =
    category === "Property" && VALID_PROPERTY_TYPES.has(normalizedPropertyType)
      ? normalizedPropertyType
      : "all";

  const rawBhk = (getFirstParam(searchParams, "bhk") || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const normalizedBhk = BHK_ALIASES[rawBhk] || rawBhk;
  const bhk = category === "Property" && VALID_BHK.has(normalizedBhk) ? normalizedBhk : "all";

  const rawFurnishing = (getFirstParam(searchParams, "furnishing") || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const normalizedFurnishing = (FURNISHING_ALIASES[rawFurnishing] ||
    rawFurnishing) as FurnishingType;
  const furnishing: FurnishingType =
    category !== "Flatmate" && VALID_FURNISHING.has(normalizedFurnishing)
      ? normalizedFurnishing
      : "all";

  const parsedBudget = parseBudgetParam(
    getFirstParam(searchParams, "budget", "rent")
  );
  let minBudget =
    parseNonNegativeNumber(
      getFirstParam(searchParams, "minBudget", "minbudget", "min_budget", "minRent", "minrent")
    ) ?? parsedBudget.minBudget;
  let maxBudget =
    parseNonNegativeNumber(
      getFirstParam(searchParams, "maxBudget", "maxbudget", "max_budget", "maxRent", "maxrent")
    ) ?? parsedBudget.maxBudget;
  if (
    minBudget !== undefined &&
    maxBudget !== undefined &&
    minBudget > maxBudget
  ) {
    minBudget = undefined;
    maxBudget = undefined;
  }

  const rawGender = (getFirstParam(searchParams, "gender") || "").trim().toLowerCase();
  const gender: GenderFilter =
    category !== "Property" && GENDER_PARAM_TO_UI[rawGender]
      ? GENDER_PARAM_TO_UI[rawGender]
      : "All";

  const rawTenantPref = (
    getFirstParam(
      searchParams,
      "tenantPreference",
      "tenantpreference",
      "tenant_preference"
    ) || ""
  )
    .trim()
    .toLowerCase();
  const tenantPreference =
    category === "Property" && TENANT_PARAM_TO_UI[rawTenantPref]
      ? TENANT_PARAM_TO_UI[rawTenantPref]
      : "All";

  const rawDate = (
    getFirstParam(
      searchParams,
      "availableFrom",
      "availablefrom",
      "available_from",
      "moveInDate",
      "moveindate",
      "move_in_date",
      "date",
      "moveIn",
      "movein",
      "move_in"
    ) || ""
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const availableFrom: DateFilterOption = DATE_PARAM_MAP[rawDate] || "flexible";

  const rawOccupancy = (
    getFirstParam(
      searchParams,
      "occupancy",
      "occupancyPreference",
      "occupancypreference",
      "occupancy_preference"
    ) || ""
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const occupancy: OccupancyFilterOption =
    category !== "Property" && OCCUPANCY_PARAM_MAP[rawOccupancy]
      ? OCCUPANCY_PARAM_MAP[rawOccupancy]
      : "all";

  const rawSort = (
    getFirstParam(searchParams, "sortBy", "sortby", "sort_by") || ""
  )
    .trim()
    .toLowerCase() as ListingSortOption;
  const sortBy: ListingSortOption = VALID_SORTS.has(rawSort)
    ? rawSort
    : "relevance";

  return {
    location: rawLocation || undefined,
    category,
    propertyType,
    bhk,
    furnishing,
    minBudget,
    maxBudget,
    gender,
    tenantPreference,
    availableFrom,
    occupancy,
    sortBy,
  };
}

/**
 * Serializes active non-default listing filters into URL query string parameters.
 */
export function buildListingQueryString(state: ListingFilterUrlState): string {
  const params = new URLSearchParams();

  if (state.location && state.location.trim()) {
    params.set("location", state.location.trim());
  }

  if (state.category !== "All") {
    params.set("category", state.category);
  }

  if (state.category === "Property") {
    if (state.propertyType && state.propertyType !== "all") {
      params.set("propertyType", state.propertyType);
    }
    if (state.bhk && state.bhk !== "all") {
      params.set("bhk", state.bhk);
    }
    const apiTenantPref = mapUiTenantPrefToApi(state.tenantPreference);
    if (apiTenantPref) {
      params.set("tenantPreference", apiTenantPref);
    }
  } else {
    const apiGender = mapUiGenderToApi(state.gender);
    if (apiGender) {
      params.set("gender", apiGender);
    }
    if (state.occupancy && state.occupancy !== "all") {
      params.set("occupancy", state.occupancy);
    }
  }

  if (state.category !== "Flatmate" && state.furnishing && state.furnishing !== "all") {
    params.set("furnishing", state.furnishing);
  }

  if (state.availableFrom && state.availableFrom !== "flexible") {
    params.set("availableFrom", state.availableFrom);
  }

  if (state.minBudget !== undefined) {
    params.set("minBudget", String(state.minBudget));
  }

  if (state.maxBudget !== undefined) {
    params.set("maxBudget", String(state.maxBudget));
  }

  if (state.sortBy && state.sortBy !== "relevance") {
    params.set("sortBy", state.sortBy);
  }

  return params.toString();
}

/**
 * Converts parsed URL filter state into Zustand store `ListingQueryParams`.
 */
export function buildStoreFiltersFromUrlState(
  state: ListingFilterUrlState
): Partial<ListingQueryParams> {
  const catFilters = getCategoryFilters(state.category);
  const apiGender = mapUiGenderToApi(state.gender);
  const apiTenantPref =
    state.category === "Property"
      ? mapUiTenantPrefToApi(state.tenantPreference)
      : undefined;

  return {
    ...catFilters,
    listingType: undefined,
    partnerType: undefined,
    propertyType:
      state.category === "Property" && state.propertyType !== "all"
        ? (state.propertyType as any)
        : undefined,
    bhk:
      state.category === "Property" && state.bhk !== "all"
        ? (state.bhk as any)
        : undefined,
    furnishing:
      state.category === "Flatmate" || state.furnishing === "all"
        ? "all"
        : state.furnishing,
    minBudget: state.minBudget,
    maxBudget: state.maxBudget,
    budget: undefined,
    rent: undefined,
    userGender: state.category === "Flatmate" ? apiGender : undefined,
    genderPreference:
      state.category !== "Flatmate" && state.category !== "Property"
        ? apiGender
        : undefined,
    tenantPreference: apiTenantPref,
    availableFrom:
      state.availableFrom && state.availableFrom !== "flexible"
        ? state.availableFrom
        : undefined,
    moveInDate: undefined,
    occupancy:
      state.category !== "Property" && state.occupancy !== "all"
        ? state.occupancy
        : undefined,
    occupancyPreference: undefined,
    sortBy: state.sortBy,
    page: 1,
  };
}

/**
 * Converts Next.js App Router searchParams record into a URLSearchParams instance.
 */
export function recordToURLSearchParams(
  raw: Record<string, string | string[] | undefined>
): URLSearchParams {
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => {
    if (typeof value === "string" && value.trim()) {
      params.set(key, value);
    } else if (Array.isArray(value) && value[0]) {
      params.set(key, value[0]);
    }
  });
  return params;
}
