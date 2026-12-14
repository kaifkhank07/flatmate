"use client";

import React, { useState, useEffect } from "react";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useListingLimitCheck } from "@/hooks/useListingLimitCheck";
import ListingOptionSelector from "@/components/listing/personal/create/ListingOptionSelector";
import ListingLimitReached from "@/components/listing/personal/create/ListingLimitReached";

export default function CreateListingPage() {
  const [resetKey, setResetKey] = useState(0);

  const {
    totalListings,
    maxLimit,
    hasReachedLimit,
    isCheckingLimit,
    limitError,
    retryCheck,
  } = useListingLimitCheck(true);

  useEffect(() => {
    const handleReset = () => {
      setResetKey((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.addEventListener("reset-add-listing-form", handleReset);
    return () => window.removeEventListener("reset-add-listing-form", handleReset);
  }, []);

  // 1. Loading State: Block rendering options until initial limit check completes
  if (isCheckingLimit) {
    return (
      <main className="w-full min-h-screen pt-8 sm:pt-20">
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
      </main>
    );
  }

  // 2. Error State: If the count check failed on the selection screen, show error with retry option
  if (limitError) {
    return (
      <main className="w-full min-h-screen pt-8 sm:pt-20">
        <section className="w-full py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
          <div className="w-full max-w-lg mx-auto bg-white rounded-3xl p-8 border border-rose-100 shadow-sm text-center space-y-6">
            <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 font-roboto-serif">
                Unable to Verify Listing Limit
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">{limitError}</p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={retryCheck}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0066F9] hover:bg-blue-700 text-white rounded-full font-medium text-sm transition-all cursor-pointer shadow-sm"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Try Again</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 3. Limit Reached State: Display dedicated limit UI if user has reached max allowed listings
  if (hasReachedLimit) {
    return (
      <main className="w-full min-h-screen pt-8 sm:pt-20" key={resetKey}>
        <ListingLimitReached totalCount={totalListings} maxLimit={maxLimit} />
      </main>
    );
  }

  // 4. Normal Selection State (fewer than maxLimit listings): Display options
  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20" key={resetKey}>
      <ListingOptionSelector />
    </main>
  );
}
