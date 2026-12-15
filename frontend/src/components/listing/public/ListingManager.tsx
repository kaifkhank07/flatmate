"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ListingCategory,
  GenderFilter,
  ListingSortOption,
  FurnishingType,
  DateFilterOption,
  OccupancyFilterOption,
  PaginationInfo,
  UnifiedListingItem,
  mapUnifiedListingToCard,
} from "@/types/listing";
import { useListingStore } from "@/store/useListingStore";
import ListingFilterBar from "./ListingFilterBar";
import ListingCard from "@/components/listing/shared/ListingCard";
import { Loader2 } from "lucide-react";
import { searchFrontendGooglePlaces, getFrontendPlaceDetails } from "@/lib/googlePlaces";
import { ViewReveal } from "@/components/animation";
import {
  ListingFilterUrlState,
  parseListingQueryParams,
  buildListingQueryString,
  buildStoreFiltersFromUrlState,
} from "@/lib/listingUrlFilters";

interface SelectedPlaceState {
  placeId: string;
  latitude: number;
  longitude: number;
  name: string;
}

interface ListingManagerProps {
  initialListings?: UnifiedListingItem[] | null;
  initialPagination?: PaginationInfo;
  initialQueryKey?: string;
  basePath?: string;
  defaultLocation?: string;
}

export default function ListingManager({
  initialListings,
  initialPagination,
  initialQueryKey,
  basePath = "/listing",
  defaultLocation,
}: ListingManagerProps = {}) {
  const {
    listings,
    loading,
    loadingMore,
    error,
    pagination,
    fetchListings,
    setFilters,
    resetFilters,
  } = useListingStore();

  const searchParams = useSearchParams();
  const router = useRouter();
  const searchParamsKey = searchParams.toString();

  const parsedUrlFilters = useMemo(
    () => parseListingQueryParams(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParamsKey]
  );

  const [selectedCategory, setSelectedCategory] = useState<ListingCategory>(
    parsedUrlFilters.category
  );
  const [selectedGender, setSelectedGender] = useState<GenderFilter>(
    parsedUrlFilters.gender
  );
  const [selectedTenantPreference, setSelectedTenantPreference] = useState<string>(
    parsedUrlFilters.tenantPreference
  );
  const [selectedSort, setSelectedSort] = useState<ListingSortOption>(
    parsedUrlFilters.sortBy
  );
  const [selectedFurnishing, setSelectedFurnishing] = useState<FurnishingType>(
    parsedUrlFilters.furnishing
  );
  const [selectedPropertyType, setSelectedPropertyType] = useState<string>(
    parsedUrlFilters.propertyType
  );
  const [selectedBhk, setSelectedBhk] = useState<string>(parsedUrlFilters.bhk);
  const [selectedDate, setSelectedDate] = useState<DateFilterOption>(
    parsedUrlFilters.availableFrom
  );
  const [selectedOccupancy, setSelectedOccupancy] = useState<OccupancyFilterOption>(
    parsedUrlFilters.occupancy
  );
  const [minBudget, setMinBudget] = useState<number | undefined>(
    parsedUrlFilters.minBudget
  );
  const [maxBudget, setMaxBudget] = useState<number | undefined>(
    parsedUrlFilters.maxBudget
  );
  const [searchQuery, setSearchQuery] = useState(
    parsedUrlFilters.location || ""
  );
  const [selectedPlace, setSelectedPlace] = useState<SelectedPlaceState | null>(null);

  const selectedPlaceRef = useRef<SelectedPlaceState | null>(null);
  const searchQueryRef = useRef(parsedUrlFilters.location || "");
  const prevUrlLocationRef = useRef<string | undefined>(parsedUrlFilters.location);
  const locationResolveReqIdRef = useRef(0);
  const ssrConsumedRef = useRef(false);

  searchQueryRef.current = searchQuery;

  const getCurrentUrlState = useCallback(
    (): ListingFilterUrlState => ({
      location: selectedPlaceRef.current?.name || parsedUrlFilters.location,
      category: selectedCategory,
      propertyType: selectedPropertyType,
      bhk: selectedBhk,
      furnishing: selectedFurnishing,
      minBudget,
      maxBudget,
      gender: selectedGender,
      tenantPreference: selectedTenantPreference,
      availableFrom: selectedDate,
      occupancy: selectedOccupancy,
      sortBy: selectedSort,
    }),
    [
      parsedUrlFilters.location,
      selectedCategory,
      selectedPropertyType,
      selectedBhk,
      selectedFurnishing,
      minBudget,
      maxBudget,
      selectedGender,
      selectedTenantPreference,
      selectedDate,
      selectedOccupancy,
      selectedSort,
    ]
  );

  const syncUrlParams = useCallback(
    (patch: Partial<ListingFilterUrlState>) => {
      const nextState: ListingFilterUrlState = {
        ...getCurrentUrlState(),
        ...patch,
      };
      const qs = buildListingQueryString(nextState);
      const nextUrl = qs ? `${basePath}?${qs}` : basePath;
      router.replace(nextUrl, { scroll: false });
    },
    [getCurrentUrlState, router, basePath]
  );

  // Sync URL query params -> local UI state + Zustand store filters
  useEffect(() => {
    const reqId = ++locationResolveReqIdRef.current;

    setSelectedCategory(parsedUrlFilters.category);
    setSelectedGender(parsedUrlFilters.gender);
    setSelectedTenantPreference(parsedUrlFilters.tenantPreference);
    setSelectedSort(parsedUrlFilters.sortBy);
    setSelectedFurnishing(parsedUrlFilters.furnishing);
    setSelectedPropertyType(parsedUrlFilters.propertyType);
    setSelectedBhk(parsedUrlFilters.bhk);
    setSelectedDate(parsedUrlFilters.availableFrom);
    setSelectedOccupancy(parsedUrlFilters.occupancy);
    setMinBudget(parsedUrlFilters.minBudget);
    setMaxBudget(parsedUrlFilters.maxBudget);

    const locationParam = parsedUrlFilters.location;
    const prevUrlLocation = prevUrlLocationRef.current;
    prevUrlLocationRef.current = locationParam;

    const matchesInitialSsr =
      !ssrConsumedRef.current &&
      Array.isArray(initialListings) &&
      initialPagination !== undefined &&
      searchParamsKey === (initialQueryKey ?? "");

    if (matchesInitialSsr) {
      ssrConsumedRef.current = true;
      useListingStore.setState({
        listings: initialListings,
        pagination: initialPagination,
        filters: {
          ...buildStoreFiltersFromUrlState(parsedUrlFilters),
          page: 1,
          limit: 10,
          q: locationParam || defaultLocation || undefined,
        },
        loading: false,
        loadingMore: false,
        error: null,
      });
      return;
    }

    if (!searchParamsKey) {
      selectedPlaceRef.current = null;
      setSelectedPlace(null);
      if (prevUrlLocation) {
        searchQueryRef.current = "";
        setSearchQuery("");
      }
      if (defaultLocation) {
        setFilters({
          ...buildStoreFiltersFromUrlState(parsedUrlFilters),
          locationPlaceId: undefined,
          latitude: undefined,
          longitude: undefined,
          searchLocationName: undefined,
          q: defaultLocation,
          page: 1,
        });
      } else {
        resetFilters();
      }
      return;
    }

    const baseStoreFilters = buildStoreFiltersFromUrlState(parsedUrlFilters);

    if (!locationParam) {
      selectedPlaceRef.current = null;
      setSelectedPlace(null);
      if (prevUrlLocation) {
        searchQueryRef.current = "";
        setSearchQuery("");
      }
      setFilters({
        ...baseStoreFilters,
        locationPlaceId: undefined,
        latitude: undefined,
        longitude: undefined,
        searchLocationName: undefined,
        q: prevUrlLocation
          ? defaultLocation || undefined
          : searchQueryRef.current.trim() || defaultLocation || undefined,
      });
      return;
    }

    setSearchQuery(locationParam);

    // Reuse already-selected Google Place coordinates if the location name matches
    const currentPlace = selectedPlaceRef.current;
    if (currentPlace && currentPlace.name === locationParam) {
      setFilters({
        ...baseStoreFilters,
        locationPlaceId: currentPlace.placeId,
        latitude: currentPlace.latitude,
        longitude: currentPlace.longitude,
        searchLocationName: currentPlace.name,
        q: undefined,
      });
      return;
    }

    searchFrontendGooglePlaces(locationParam)
      .then(async (suggestions) => {
        if (reqId !== locationResolveReqIdRef.current) return;

        if (suggestions && suggestions.length > 0) {
          try {
            const details = await getFrontendPlaceDetails(suggestions[0].placeId);
            if (reqId !== locationResolveReqIdRef.current) return;

            const resolvedPlace: SelectedPlaceState = {
              placeId: details.placeId,
              latitude: details.latitude,
              longitude: details.longitude,
              name: details.name || suggestions[0].mainText || locationParam,
            };
            selectedPlaceRef.current = resolvedPlace;
            setSelectedPlace(resolvedPlace);
            setFilters({
              ...baseStoreFilters,
              locationPlaceId: resolvedPlace.placeId,
              latitude: resolvedPlace.latitude,
              longitude: resolvedPlace.longitude,
              searchLocationName: resolvedPlace.name,
              q: undefined,
            });
            return;
          } catch {
            // Fall through to q text search below
          }
        }

        if (reqId !== locationResolveReqIdRef.current) return;
        selectedPlaceRef.current = null;
        setSelectedPlace(null);
        setFilters({
          ...baseStoreFilters,
          locationPlaceId: undefined,
          latitude: undefined,
          longitude: undefined,
          searchLocationName: undefined,
          q: locationParam,
        });
      })
      .catch(() => {
        if (reqId !== locationResolveReqIdRef.current) return;
        selectedPlaceRef.current = null;
        setSelectedPlace(null);
        setFilters({
          ...baseStoreFilters,
          locationPlaceId: undefined,
          latitude: undefined,
          longitude: undefined,
          searchLocationName: undefined,
          q: locationParam,
        });
      });
  }, [
    searchParamsKey,
    parsedUrlFilters,
    setFilters,
    resetFilters,
    initialListings,
    initialPagination,
    initialQueryKey,
    defaultLocation,
  ]);

  // Debounced free-text search handler (active when typing manually without picking a Google Place)
  useEffect(() => {
    if (selectedPlace) return;
    const trimmed = searchQuery.trim();
    if (parsedUrlFilters.location && trimmed === parsedUrlFilters.location) return;
    if (!trimmed) return;

    const timer = setTimeout(() => {
      setFilters({ q: trimmed, page: 1 });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedPlace, parsedUrlFilters.location, setFilters]);

  const useInitialSsrFallback =
    Array.isArray(initialListings) &&
    searchParamsKey === (initialQueryKey ?? "") &&
    listings.length === 0 &&
    !loading &&
    !error;

  const displayListings = useInitialSsrFallback ? initialListings : listings;
  const displayPagination =
    useInitialSsrFallback && initialPagination ? initialPagination : pagination;

  const handleSelectPlace = (place: SelectedPlaceState | null) => {
    selectedPlaceRef.current = place;
    setSelectedPlace(place);

    if (place) {
      setSearchQuery(place.name);
      syncUrlParams({ location: place.name });
    } else {
      setSearchQuery("");
      syncUrlParams({ location: undefined });
    }
  };

  const handleSelectCategory = (cat: ListingCategory) => {
    if (cat !== "Property") {
      syncUrlParams({
        category: cat,
        propertyType: "all",
        bhk: "all",
        tenantPreference: "All",
        ...(cat === "Flatmate" ? { furnishing: "all" } : {}),
      });
    } else {
      syncUrlParams({
        category: cat,
        gender: "All",
        occupancy: "all",
      });
    }
  };

  const handleSelectGender = (gender: GenderFilter) => {
    syncUrlParams({ gender });
  };

  const handleSelectTenantPreference = (pref: string) => {
    syncUrlParams({ tenantPreference: pref });
  };

  const handleSelectSort = (sort: ListingSortOption) => {
    syncUrlParams({ sortBy: sort });
  };

  const handleSelectFurnishing = (furnishing: FurnishingType) => {
    syncUrlParams({ furnishing });
  };

  const handleSelectPropertyType = (type: string) => {
    syncUrlParams({ propertyType: type });
  };

  const handleSelectBhk = (bhk: string) => {
    syncUrlParams({ bhk });
  };

  const handleSelectDate = (date: DateFilterOption) => {
    syncUrlParams({ availableFrom: date });
  };

  const handleSelectOccupancy = (occupancy: OccupancyFilterOption) => {
    syncUrlParams({ occupancy });
  };

  const handleApplyBudget = (min?: number, max?: number) => {
    syncUrlParams({ minBudget: min, maxBudget: max });
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      selectedPlaceRef.current = null;
      setSelectedPlace(null);
      if (parsedUrlFilters.location) {
        syncUrlParams({ location: undefined });
      } else {
        setFilters({ q: defaultLocation || undefined, page: 1 });
      }
    }
  };

  const handleResetFilters = () => {
    selectedPlaceRef.current = null;
    searchQueryRef.current = "";
    setSelectedPlace(null);
    setSearchQuery("");
    if (searchParamsKey) {
      router.replace(basePath, { scroll: false });
    } else if (defaultLocation) {
      setFilters({
        ...buildStoreFiltersFromUrlState(parsedUrlFilters),
        locationPlaceId: undefined,
        latitude: undefined,
        longitude: undefined,
        searchLocationName: undefined,
        q: defaultLocation,
        page: 1,
      });
    } else {
      resetFilters();
    }
  };

  const hasActiveFilters =
    selectedCategory !== "All" ||
    selectedGender !== "All" ||
    selectedTenantPreference !== "All" ||
    selectedSort !== "relevance" ||
    selectedFurnishing !== "all" ||
    selectedPropertyType !== "all" ||
    selectedBhk !== "all" ||
    selectedDate !== "flexible" ||
    selectedOccupancy !== "all" ||
    minBudget !== undefined ||
    maxBudget !== undefined ||
    !!searchQuery.trim() ||
    selectedPlace !== null;

  return (
    <section className="w-full">
      {/* Category Tabs, Filters, Sort & Search Bar */}
      <ListingFilterBar
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        selectedGender={selectedGender}
        onSelectGender={handleSelectGender}
        selectedTenantPreference={selectedTenantPreference}
        onSelectTenantPreference={handleSelectTenantPreference}
        selectedSort={selectedSort}
        onSelectSort={handleSelectSort}
        selectedFurnishing={selectedFurnishing}
        onSelectFurnishing={handleSelectFurnishing}
        selectedPropertyType={selectedPropertyType}
        onSelectPropertyType={handleSelectPropertyType}
        selectedBhk={selectedBhk}
        onSelectBhk={handleSelectBhk}
        selectedDate={selectedDate}
        onSelectDate={handleSelectDate}
        selectedOccupancy={selectedOccupancy}
        onSelectOccupancy={handleSelectOccupancy}
        minBudget={minBudget}
        maxBudget={maxBudget}
        onApplyBudget={handleApplyBudget}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        selectedPlace={selectedPlace}
        onSelectPlace={handleSelectPlace}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        searchPlaceholder={
          defaultLocation ? `Search locality in ${defaultLocation}` : "Search location"
        }
      />

      {/* Listing Cards Grid */}
      <ViewReveal duration={800}>
        <div className="w-full py-6 md:py-8 lg:py-12 px-4 sm:px-6 lg:px-16 pb-24 sm:pb-28 lg:pb-12">
          <div className="w-full max-w-8xl mx-auto">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-[#0066FF] animate-spin mb-3" />
                <p className="text-gray-500 font-medium text-sm">
                  Fetching listings...
                </p>
              </div>
            ) : error ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-red-100 shadow-sm max-w-md mx-auto my-8 p-6">
                <p className="text-red-500 font-medium text-base mb-3">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => fetchListings()}
                  className="px-5 py-2 bg-[#0066FF] text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : displayListings.length > 0 ? (
              <div className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {displayListings.map((item) => {
                    const cardData = mapUnifiedListingToCard(item);
                    return <ListingCard key={item._id} item={cardData} />;
                  })}
                </div>

                {/* Load More Button */}
                {displayPagination.hasNextPage && (
                  <div className="flex justify-center pt-6">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() =>
                        fetchListings(
                          { page: displayPagination.page + 1 },
                          true
                        )
                      }
                      className="text-white text-sm sm:text-base py-3.5 px-7 rounded-full bg-brand-blue hover:bg-[#0052c7] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                      {loadingMore ? "Loading..." : "Load More"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-sm max-w-md mx-auto my-8">
                <p className="text-gray-500 font-medium text-base">
                  No listings found matching your filters.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 px-5 py-2 bg-[#0066FF] text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </ViewReveal>
    </section>
  );
}
