"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  MapPin,
  IndianRupee,
  Tv,
  Refrigerator,
  UtensilsCrossed,
  Wifi,
  Dumbbell,
  Wind,
  ShieldCheck,
  Flame,
  Zap,
  Shirt,
  Car,
  Sparkles,
  PartyPopper,
  CigaretteOff,
  Sun,
  Dog,
  Wine,
  Heart,
  Loader2,
} from "lucide-react";
import LineRoll from "@/components/utils/LineRoll";
import { useAssets } from "@/data/assets";
import { FlatmateRequirementItem } from "@/types/listing";
import { useListingStore } from "@/store/useListingStore";
import { useAuthStore } from "@/store/useAuthStore";
import { getMediaUrl } from "@/lib/api";
import { toggleWishlistApi, checkWishlistStatusApi, addRecentlyViewedApi } from "@/lib/apiServices";
import { ReportModal, WishlistLoginModal } from "@/components/listing/shared/modals";
import ListingMediaGallery from "@/components/listing/shared/ListingMediaGallery";
import RichTextRenderer from "@/components/listing/shared/RichTextRenderer";
import OwnerDetails from "./OwnerDetails";
import StickyMobileContactAction from "./StickyMobileContactAction";
import DetailSpecGrid, { DetailSpecItem, SpecSectionHeading } from "./DetailSpecGrid";

const getAmenityIcon = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes("tv") || lower.includes("television")) return <Tv className="w-6 h-6 text-amber-300 stroke-[2]" />;
  if (lower.includes("fridge") || lower.includes("refrigerator")) return <Refrigerator className="w-6 h-6 text-slate-100 stroke-[2]" />;
  if (lower.includes("kitchen") || lower.includes("cooking") || lower.includes("food")) return <UtensilsCrossed className="w-6 h-6 text-red-300 stroke-[2]" />;
  if (lower.includes("wifi") || lower.includes("internet")) return <Wifi className="w-6 h-6 text-emerald-300 stroke-[2]" />;
  if (lower.includes("gym") || lower.includes("fitness")) return <Dumbbell className="w-6 h-6 text-cyan-300 stroke-[2]" />;
  if (lower.includes("ac") || lower.includes("air condition")) return <Wind className="w-6 h-6 text-blue-300 stroke-[2]" />;
  if (lower.includes("parking")) return <Car className="w-6 h-6 text-purple-300 stroke-[2]" />;
  if (lower.includes("security") || lower.includes("cctv")) return <ShieldCheck className="w-6 h-6 text-yellow-300 stroke-[2]" />;
  if (lower.includes("geyser") || lower.includes("heater") || lower.includes("hot water")) return <Flame className="w-6 h-6 text-orange-400 stroke-[2]" />;
  if (lower.includes("power") || lower.includes("backup") || lower.includes("generator")) return <Zap className="w-6 h-6 text-yellow-400 stroke-[2]" />;
  if (lower.includes("washing") || lower.includes("laundry")) return <Shirt className="w-6 h-6 text-teal-300 stroke-[2]" />;
  return <Sparkles className="w-6 h-6 text-sky-300 stroke-[2]" />;
};

const getPreferenceVisual = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes("owl") || lower.includes("night")) return <span className="text-xl filter drop-shadow-sm select-none">🦉</span>;
  if (lower.includes("fitness") || lower.includes("gym")) return <Dumbbell className="w-6 h-6 text-cyan-300 stroke-[2.2]" />;
  if (lower.includes("party") || lower.includes("social")) return <PartyPopper className="w-6 h-6 text-yellow-300 stroke-[2.2]" />;
  if (lower.includes("smoker") || lower.includes("smoking")) return <CigaretteOff className="w-6 h-6 text-orange-400 stroke-[2.2]" />;
  if (lower.includes("early bird") || lower.includes("morning")) return <Sun className="w-6 h-6 text-amber-400 stroke-[2.2]" />;
  if (lower.includes("pet") || lower.includes("dog")) return <Dog className="w-6 h-6 text-amber-300 stroke-[2.2]" />;
  if (lower.includes("drink") || lower.includes("alcohol")) return <Wine className="w-6 h-6 text-purple-300 stroke-[2.2]" />;
  return <Heart className="w-6 h-6 text-rose-300 stroke-[2.2]" />;
};

interface FlatmateRequirementPropertyDetailsProps {
  listing: FlatmateRequirementItem;
  slug?: string;
  listingData?: any;
}

export default function FlatmateRequirementPropertyDetails({
  listing,
  listingData,
}: FlatmateRequirementPropertyDetailsProps) {
  const router = useRouter();
  const assets = useAssets();
  const { options } = useListingStore();
  const { user, isAuthenticated } = useAuthStore();
  const resolveImageUrl = (url?: string) => getMediaUrl(url);

  const [showReportModal, setShowReportModal] = useState(false);
  const [showWishlistLoginModal, setShowWishlistLoginModal] = useState(false);

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState<string | null>(null);
  const [isRentalSpecsExpanded, setIsRentalSpecsExpanded] = useState(false);

  const detailsSentinelRef = useRef<HTMLDivElement>(null);

  const targetId = listing._id;
  const targetType = "flatmaterequirement";

  useEffect(() => {
    if (!targetId) return;

    if (isAuthenticated) {
      addRecentlyViewedApi(targetType, targetId).catch(() => { });
    }

    if (!isAuthenticated) return;
    let isMounted = true;
    checkWishlistStatusApi(targetType, targetId)
      .then((res) => {
        if (isMounted && res.success && res.data) {
          setIsWishlisted(res.data.isWishlisted);
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, targetId]);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      setShowWishlistLoginModal(true);
      return;
    }
    if (!targetId || wishlistLoading) return;

    setWishlistLoading(true);
    try {
      const res = await toggleWishlistApi(targetType, targetId);
      if (res.success && res.data) {
        setIsWishlisted(res.data.wishlisted);
        setWishlistMessage(res.data.wishlisted ? "Added to wishlist!" : "Removed from wishlist");
      } else {
        setWishlistMessage(res.message || "Failed to update wishlist");
      }
    } catch (err: any) {
      setWishlistMessage(err.message || "Failed to update wishlist");
    } finally {
      setWishlistLoading(false);
      setTimeout(() => setWishlistMessage(null), 3000);
    }
  };

  const userObj = listing.userId;
  const ownerId = typeof userObj === "object" ? userObj?._id : userObj;
  const isOwner = Boolean(user?._id && ownerId && String(user._id) === String(ownerId));
  const name = listingData?.name || userObj?.name || "Requirement Creator";
  const occupation = listingData?.occupation || (userObj as any)?.occupation;
  const gender = listingData?.gender || (userObj as any)?.gender;
  const userMobile = listingData?.userMobile || userObj?.mobile || userObj?.contact || "+91 98765 43210";
  const uAny = userObj as any;
  const userImage =
    (typeof uAny?.image === "string" ? uAny.image : uAny?.image?.url) ||
    (typeof uAny?.profileImage === "string" ? uAny.profileImage : uAny?.profileImage?.url) ||
    (typeof uAny?.avatar === "string" ? uAny.avatar : uAny?.avatar?.image?.url) ||
    undefined;

  const postTitle = listing.title || listingData?.pgName || "Looking for Room / Flat";
  const categoryHeader = "LOOKING FOR ROOM";

  let locationText = "Location N/A";
  if (typeof listing.location === "object" && listing.location) {
    locationText = listing.location.formattedAddress || listing.location.city || "Location N/A";
  } else if (typeof listing.location === "string") {
    locationText = listing.location;
  }

  const rentVal = typeof listing.rent === "number" ? listing.rent : (listing as any).budget || 0;
  const rentFormatted = rentVal ? `${rentVal.toLocaleString("en-IN")}` : "N/A";
  const depositVal = typeof listing.securityDeposit === "number" ? listing.securityDeposit : 0;
  const depositFormatted = depositVal ? `${depositVal.toLocaleString("en-IN")}` : "N/A";

  const genderPreference = listing.genderPreference
    ? listing.genderPreference.charAt(0).toUpperCase() + listing.genderPreference.slice(1)
    : "Any";
  const occupationPreference = listing.occupationPreference
    ? listing.occupationPreference.replace(/_/g, " ").charAt(0).toUpperCase() + listing.occupationPreference.replace(/_/g, " ").slice(1)
    : "Any";
  const availableFromDate = listing.availableFrom
    ? new Date(listing.availableFrom).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "Immediate";

  // Images
  const rawImages = listing.images || listingData?.images || [];
  const imageList = Array.isArray(rawImages) && rawImages.length > 0
    ? rawImages
      .map((img: any) => {
        if (!img) return null;
        if (typeof img === "string") return resolveImageUrl(img);
        return resolveImageUrl(img.url);
      })
      .filter(Boolean) as string[]
    : [];

  // User Preferences
  const rawPreferences = listing.userPreferences || listingData?.lifestylePreferences || [];
  const preferencesList: { _id?: string; name: string; image?: string }[] = [];
  if (Array.isArray(rawPreferences) && rawPreferences.length > 0) {
    rawPreferences.forEach((item: any) => {
      let pName = "";
      let imgUrl: string | undefined;
      let pId: string | undefined;
      if (typeof item === "string") {
        pId = item;
        const matched = options.lifestylePreferences.find(
          (opt) => opt._id === item || opt.name.toLowerCase() === item.toLowerCase()
        );
        pName = matched ? matched.name : item;
        imgUrl = matched ? (typeof matched.image === "string" ? matched.image : matched.image?.url) : undefined;
      } else if (item && typeof item === "object") {
        pId = item._id;
        pName = item.name || "Preference";
        imgUrl = item.image?.url || (typeof item.image === "string" ? item.image : undefined);
      }
      if (pName) preferencesList.push({ _id: pId, name: pName, image: resolveImageUrl(imgUrl) });
    });
  }

  // Amenities
  const rawAmenities = listing.amenities || listingData?.amenities || [];
  const amenitiesList: { _id?: string; name: string; image?: string }[] = [];
  if (Array.isArray(rawAmenities) && rawAmenities.length > 0) {
    rawAmenities.forEach((item: any) => {
      let aName = "";
      let imgUrl: string | undefined;
      let aId: string | undefined;
      if (typeof item === "string") {
        aId = item;
        const matched = options.amenities.find(
          (opt) => opt._id === item || opt.name.toLowerCase() === item.toLowerCase()
        );
        aName = matched ? matched.name : item;
        imgUrl = matched ? (matched.image?.url || (typeof matched.image === "string" ? matched.image : undefined)) : undefined;
      } else if (item && typeof item === "object") {
        aId = item._id;
        aName = item.name || "Amenity";
        imgUrl = item.image?.url || (typeof item.image === "string" ? item.image : undefined);
      }
      if (aName) amenitiesList.push({ _id: aId, name: aName, image: resolveImageUrl(imgUrl) });
    });
  }

  const description = listing.description || "Flatmate requirement for existing property.";

  const rentalSpecItems: DetailSpecItem[] = [
    {
      key: "occupancyPreference",
      label: "Occupancy Preference",
      value: listing.occupancyPreference ? listing.occupancyPreference.replace(/_/g, " ") : "Any",
      iconSrc: assets.details5,
      valueClassName: "capitalize",
    },
    {
      key: "approxRent",
      label: "Approx Rent (₹/mo)",
      value: rentVal ? `₹ ${rentFormatted}` : rentFormatted,
      iconSrc: assets.details9,
      highlighted: true,
    },
    {
      key: "moveInDate",
      label: "Move-in Date",
      value: availableFromDate,
      iconSrc: assets.details12,
    },
  ];

  return (
    <section className="w-full py-4 md:py-6 lg:py-8 px-4 sm:px-6 lg:px-16 overflow-hidden">
      {/* Top Image Gallery */}
      {/* {imageList.length > 0 && (
        <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto mb-6 sm:mb-8 md:mb-10">
          <ListingMediaGallery images={imageList} title={postTitle} />
        </div>
      )} */}

      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto rounded-[32px] sm:rounded-[40px] border-1 border-gray-200 drop-shadow-md p-5 sm:p-7 md:p-9 lg:p-10 transition-all bg-white overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center md:items-start gap-6 md:gap-8 lg:gap-10 w-full min-w-0">

          {/* LEFT SIDE / TOP (Mobile): Creator Avatar & Action Buttons */}
          <OwnerDetails
            userObj={userObj}
            listingData={listingData}
            targetId={listing._id}
            targetType="flatmaterequirement"
            name={name}
            occupation={occupation}
            gender={gender}
            userMobile={userMobile}
            userImage={userImage}
            isOwner={isOwner}
          />

          {/* RIGHT SIDE: Flatmate Requirement Info */}
          <div className="flex-1 w-full min-w-0 space-y-5 sm:space-y-6 md:space-y-7">
            {/* SECTION 1: REQUIREMENT OVERVIEW */}
            <hr className="lg:hidden border-gray-200 border-t my-1.5 sm:my-2" />

            <div className="space-y-3 sm:space-y-3.5 min-w-0">
              <p className="text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                REQUIREMENT OVERVIEW
              </p>

              {/* Header */}
              <div className="relative flex items-start justify-between gap-4 min-w-0">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-black text-xl sm:text-2xl md:text-3xl font-regular break-words">
                      {postTitle}
                    </h1>
                    {/* {listing.postedBy && (
                      <span className="hidden lg:block px-3 py-0.5 rounded-full text-xs font-medium capitalize bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                        Posted by {listing.postedBy}
                      </span>
                    )} */}
                  </div>
                  <p className="text-gray-500 text-sm sm:text-base font-regular break-words">
                    {categoryHeader}
                  </p>

                  {/* <div className="inline-flex items-center gap-2 mt-2 px-3.5 py-2.5 rounded-full bg-blue-50 border border-blue-200 text-brand-blue">
                    <span className="text-base sm:text-lg lg:text-xl font-medium leading-none">
                      Approx.
                    </span>
                    <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-[1.75px] border-brand-blue">
                      <IndianRupee size={12} strokeWidth={2.5} className="text-brand-blue" />
                    </span>
                    <span className="text-base sm:text-lg lg:text-xl font-medium leading-none">
                      {rentFormatted}
                    </span>
                    {rentVal > 0 && (
                      <span className="text-xs sm:text-sm font-medium leading-none">
                        / Month
                      </span>
                    )}
                  </div> */}
                </div>

                {/* Wishlist Button */}
                {!isOwner && (
                  <div className="absolute right-0 bottom-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleWishlist}
                      disabled={wishlistLoading}
                      className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full border text-xs sm:text-sm font-medium transition-all active:scale-95 cursor-pointer ${isWishlisted
                        ? "bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100"
                        : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:text-rose-600"
                        }`}
                      title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                    >
                      {wishlistLoading ? (
                        <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-rose-500" />
                      ) : (
                        <Heart className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${isWishlisted ? "fill-rose-500 text-rose-500" : "text-gray-400 group-hover:text-rose-500"}`} />
                      )}
                      <span className="hidden sm:inline">{isWishlisted ? "Wishlisted" : "Add to Wishlist"}</span>
                    </button>
                    {wishlistMessage && (
                      <div className="absolute right-0 top-full mt-1.5 px-3 py-1 bg-slate-800 text-white text-xs rounded-md shadow-md whitespace-nowrap z-10 animate-in fade-in duration-200">
                        {wishlistMessage}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:gap-4 pt-0.5 min-w-0">
                <div className="min-w-0">
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Location</span>
                  <div className="flex items-start gap-1.5 text-gray-800 text-sm sm:text-base font-medium mt-0.5 min-w-0">
                    <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span className="break-words min-w-0">{locationText}</span>
                  </div>
                </div>

                {/* <div>
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Title</span>
                  <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">{postTitle}</p>
                </div> */}
              </div>
            </div>

            <hr className="border-gray-200 border-t my-1.5 sm:my-2" />

            {/* SECTION 2: RENTAL SPECIFICATIONS */}
            <div className="relative min-w-0">
              {/* Sentinel for sticky mobile contact action */}
              <div ref={detailsSentinelRef} className="lg:hidden absolute top-0 left-0 h-0 w-full pointer-events-none" />

              <div className="space-y-3 sm:space-y-3.5 min-w-0">
                <SpecSectionHeading
                  title="RENTAL SPECIFICATIONS"
                  itemCount={rentalSpecItems.length}
                  isExpanded={isRentalSpecsExpanded}
                  onToggle={() => setIsRentalSpecsExpanded((prev) => !prev)}
                  ariaLabelPrefix="rental specifications"
                />

                <DetailSpecGrid
                  items={rentalSpecItems}
                  mobileExpanded={isRentalSpecsExpanded}
                />
              </div>
            </div>

            <hr className="border-gray-200 border-t my-1.5 sm:my-2" />

            {/* SECTION 3: PREFERENCES */}
            <div className="space-y-3 sm:space-y-3.5">
              <h2 className="text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                PREFERENCES
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 pt-0.5">
                <div>
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Gender Preference</span>
                  <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-0.5">{genderPreference}</p>
                </div>

                <div>
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Occupation Preference</span>
                  <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-0.5">{occupationPreference}</p>
                </div>
              </div>

              <hr className="border-gray-200 border-t my-1.5 sm:my-2" />

              {/* Description */}
              <div className="space-y-1.5 pt-1 min-w-0">
                <span className="block text-gray-500 text-xs sm:text-sm font-medium">Description</span>
                <div className="mt-0.5 min-w-0 break-words">
                  <RichTextRenderer content={description} />
                </div>
              </div>

              {/* Lifestyle Preferences */}
              {preferencesList.length > 0 && (
                <div className="space-y-2 pt-1">
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">
                    Lifestyle Preferences ({preferencesList.length} selected)
                  </span>

                  <div className="flex flex-wrap items-start gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 pt-0.5">
                    {preferencesList.map((pref, idx) => (
                      <div
                        key={pref._id || idx}
                        className="flex w-[64px] min-w-0 flex-col items-center sm:w-20 md:w-24"
                      >
                        <div className="relative h-10 w-14 sm:h-14 sm:w-20 md:h-16 md:w-24">
                          <div className="absolute bottom-0 left-0 h-7 w-full rounded-full bg-accent sm:h-10 md:h-11" />

                          <div className="absolute left-1/2 -top-1 z-10 -translate-x-1/2 sm:-top-2">
                            {pref.image ? (
                              <Image
                                src={pref.image}
                                alt={pref.name}
                                width={56}
                                height={56}
                                unoptimized={pref.image.startsWith("http://")}
                                className="h-9 w-9 object-contain sm:h-12 sm:w-12 md:h-14 md:w-14"
                              />
                            ) : (
                              getPreferenceVisual(pref.name)
                            )}
                          </div>
                        </div>

                        <span className="mt-1.5 w-full break-words text-center text-[11px] font-normal leading-tight text-gray-500 capitalize sm:text-sm md:text-base">
                          {pref.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 4: MEDIA ASSETS MANAGEMENT (Conditional) */}
            {/* {imageList.length > 0 && (
              <>
                <hr className="border-gray-200 border-t my-4" />
                <div className="space-y-4">
                  <h3 className="text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                    Property Gallery
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm">
                    Photos uploaded for this requirement ({imageList.length})
                  </p>
                </div>
              </>
            )} */}

            {/* Contact Action & Report Footer */}
            {!isOwner && (
              <>
                <hr className="border-gray-200 border-t my-1.5 sm:my-2" />
                <div className="pt-1 text-base sm:text-lg lg:text-xl font-semibold text-gray-900 flex items-center gap-1.5 flex-wrap">
                  <span>Found Wrong Information?</span>
                  <button
                    type="button"
                    onClick={() => setShowReportModal(true)}
                    className="text-[#0066FF] cursor-pointer font-semibold transition-all"
                  >
                    <LineRoll text="Report Listing" lineClassName="bg-[#0066FF]" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        targetType="flatmaterequirement"
        targetId={listing._id}
        ownerId={ownerId ? String(ownerId) : undefined}
      />

      <WishlistLoginModal
        isOpen={showWishlistLoginModal}
        onClose={() => setShowWishlistLoginModal(false)}
      />

      {/* Sticky Mobile Contact Action Bar */}
      <StickyMobileContactAction
        listing={listing}
        userObj={userObj}
        listingData={listingData}
        targetId={listing._id}
        targetType="flatmaterequirement"
        name={name}
        userMobile={String(userMobile)}
        userImage={userImage}
        isOwner={isOwner}
        sentinelRef={detailsSentinelRef}
      />
    </section>
  );
}
