"use client";

import { useCallback, useEffect, useState } from "react";
import { getMyListingsApi } from "@/lib/apiServices";

export const MAX_LISTING_LIMIT = 3;

async function fetchListingCountResult(): Promise<{
  total: number | null;
  error: string | null;
}> {
  try {
    const res = await getMyListingsApi({ page: 1, limit: 1 });
    const data = res?.data;

    if (!res?.success || !data) {
      return {
        total: null,
        error: res?.message || "Failed to retrieve your current listing count.",
      };
    }

    const total =
      typeof data.pagination?.total === "number"
        ? data.pagination.total
        : typeof data.total === "number"
          ? data.total
          : Array.isArray(data.listings)
            ? data.listings.length
            : 0;

    return { total, error: null };
  } catch (err: unknown) {
    const axiosErr = err as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    return {
      total: null,
      error:
        axiosErr?.response?.data?.message ||
        axiosErr?.message ||
        "Failed to retrieve your current listing count. Please check your network connection and try again.",
    };
  }
}

export function useListingLimitCheck(enabled = true) {
  const [totalListings, setTotalListings] = useState<number | null>(null);
  const [isCheckingLimit, setIsCheckingLimit] = useState(enabled);
  const [limitError, setLimitError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let isMounted = true;

    const runCheck = async () => {
      const result = await fetchListingCountResult();
      if (!isMounted) return;

      if (result.total !== null) {
        setTotalListings(result.total);
        setLimitError(null);
      } else {
        setLimitError(result.error);
      }
      setIsCheckingLimit(false);
    };

    runCheck();

    const handleFocus = () => {
      runCheck();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, [enabled]);

  const retryCheck = useCallback(async () => {
    if (!enabled) return;
    setIsCheckingLimit(true);
    setLimitError(null);

    const result = await fetchListingCountResult();
    if (result.total !== null) {
      setTotalListings(result.total);
      setLimitError(null);
    } else {
      setLimitError(result.error);
    }
    setIsCheckingLimit(false);
  }, [enabled]);

  const resolvedTotal = totalListings ?? 0;

  return {
    totalListings: resolvedTotal,
    maxLimit: MAX_LISTING_LIMIT,
    hasReachedLimit: totalListings !== null && resolvedTotal >= MAX_LISTING_LIMIT,
    isCheckingLimit,
    limitError: totalListings === null ? limitError : null,
    retryCheck,
  };
}
