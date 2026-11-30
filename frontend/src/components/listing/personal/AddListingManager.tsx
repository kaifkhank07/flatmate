"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useListingStore } from "@/store/useListingStore";
import ListingLimitReached from "./create/ListingLimitReached";
import PropertyCreationForm from "./create/PropertyCreationForm";
import FlatmateCreationForm1 from "./create/FlatmateCreationForm1";
import FlatmateCreationForm2 from "./create/FlatmateCreationForm2";

const MAX_LISTING_LIMIT = 3;

export type SupportedCreationType = "property" | "requirment-room" | "requirment-flatmate";

const VALID_CREATION_TYPES: readonly SupportedCreationType[] = [
  "property",
  "requirment-room",
  "requirment-flatmate",
] as const;

interface AddListingManagerProps {
  type?: string;
}

export default function AddListingManager({ type: propType }: AddListingManagerProps) {
  const params = useParams();
  const router = useRouter();

  const activeType = (propType || (params?.type as string) || "").toLowerCase();
  const isValidType = VALID_CREATION_TYPES.includes(activeType as SupportedCreationType);

  const {
    myListings,
    myListingsPagination,
    loadingMyListings,
    myListingsError,
    fetchMyListings,
  } = useListingStore();

  const [isCheckingLimit, setIsCheckingLimit] = useState(() => myListingsPagination === null);

  // Redirect to selection page if invalid or unsupported type
  useEffect(() => {
    if (!isValidType) {
      router.replace("/my-listings/create");
    }
  }, [isValidType, router]);

  const loadListingStatus = useCallback(async () => {
    try {
      await fetchMyListings({ page: 1, limit: 10 });
    } catch {
      // Error handled in store myListingsError
    } finally {
      setIsCheckingLimit(false);
    }
  }, [fetchMyListings]);

  // Initial limit check (only if not already loaded in store)
  useEffect(() => {
    let isMounted = true;

    const runInitialCheck = async () => {
      if (useListingStore.getState().myListingsPagination === null) {
        try {
          await fetchMyListings({ page: 1, limit: 10 });
        } catch {
          // Error captured in store
        } finally {
          if (isMounted) {
            setIsCheckingLimit(false);
          }
        }
      } else {
        if (isMounted) {
          setIsCheckingLimit(false);
        }
      }
    };

    runInitialCheck();

    return () => {
      isMounted = false;
    };
  }, [fetchMyListings]);

  // Listen for reset custom event (e.g., from Navbar "Add Listing" button)
  useEffect(() => {
    const handleReset = () => {
      router.push("/my-listings/create");
    };

    window.addEventListener("reset-add-listing-form", handleReset);
    return () => window.removeEventListener("reset-add-listing-form", handleReset);
  }, [router]);

  const handleBackToOptions = () => {
    router.push("/my-listings/create");
  };

  const totalListings = myListingsPagination?.total ?? myListings.length;
  const hasReachedLimit = totalListings >= MAX_LISTING_LIMIT;

  // 1. Loading State: Only block the screen during initial limit verification on mount
  if (isCheckingLimit) {
    return (
      <section className="w-full py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[420px] text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#0066F9] animate-spin" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-gray-900 font-roboto-serif">
              Checking listing limit...
            </h3>
            <p className="text-sm text-gray-500">
              Verifying your listing allowance before proceeding.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // 2. Error State: If the count check failed, show error with retry option
  if (myListingsError && !loadingMyListings && totalListings === 0) {
    return (
      <section className="w-full py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="w-full max-w-lg mx-auto bg-white rounded-3xl p-8 border border-rose-100 shadow-sm text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 font-roboto-serif">
              Unable to Verify Listing Limit
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              {myListingsError ||
                "Failed to retrieve your current listing count. Please check your network connection and try again."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsCheckingLimit(true);
                loadListingStatus();
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0066F9] hover:bg-blue-700 text-white rounded-full font-medium text-sm transition-all cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 3. Limit Reached State: Display dedicated limit UI if user has reached max allowed listings
  if (hasReachedLimit) {
    return (
      <div className="w-full">
        <ListingLimitReached
          totalCount={totalListings}
          maxLimit={MAX_LISTING_LIMIT}
        />
      </div>
    );
  }

  // 4. If invalid type, render nothing while redirecting
  if (!isValidType) {
    return null;
  }

  // 5. Render Creation Form based on [type] parameter
  return (
    <div className="w-full">
      {activeType === "property" && (
        <PropertyCreationForm onBack={handleBackToOptions} />
      )}

      {activeType === "requirment-room" && (
        <FlatmateCreationForm1 onBack={handleBackToOptions} />
      )}

      {activeType === "requirment-flatmate" && (
        <FlatmateCreationForm2 onBack={handleBackToOptions} />
      )}
    </div>
  );
}
