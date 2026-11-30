"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Phone, MessageSquare } from "lucide-react";
import { getMediaUrl } from "@/lib/api";
import { CallModal, ChatModal } from "@/components/listing/shared/modals";
import { useMobileNavbarStore } from "@/store/useMobileNavbarStore";

export interface StickyMobileContactActionProps {
  isOwner?: boolean;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  listing?: any;
  userObj?: any;
  listingData?: any;
  targetId?: string;
  targetType?: "property" | "flatmaterequirement";
  name?: string;
  userMobile?: string;
  userImage?: string;
  className?: string;
}

export default function StickyMobileContactAction({
  isOwner = false,
  sentinelRef,
  listing,
  userObj: propUserObj,
  listingData,
  targetId: propTargetId,
  targetType: propTargetType,
  name: propName,
  userMobile: propUserMobile,
  userImage: propUserImage,
  className = "",
}: StickyMobileContactActionProps) {
  // If the current user owns this listing, do not render contact actions
  if (isOwner) {
    return null;
  }

  const [showCallModal, setShowCallModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);

  const stickyBarRef = useRef<HTMLDivElement>(null);
  const [isSectionInView, setIsSectionInView] = useState(false);

  // Synchronized state from MobileNavbar
  const isMobileNavbarVisible = useMobileNavbarStore((s) => s.isMobileNavbarVisible);
  const mobileNavbarHeight = useMobileNavbarStore((s) => s.mobileNavbarHeight);
  const isNearTop = useMobileNavbarStore((s) => s.isNearTop);

  // Contact resolution logic
  const userObj = propUserObj || listing?.userId || listing?.ownerId;
  const ownerId = typeof userObj === "object" ? userObj?._id : userObj;

  const targetId = propTargetId || listing?._id || "";

  const targetType =
    propTargetType ||
    (listing?.postType ? "flatmaterequirement" : "property");

  const name =
    propName ||
    listingData?.name ||
    userObj?.name ||
    "Property Owner";

  const userMobile =
    propUserMobile ||
    listingData?.userMobile ||
    userObj?.mobile ||
    userObj?.contact ||
    "+91 98765 43210";

  const uAny = userObj as any;
  const rawImage =
    propUserImage !== undefined
      ? propUserImage
      : (typeof uAny?.image === "string" ? uAny.image : uAny?.image?.url) ||
      (typeof uAny?.profileImage === "string" ? uAny.profileImage : uAny?.profileImage?.url) ||
      (typeof uAny?.avatar === "string" ? uAny.avatar : uAny?.avatar?.image?.url) ||
      undefined;

  const userImage = rawImage ? (getMediaUrl(rawImage) || rawImage) : undefined;

  const handleCallClick = () => {
    setShowCallModal(true);
  };

  const handleChatClick = () => {
    setShowChatModal(true);
  };

  // Track whether the details section has come into view using IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const checkVisibility = (entry?: IntersectionObserverEntry) => {
      if (entry) {
        const inView = entry.isIntersecting || entry.boundingClientRect.top <= 100;
        setIsSectionInView(inView);
      } else if (sentinel) {
        const rect = sentinel.getBoundingClientRect();
        const inView = rect.top <= 100;
        setIsSectionInView(inView);
      }
    };

    // Initial check on mount
    checkVisibility();

    const observer = new IntersectionObserver(
      ([entry]) => {
        checkVisibility(entry);
      },
      {
        root: null,
        rootMargin: "-40px 0px 0px 0px",
        threshold: [0, 0.5, 1],
      }
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [sentinelRef]);

  // Determine whether the sticky contact action should be shown
  const shouldShow = isSectionInView && !isNearTop;

  // Synchronize sticky contact bar presence for other floating elements (e.g. ChatBot)
  useEffect(() => {
    const setOffset = useMobileNavbarStore.getState().setStickyContactOffset;
    setOffset(shouldShow ? 60 : 0);
    return () => {
      setOffset(0);
    };
  }, [shouldShow]);

  // Animate sticky contact bar using GSAP in exact sync with MobileNavbar
  useEffect(() => {
    const bar = stickyBarRef.current;
    if (!bar) return;

    if (!shouldShow) {
      // Hide smoothly below viewport
      gsap.to(bar, {
        y: 120,
        opacity: 0,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
        onComplete: () => {
          if (bar) bar.style.pointerEvents = "none";
        },
      });
      return;
    }

    // When details are visible:
    // If mobile navbar is visible -> position directly above it (-mobileNavbarHeight)
    // If mobile navbar is hidden  -> move to bottom of viewport (y: 0)
    const targetY = isMobileNavbarVisible ? -mobileNavbarHeight : 0;

    bar.style.pointerEvents = "auto";
    gsap.to(bar, {
      y: targetY,
      opacity: 1,
      duration: 0.35,
      ease: "power2.out",
      overwrite: "auto",
    });
  }, [shouldShow, isMobileNavbarVisible, mobileNavbarHeight]);

  return (
    <>
      <div
        ref={stickyBarRef}
        style={{ transform: "translateY(120px)", opacity: 0, pointerEvents: "none" }}
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border border-gray-200/80 px-4 py-2.5 transition-[padding] duration-300 ${!isMobileNavbarVisible ? "pb-[max(0.625rem,env(safe-area-inset-bottom))]" : "pb-2.5"
          } ${className}`}
      >
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-3 sm:gap-4 w-full">
            {/* Contact Owner */}
            <button
              type="button"
              onClick={handleCallClick}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-[#0066FF] hover:bg-blue-700 active:scale-[0.98] text-white font-medium text-sm sm:text-base rounded-full shadow-sm transition-all cursor-pointer"
            >
              <Phone className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 fill-white text-white" />
              <span>Call</span>
            </button>

            {/* Get Details */}
            <button
              type="button"
              onClick={handleChatClick}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-white hover:bg-blue-50/60 active:scale-[0.98] border-2 border-[#0066FF] text-[#0066FF] font-medium text-sm sm:text-base rounded-full shadow-sm transition-all cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#0066FF]" />
              <span>Chat</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CallModal
        isOpen={showCallModal}
        onClose={() => setShowCallModal(false)}
        name={name}
        userMobile={userMobile}
      />

      <ChatModal
        isOpen={showChatModal}
        onClose={() => setShowChatModal(false)}
        name={name}
        userImage={userImage}
        receiverId={ownerId}
        targetType={targetType}
        targetId={targetId}
      />
    </>
  );
}
