"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { fetchUserListingCountApi } from "@/lib/apiServices";

const GUEST_DELAY_MS = 4_000;
const AUTHENTICATED_DELAY_MS = 4_000;

const isAllowedRoute = (pathname: string | null): boolean => {
  if (!pathname) return false;
  return (
    pathname === "/" ||
    pathname === "/listing" ||
    pathname.startsWith("/listing/")
  );
};

export function useListingRecall() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isInitialized,
    isAuthenticated,
    user,
    profile,
    checkProfileCompletionStatus,
  } = useAuthStore();

  const [openedForKey, setOpenedForKey] = useState<string | null>(null);
  const hasShownOnVisitRef = useRef(false);
  const listingCountCacheRef = useRef<{ userId: string; total: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const userId = isAuthenticated ? user?._id : undefined;
  const sessionKey = userId || "guest";
  const allowedRoute = isAllowedRoute(pathname);

  const dismiss = useCallback(() => {
    clearPendingTimer();
    hasShownOnVisitRef.current = true;
    setOpenedForKey(null);
  }, [clearPendingTimer]);

  const navigateToAction = useCallback(() => {
    const targetUrl = isAuthenticated
      ? "/my-listings/create"
      : "/login?redirect=/my-listings/create";
    dismiss();
    router.push(targetUrl);
  }, [dismiss, isAuthenticated, router]);

  useEffect(() => {
    clearPendingTimer();

    // Invalidate cached listing count when user visits listing management routes
    // so creating/deleting a listing takes effect immediately on returning to Home/Listing.
    if (pathname === "/my-listings" || pathname?.startsWith("/my-listings/")) {
      listingCountCacheRef.current = null;
    }

    if (!isInitialized || !allowedRoute) {
      return;
    }

    if (isAuthenticated && !userId) {
      return;
    }

    if (!isAuthenticated) {
      listingCountCacheRef.current = null;
    } else if (
      listingCountCacheRef.current &&
      listingCountCacheRef.current.userId !== userId
    ) {
      listingCountCacheRef.current = null;
    }

    if (hasShownOnVisitRef.current) {
      return;
    }

    let cancelled = false;

    const scheduleOpen = (delayMs: number) => {
      clearPendingTimer();
      timerRef.current = setTimeout(() => {
        if (cancelled || hasShownOnVisitRef.current) return;
        hasShownOnVisitRef.current = true;
        setOpenedForKey(sessionKey);
      }, delayMs);
    };

    if (!isAuthenticated) {
      scheduleOpen(GUEST_DELAY_MS);
      return () => {
        cancelled = true;
        clearPendingTimer();
      };
    }

    const currentUserId = userId!;

    const evaluateAuthenticatedEligibility = async () => {
      const onboardingComplete =
        profile?.completedOnce === true || (await checkProfileCompletionStatus());

      if (cancelled || !onboardingComplete || hasShownOnVisitRef.current) {
        return;
      }

      let totalListings: number;

      if (listingCountCacheRef.current?.userId === currentUserId) {
        totalListings = listingCountCacheRef.current.total;
      } else {
        totalListings = await fetchUserListingCountApi();
        if (totalListings >= 0) {
          listingCountCacheRef.current = { userId: currentUserId, total: totalListings };
        }
      }

      if (cancelled || totalListings !== 0 || hasShownOnVisitRef.current) {
        return;
      }

      scheduleOpen(AUTHENTICATED_DELAY_MS);
    };

    evaluateAuthenticatedEligibility();

    return () => {
      cancelled = true;
      clearPendingTimer();
    };
  }, [
    pathname,
    isInitialized,
    isAuthenticated,
    userId,
    sessionKey,
    profile?.completedOnce,
    allowedRoute,
    checkProfileCompletionStatus,
    clearPendingTimer,
  ]);

  return {
    isOpen: allowedRoute && openedForKey === sessionKey,
    dismiss,
    navigateToAction,
  };
}
