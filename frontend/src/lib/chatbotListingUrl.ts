export type ChatbotListingCategory = "All" | "Flat" | "Flatmate" | "Property";

export type ChatbotPropertyType = "flat" | "flat_apartment" | "house" | "villa" | "all";

export type ChatbotBhk =
  | "1_rk"
  | "1_bhk"
  | "2_bhk"
  | "3_bhk"
  | "4_bhk"
  | "5_bhk"
  | "5_plus_bhk"
  | "all";

export type ChatbotFurnishing =
  | "fully_furnished"
  | "semi_furnished"
  | "unfurnished"
  | "all";

export type ChatbotGender = "male" | "female" | "any" | "all";

export type ChatbotTenantPreference = "bachelors" | "family" | "anyone" | "all";

export type ChatbotSortBy =
  | "relevance"
  | "recent"
  | "price_low_high"
  | "price_high_low";

export type ChatbotBudgetInput = string | number;

export interface ChatbotListingFilters {
  category?: ChatbotListingCategory | string | null;
  location?: string | null;
  propertyType?: ChatbotPropertyType | string | null;
  bhk?: ChatbotBhk | string | null;
  furnishing?: ChatbotFurnishing | string | null;
  budget?: ChatbotBudgetInput | null;
  minBudget?: number | string | null;
  maxBudget?: number | string | null;
  gender?: ChatbotGender | string | null;
  tenantPreference?: ChatbotTenantPreference | string | null;
  sortBy?: ChatbotSortBy | string | null;
}

const CATEGORY_VALUES: Record<string, ChatbotListingCategory> = {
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

const VALID_PROPERTY_TYPES = new Set(["flat", "flat_apartment", "house", "villa"]);

const PROPERTY_TYPE_ALIASES: Record<string, string> = {
  apartment: "flat_apartment",
  "flat/apartment": "flat_apartment",
  "flat / apartment": "flat_apartment",
  "independent house": "house",
  "house / villa": "house",
  "houses / villas": "house",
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

const VALID_FURNISHING = new Set([
  "fully_furnished",
  "semi_furnished",
  "unfurnished",
]);

const FURNISHING_ALIASES: Record<string, string> = {
  "fully furnished": "fully_furnished",
  "semi furnished": "semi_furnished",
  "semi-furnished": "semi_furnished",
};

const GENDER_VALUES: Record<string, string> = {
  male: "male",
  female: "female",
  any: "any",
};

const TENANT_PREF_VALUES: Record<string, string> = {
  bachelors: "bachelors",
  "bachelor's": "bachelors",
  bachelor: "bachelors",
  family: "family",
  anyone: "anyone",
};

const VALID_SORT_BY = new Set(["recent", "price_low_high", "price_high_low"]);

function normalizeString(value?: string | null): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function parseBudgetValue(value?: number | string | null): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

function parseBudgetToken(digits: string, hasKSuffix?: string): number | undefined {
  const numeric = Number(digits.replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric < 0) return undefined;
  return hasKSuffix ? numeric * 1000 : numeric;
}

function parseChatbotBudgetInput(raw?: ChatbotBudgetInput | null): {
  minBudget?: number;
  maxBudget?: number;
} {
  if (raw === undefined || raw === null) return {};
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? { maxBudget: raw } : {};
  }
  const normalized = normalizeString(raw).toLowerCase();
  if (!normalized || normalized === "any" || normalized === "any budget" || normalized === "all") {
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

/**
 * Generates a `/listing` redirect URL for BotPenguin chatbot journeys using
 * the filters supported by `ListingManager` and `ListingFilterBar`.
 *
 * Excludes empty, null, undefined, default, and invalid filter combinations.
 */
export function buildChatbotListingUrl(
  filters: ChatbotListingFilters = {}
): string {
  const params = new URLSearchParams();

  const rawCategory = normalizeString(filters.category).toLowerCase();
  const category = CATEGORY_VALUES[rawCategory];
  if (category && category !== "All") {
    params.set("category", category);
  }

  const location = normalizeString(filters.location);
  if (location) {
    params.set("location", location);
  }

  const isPropertyCategory = category === "Property";

  if (isPropertyCategory) {
    const rawPropertyType = normalizeString(filters.propertyType).toLowerCase();
    const propertyType = PROPERTY_TYPE_ALIASES[rawPropertyType] || rawPropertyType;
    if (propertyType && propertyType !== "all" && VALID_PROPERTY_TYPES.has(propertyType)) {
      params.set("propertyType", propertyType);
    }

    const rawBhk = normalizeString(filters.bhk).toLowerCase();
    const bhk = BHK_ALIASES[rawBhk] || rawBhk;
    if (bhk && bhk !== "all" && VALID_BHK.has(bhk)) {
      params.set("bhk", bhk);
    }
  }

  const rawFurnishing = normalizeString(filters.furnishing).toLowerCase();
  const furnishing = FURNISHING_ALIASES[rawFurnishing] || rawFurnishing;
  if (furnishing && furnishing !== "all" && VALID_FURNISHING.has(furnishing)) {
    params.set("furnishing", furnishing);
  }

  const parsedBudget = parseChatbotBudgetInput(filters.budget);
  const minBudget = parseBudgetValue(filters.minBudget) ?? parsedBudget.minBudget;
  const maxBudget = parseBudgetValue(filters.maxBudget) ?? parsedBudget.maxBudget;
  if (minBudget === undefined || maxBudget === undefined || minBudget <= maxBudget) {
    if (minBudget !== undefined) {
      params.set("minBudget", String(minBudget));
    }
    if (maxBudget !== undefined) {
      params.set("maxBudget", String(maxBudget));
    }
  }

  if (!isPropertyCategory) {
    const rawGender = normalizeString(filters.gender).toLowerCase();
    const gender = GENDER_VALUES[rawGender];
    if (gender) {
      params.set("gender", gender);
    }
  }

  if (isPropertyCategory) {
    const rawTenantPref = normalizeString(filters.tenantPreference).toLowerCase();
    const tenantPref = TENANT_PREF_VALUES[rawTenantPref];
    if (tenantPref) {
      params.set("tenantPreference", tenantPref);
    }
  }

  const sortBy = normalizeString(filters.sortBy).toLowerCase();
  if (sortBy && sortBy !== "relevance" && VALID_SORT_BY.has(sortBy)) {
    params.set("sortBy", sortBy);
  }

  const queryString = params.toString();
  return queryString ? `/listing?${queryString}` : "/listing";
}
