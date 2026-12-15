"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  MapPin,
  IndianRupee,
  Dumbbell,
  PartyPopper,
  CigaretteOff,
  Sun,
  Dog,
  Wine,
  Heart,
  Sparkles,
  Tv,
  Refrigerator,
  UtensilsCrossed,
  Wifi,
  Wind,
  ShieldCheck,
  Flame,
  Zap,
  Shirt,
  Car,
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

interface FlatmateRequirementPartnerDetailsProps {
  listing: FlatmateRequirementItem;
  slug?: string;
  listingData?: any;
}

export default function FlatmateRequirementPartnerDetails({
  listing,
  listingData,
}: FlatmateRequirementPartnerDetailsProps) {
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
  const [isRoomSpecsExpanded, setIsRoomSpecsExpanded] = useState(false);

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
  const name = listingData?.name || userObj?.name || "Roommate Seeker";
  const occupation = listingData?.occupation || (userObj as any)?.occupation;
  const gender = listingData?.gender || (userObj as any)?.gender;
  const userMobile = listingData?.userMobile || userObj?.mobile || userObj?.contact || "+91 98765 43210";
  const uAny = userObj as any;
  const userImage =
    (typeof uAny?.image === "string" ? uAny.image : uAny?.image?.url) ||
    (typeof uAny?.profileImage === "string" ? uAny.profileImage : uAny?.profileImage?.url) ||
    (typeof uAny?.avatar === "string" ? uAny.avatar : uAny?.avatar?.image?.url) ||
    undefined;

  const postTitle = listing.title || listingData?.pgName || "Looking for Flatmate / Partner";
  const pType = (listing as any).propertyType || "flatmate";
  const pTypeStr =
    typeof pType === "object"
      ? (pType.category || pType.type || "").replace(/_/g, " ")
      : String(pType).replace(/_/g, " ");
  const furnishing = listing.furnishing || "semi_furnished";
  const categoryHeader = `LOOKING FOR ${pTypeStr.toUpperCase()} | ${furnishing.replace(/_/g, " ").toUpperCase()}`;

  let locationText = "Location N/A";
  if (typeof listing.location === "object" && listing.location) {
    locationText = listing.location.formattedAddress || listing.location.city || "Location N/A";
  } else if (typeof listing.location === "string") {
    locationText = listing.location;
  }

  const areaVal = typeof listing.area === "number" ? listing.area : 0;
  const areaFormatted = areaVal ? `${areaVal.toLocaleString("en-IN")}` : "N/A";
  const rentVal = typeof listing.rent === "number" ? listing.rent : (listing as any).budget || 0;
  const monthlyRent = rentVal ? `${rentVal.toLocaleString("en-IN")}` : "N/A";
  const depositVal = typeof listing.securityDeposit === "number" ? listing.securityDeposit : 0;
  const deposit = depositVal ? `${depositVal.toLocaleString("en-IN")}` : "N/A";

  let parkingText = "Available";
  const parkingObj = listing.parking as any;
  if (typeof parkingObj === "boolean") {
    parkingText = parkingObj ? "Available" : "Not Available";
  } else if (parkingObj && typeof parkingObj === "object" && parkingObj.available !== undefined) {
    parkingText = parkingObj.available ? "Available" : "Not Available";
  }

  let maintenanceChargesText = "Included in Rent";
  if (listing.maintenanceCharges?.amount) {
    maintenanceChargesText = `${listing.maintenanceCharges.amount.toLocaleString("en-IN")}`;
  }

  let maintenanceFrequencyText = "Monthly";
  const rawFreq = listing.maintenanceCharges?.frequency;
  if (rawFreq) {
    if (rawFreq === "included") maintenanceFrequencyText = "Included in Rent";
    else if (rawFreq === "one_time") maintenanceFrequencyText = "One Time";
    else maintenanceFrequencyText = rawFreq.charAt(0).toUpperCase() + rawFreq.slice(1);
  }

  const genderPreference = listing.genderPreference
    ? listing.genderPreference.charAt(0).toUpperCase() + listing.genderPreference.slice(1)
    : "Any";
  const occupationPreference = listing.occupationPreference
    ? listing.occupationPreference.replace(/_/g, " ").charAt(0).toUpperCase() + listing.occupationPreference.slice(1).replace(/_/g, " ")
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

  // Lifestyle Preferences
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

  const description = listing.description || "Partner requirement for flatshare/roomshare.";

  const roomSpecItems: DetailSpecItem[] = [
    {
      key: "occupancy",
      label: "Occupancy",
      value: listing.occupancyPreference ? listing.occupancyPreference.replace(/_/g, " ") : "Any",
      iconSrc: assets.details5,
      valueClassName: "capitalize",
    },
    {
      key: "furnishing",
      label: "Furnishing Status",
      value: listing.furnishing ? listing.furnishing.replace(/_/g, " ") : "N/A",
      iconSrc: assets.details3,
      valueClassName: "capitalize",
    },
    {
      key: "rentAmount",
      label: "Rent Amount (₹/mo)",
      value: rentVal ? `₹ ${monthlyRent}` : monthlyRent,
      iconSrc: assets.details9,
      highlighted: true,
    },
    {
      key: "securityDeposit",
      label: "Security Deposit (₹)",
      value: deposit,
      iconSrc: assets.details10,
    },
    {
      key: "brokerage",
      label: "Brokerage Applicable",
      value: listing.brokerage ? "Yes" : "No",
      iconSrc: assets.details11,
    },
    {
      key: "availableFrom",
      label: "Available From",
      value: availableFromDate,
      iconSrc: assets.details12,
    },
    ...(listing.maintenanceCharges?.amount
      ? [
        {
          key: "maintenanceCharges",
          label: "Maintenance Charges (₹)",
          value: `₹ ${maintenanceChargesText}`,
          iconSrc: assets.details10,
        },
        ...(listing.maintenanceCharges?.frequency
          ? [
            {
              key: "maintenanceFrequency",
              label: "Maintenance Frequency",
              value: maintenanceFrequencyText,
              iconSrc: assets.details10,
            },
          ]
          : []),
      ]
      : []),
  ];

  return (
    <section className="w-full py-4 md:py-6 lg:py-8 px-4 sm:px-6 lg:px-16 overflow-hidden">

      {/* Top Image Gallery */}
      {imageList.length > 0 && (
        <div className="lg:hidden w-full max-w-8xl 3xl:max-w-[1450px] mx-auto mb-4 sm:mb-6 md:mb-7">
          <ListingMediaGallery images={imageList} title={postTitle} />
        </div>
      )}


      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto rounded-[32px] sm:rounded-[40px] border-1 border-gray-200 drop-shadow-md p-5 sm:p-7 md:p-9 lg:p-10 transition-all bg-white overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center md:items-start gap-6 md:gap-8 lg:gap-10 w-full min-w-0">

          {/* LEFT SIDE / TOP (Mobile): Seeker Avatar & Action Buttons */}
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

          {/* RIGHT SIDE: Partner Requirement Info */}
          <div className="flex-1 w-full min-w-0 space-y-5 sm:space-y-6 md:space-y-7">
            {/* SECTION 1: REQUIREMENT OVERVIEW */}
            <hr className="lg:hidden border-gray-200 border-t my-1.5 sm:my-2" />

            <div className="space-y-3 sm:space-y-3.5 min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                <span>REQUIREMENT OVERVIEW</span>
                {listing.postedBy && (
                  <span className="lg:hidden inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium capitalize bg-blue-50 text-blue-700 border border-blue-200 shrink-0 tracking-normal">
                    Posted by {listing.postedBy}
                  </span>
                )}
              </p>

              {/* Header */}
              <div className="relative flex items-start justify-between gap-4 min-w-0">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-black text-xl sm:text-2xl md:text-3xl font-regular break-words">
                      {postTitle}
                    </h1>
                    {listing.postedBy && (
                      <span className="hidden lg:block px-3 py-0.5 rounded-full text-xs font-medium capitalize bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                        Posted by {listing.postedBy}
                      </span>
                    )}
                  </div>
                  <p className="text-gray-500 text-sm sm:text-base font-regular break-words">
                    {categoryHeader}
                  </p>

                  <div className="inline-flex items-center gap-2 mt-2 px-3.5 py-2.5 rounded-full bg-blue-50 border border-blue-200 text-brand-blue">
                    <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-[1.75px] border-brand-blue">
                      <IndianRupee size={12} strokeWidth={2.5} className="text-brand-blue" />
                    </span>
                    <span className="text-base sm:text-lg lg:text-xl font-medium leading-none">
                      {monthlyRent}
                    </span>
                    {rentVal > 0 && (
                      <span className="text-xs sm:text-sm font-medium leading-none">
                        / Month
                      </span>
                    )}
                  </div>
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

            {/* SECTION 2: MEDIA ASSETS MANAGEMENT (Conditional) */}
            {imageList.length > 0 && (
              <div className="hidden lg:block min-w-0 w-full">
                <hr className="border-gray-200 border-t my-1.5 sm:my-2" />
                <div className="space-y-3 sm:space-y-3.5 min-w-0 w-full">
                  <h2 className="text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                    Room Gallery
                  </h2>

                  {imageList.length > 0 && (
                    <div className="w-full min-w-0 mb-2 sm:mb-3 md:mb-4">
                      <ListingMediaGallery images={imageList} title={postTitle} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* <hr className="border-gray-200 border-t my-4" /> */}

            {/* SECTION 3: SPACE DETAILS */}
            {/* <div className="space-y-4">
              <h3 className="text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                SPACE DETAILS
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 pt-1">
                <div>
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Area (sq.ft)</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-accent">
                      <LandPlot size={13} strokeWidth={2} className="text-accent" />
                    </span>
                    <span className="text-black text-sm sm:text-base md:text-lg font-medium">{areaFormatted}</span>
                  </div>
                </div>

                <div>
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Furnishing Status</span>
                  <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                    {listing.furnishing ? listing.furnishing.replace(/_/g, " ") : "N/A"}
                  </p>
                </div>

                <div>
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Parking Facility</span>
                  <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">{parkingText}</p>
                </div>

                {listing.propertyDetails?.bedrooms && (
                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Bedrooms / BHK</span>
                    <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 uppercase">
                      {listing.propertyDetails.bedrooms.replace(/_/g, " ")}
                    </p>
                  </div>
                )}

                {listing.propertyDetails?.facing && (
                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Facing</span>
                    <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                      {listing.propertyDetails.facing.replace(/_/g, "-")}
                    </p>
                  </div>
                )}

                {listing.propertyDetails?.floor !== undefined && (
                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Floor</span>
                    <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">
                      {listing.propertyDetails.floor === 0 ? "Ground Floor (0)" : `${listing.propertyDetails.floor}`}
                      {listing.propertyDetails.totalFloors !== undefined ? ` of ${listing.propertyDetails.totalFloors}` : ""}
                    </p>
                  </div>
                )}

                {listing.propertyDetails?.totalFloors !== undefined && (
                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Total Floors</span>
                    <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">
                      {listing.propertyDetails.totalFloors}
                    </p>
                  </div>
                )}
              </div>
            </div> */}

            <hr className="border-gray-200 border-t my-1.5 sm:my-2" />

            {/* SECTION 4: RENTAL SPECIFICATIONS */}
            <div className="relative min-w-0">
              {/* Sentinel for sticky mobile contact action */}
              <div ref={detailsSentinelRef} className="lg:hidden absolute top-0 left-0 h-0 w-full pointer-events-none" />

              <div className="space-y-3 sm:space-y-3.5 min-w-0">
                <SpecSectionHeading
                  title="ROOM SPECIFICATIONS"
                  itemCount={roomSpecItems.length}
                  isExpanded={isRoomSpecsExpanded}
                  onToggle={() => setIsRoomSpecsExpanded((prev) => !prev)}
                  ariaLabelPrefix="room specifications"
                />

                <DetailSpecGrid
                  items={roomSpecItems}
                  mobileExpanded={isRoomSpecsExpanded}
                />
              </div>
            </div>

            <hr className="border-gray-200 border-t my-1.5 sm:my-2" />

            {/* SECTION 4: PREFERENCES */}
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

              {/* Amenities */}
              {amenitiesList.length > 0 && (
                <div className="space-y-2 pt-1">
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">
                    Amenities ({amenitiesList.length} available)
                  </span>

                  <div className="flex flex-wrap items-start gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 pt-0.5">
                    {amenitiesList.map((am, idx) => (
                      <div
                        key={am._id || idx}
                        className="flex w-[64px] min-w-0 flex-col items-center sm:w-20 md:w-24"
                      >
                        <div className="relative h-10 w-14 sm:h-14 sm:w-20 md:h-16 md:w-24">
                          <div className="absolute bottom-0 left-0 h-7 w-full rounded-full bg-accent sm:h-10 md:h-11" />

                          <div className="absolute left-1/2 -top-1 z-10 -translate-x-1/2 sm:-top-2">
                            {am.image ? (
                              <Image
                                src={am.image}
                                alt={am.name}
                                width={56}
                                height={56}
                                unoptimized={am.image.startsWith("http://")}
                                className="h-9 w-9 object-contain sm:h-12 sm:w-12 md:h-14 md:w-14"
                              />
                            ) : (
                              getAmenityIcon(am.name)
                            )}
                          </div>
                        </div>

                        <span className="mt-1.5 w-full break-words text-center text-[11px] font-normal leading-tight text-gray-500 capitalize sm:text-sm md:text-base">
                          {am.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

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
