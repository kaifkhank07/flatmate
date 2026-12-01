"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchFlatmateRequirementById,
  FlatmateRequirementItem,
  FlatmateRequirementMediaItem,
} from "@/lib/api";
import { Chip, PageHead } from "@/components/ui";
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Calendar,
  Car,
  CigaretteOff,
  Clock,
  Dog,
  Dumbbell,
  Flame,
  Heart,
  Home,
  IndianRupee,
  LandPlot,
  Mail,
  MapPin,
  PartyPopper,
  Pencil,
  Phone,
  Refrigerator,
  RotateCw,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
  Tv,
  User,
  UtensilsCrossed,
  Venus,
  Wifi,
  Wind,
  Wine,
  Zap,
} from "lucide-react";

import FlatmateRequirementStatusChangeDialog from "./FlatmateRequirementStatusChangeDialog";
import DeleteFlatmateRequirementDialog from "./DeleteFlatmateRequirementDialog";
import AdminMediaGallery from "../shared/AdminMediaGallery";
import RichTextRenderer from "../shared/RichTextRenderer";
import AdminOwnerCard from "../shared/AdminOwnerCard";

const getAmenityIcon = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes("tv") || lower.includes("television")) return <Tv className="w-6 h-6 text-amber-500 stroke-[2]" />;
  if (lower.includes("fridge") || lower.includes("refrigerator")) return <Refrigerator className="w-6 h-6 text-slate-700 stroke-[2]" />;
  if (lower.includes("kitchen") || lower.includes("cooking") || lower.includes("food")) return <UtensilsCrossed className="w-6 h-6 text-rose-500 stroke-[2]" />;
  if (lower.includes("wifi") || lower.includes("internet")) return <Wifi className="w-6 h-6 text-emerald-500 stroke-[2]" />;
  if (lower.includes("gym") || lower.includes("fitness")) return <Dumbbell className="w-6 h-6 text-cyan-500 stroke-[2]" />;
  if (lower.includes("ac") || lower.includes("air condition")) return <Wind className="w-6 h-6 text-blue-500 stroke-[2]" />;
  if (lower.includes("parking")) return <Car className="w-6 h-6 text-purple-500 stroke-[2]" />;
  if (lower.includes("security") || lower.includes("cctv")) return <ShieldCheck className="w-6 h-6 text-amber-600 stroke-[2]" />;
  if (lower.includes("geyser") || lower.includes("heater") || lower.includes("hot water")) return <Flame className="w-6 h-6 text-orange-500 stroke-[2]" />;
  if (lower.includes("power") || lower.includes("backup") || lower.includes("generator")) return <Zap className="w-6 h-6 text-yellow-500 stroke-[2]" />;
  if (lower.includes("washing") || lower.includes("laundry")) return <Shirt className="w-6 h-6 text-teal-500 stroke-[2]" />;
  return <Sparkles className="w-6 h-6 text-sky-500 stroke-[2]" />;
};

const getPreferenceVisual = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes("owl") || lower.includes("night")) return <span className="text-base select-none">🦉</span>;
  if (lower.includes("fitness") || lower.includes("gym")) return <Dumbbell className="w-4 h-4 text-cyan-600 stroke-[2]" />;
  if (lower.includes("party") || lower.includes("social")) return <PartyPopper className="w-4 h-4 text-amber-600 stroke-[2]" />;
  if (lower.includes("smoker") || lower.includes("smoking")) return <CigaretteOff className="w-4 h-4 text-orange-600 stroke-[2]" />;
  if (lower.includes("early bird") || lower.includes("morning")) return <Sun className="w-4 h-4 text-amber-500 stroke-[2]" />;
  if (lower.includes("pet") || lower.includes("dog")) return <Dog className="w-4 h-4 text-amber-700 stroke-[2]" />;
  if (lower.includes("drink") || lower.includes("alcohol")) return <Wine className="w-4 h-4 text-purple-600 stroke-[2]" />;
  return <Heart className="w-4 h-4 text-rose-500 stroke-[2]" />;
};

export default function FlatmateRequirementDetailsPage({
  requirementId,
  eyebrow = "Flatmate Requirements",
}: {
  requirementId: string;
  eyebrow?: string;
}) {
  usePageMotion();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const basePath = pathname.startsWith("/super-admin")
    ? "/super-admin/flatmate-requirements"
    : "/admin/flatmate-requirements";

  const [loading, setLoading] = useState(true);
  const [requirement, setRequirement] = useState<FlatmateRequirementItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Status Change Dialog
  const [statusTarget, setStatusTarget] = useState<FlatmateRequirementItem | null>(null);
  const [targetNewStatus, setTargetNewStatus] = useState<string>("approved");

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<FlatmateRequirementItem | null>(null);

  const loadRequirement = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchFlatmateRequirementById(requirementId);
      if (res.success && res.data) {
        setRequirement(res.data);
      } else {
        setErrorMsg(res.message || "Flatmate requirement not found");
      }
    } catch {
      setErrorMsg("Failed to load flatmate requirement specifications");
    } finally {
      setLoading(false);
    }
  }, [requirementId]);

  useEffect(() => {
    if (requirementId) {
      loadRequirement();
    }
  }, [requirementId, loadRequirement]);

  const getLocationName = (loc: any): string => {
    if (!loc) return "Location Not Set";
    if (typeof loc === "object") {
      return loc.name || loc.formattedAddress || loc.city || loc.state || "Location";
    }
    return String(loc);
  };

  const getStatusTone = (status: string) => {
    switch (status) {
      case "approved":
        return "mint";
      case "pending":
      case "draft":
        return "sand";
      case "rejected":
      case "blocked":
      case "closed":
        return "rose";
      case "expired":
        return "sand";
      default:
        return "glass";
    }
  };

  if (loading) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow}
          title="Requirement Details"
          sub="Loading flatmate requirement specifications…"
        />
        <div className="stream" style={{ width: "100%" }}>
          <div className="w-full rounded-[32px] border border-gray-200 p-16 text-center bg-white shadow-sm">
            <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
              <RotateCw className="animate-spin text-amber-500" size={24} />
              <p className="text-sm">Retrieving requirement details…</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (errorMsg || !requirement) {
    return (
      <>
        <PageHead eyebrow={eyebrow} title="Requirement Details" />
        <div className="stream" style={{ width: "100%" }}>
          <div className="w-full rounded-[32px] border border-gray-200 p-12 text-center space-y-4 bg-white shadow-sm">
            <h3 className="text-base font-semibold text-rose-600">
              {errorMsg || "Flatmate requirement not found"}
            </h3>
            <Link href={basePath} className="btn btn-brand sm inline-flex items-center gap-2">
              <ArrowLeft size={13} /> Back to Requirements
            </Link>
          </div>
        </div>
      </>
    );
  }

  // Owner details resolution
  const userObj = requirement.userId;
  const uAny = userObj && typeof userObj === "object" ? (userObj as any) : null;
  const ownerName = uAny
    ? [uAny.firstName, uAny.lastName].filter(Boolean).join(" ") ||
    uAny.name ||
    uAny.email ||
    uAny.mobile ||
    "Requirement Creator"
    : typeof userObj === "string"
      ? `User (${userObj.slice(-6)})`
      : "Requirement Creator";

  const rawOccupation = uAny?.occupation || uAny?.profile?.occupation;
  const occupation = rawOccupation
    ? String(rawOccupation).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : undefined;

  const rawGender = uAny?.gender || uAny?.profile?.gender;
  const gender = rawGender
    ? String(rawGender).charAt(0).toUpperCase() + String(rawGender).slice(1).toLowerCase()
    : undefined;

  const userMobile = uAny?.mobile || uAny?.contact || uAny?.phone || "N/A";
  const userEmail = uAny?.email || "N/A";
  const userAccountStatus = uAny?.accountStatus || "active";
  const userRole = uAny?.role || uAny?.userType;

  const userImage =
    (typeof uAny?.photoUrl === "string" ? uAny.photoUrl : undefined) ||
    (typeof uAny?.image === "string" ? uAny.image : uAny?.image?.url) ||
    (typeof uAny?.profileImage === "string" ? uAny.profileImage : uAny?.profileImage?.url) ||
    (typeof uAny?.avatar === "string" ? uAny.avatar : uAny?.avatar?.image?.url) ||
    undefined;

  // Requirement Overview specifications
  const postTitle = requirement.title || "Flatmate Requirement";
  const isPartner = requirement.postType === "partner";
  const pTypeStr = isPartner
    ? (requirement.partnerType || "flatmate").replace(/_/g, " ")
    : (requirement.propertyType || "flat").replace(/_/g, " ");

  const furnishing = requirement.furnishing || "semi_furnished";
  const categoryHeader = isPartner
    ? `LOOKING FOR FLATMATE`
    : `LOOKING FOR ROOM`;

  const locationText = getLocationName(requirement.location);

  const areaVal = typeof requirement.area === "number" ? requirement.area : 0;
  const areaFormatted = areaVal ? `${areaVal.toLocaleString("en-IN")}` : "N/A";

  const rentVal = typeof requirement.rent === "number" ? requirement.rent : (requirement as any).budget || 0;
  const monthlyRent = rentVal ? `${rentVal.toLocaleString("en-IN")}` : "N/A";

  const depositVal = typeof requirement.securityDeposit === "number" ? requirement.securityDeposit : 0;
  const deposit = depositVal ? `${depositVal.toLocaleString("en-IN")}` : "N/A";

  const parkingText = requirement.parking ? "Available" : "Not Available";
  const brokerageText = requirement.brokerage ? "Yes" : "No";

  const maintenanceAmount = requirement.maintenanceCharges?.amount;
  const maintenanceChargesText = maintenanceAmount && maintenanceAmount > 0
    ? `₹${maintenanceAmount.toLocaleString("en-IN")}`
    : "Included in Rent";

  const maintenanceFrequencyText = requirement.maintenanceCharges?.frequency
    ? requirement.maintenanceCharges.frequency === "included"
      ? "Included in Rent"
      : requirement.maintenanceCharges.frequency === "one_time"
        ? "One Time"
        : requirement.maintenanceCharges.frequency.charAt(0).toUpperCase() + requirement.maintenanceCharges.frequency.slice(1)
    : "Monthly";

  const availableFromDate = requirement.availableFrom || (requirement as any).moveInDate
    ? new Date(requirement.availableFrom || (requirement as any).moveInDate).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    : "Immediate";

  const genderPref = requirement.genderPreference
    ? requirement.genderPreference.charAt(0).toUpperCase() + requirement.genderPreference.slice(1)
    : "Any";

  const occupancyPref = requirement.occupancyPreference
    ? requirement.occupancyPreference.charAt(0).toUpperCase() + requirement.occupancyPreference.slice(1)
    : "Any";

  const occupationPref = requirement.occupationPreference
    ? requirement.occupationPreference.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Any";

  // Images & Videos
  const imageList = (requirement.images || [])
    .map((img: FlatmateRequirementMediaItem | string) => (typeof img === "string" ? img : img.url || (img as any).path))
    .filter(Boolean) as string[];

  const videoList = (requirement.videos || [])
    .map((vid: FlatmateRequirementMediaItem | string) => (typeof vid === "string" ? vid : vid.url || (vid as any).path))
    .filter(Boolean) as string[];

  // Lifestyle / User Preferences
  const rawPreferences = requirement.userPreferences || (requirement as any).lifestylePreferences || [];
  const preferencesList: { name: string; image?: string }[] = [];
  rawPreferences.forEach((item: any) => {
    if (typeof item === "string") {
      preferencesList.push({ name: item });
    } else if (item && typeof item === "object") {
      const pName = item.name || "Preference";
      const pImg = item.image?.url || (typeof item.image === "string" ? item.image : undefined);
      preferencesList.push({ name: pName, image: pImg });
    }
  });

  // Amenities
  const rawAmenities = requirement.amenities || [];
  const amenitiesList: { name: string; image?: string }[] = [];
  rawAmenities.forEach((item: any) => {
    if (typeof item === "string") {
      amenitiesList.push({ name: item });
    } else if (item && typeof item === "object") {
      const aName = item.name || "Amenity";
      const aImg = item.image?.url || (typeof item.image === "string" ? item.image : undefined);
      amenitiesList.push({ name: aName, image: aImg });
    }
  });

  const description = requirement.description || "Requirement details provided by user.";

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={requirement.title}
        sub={`Manage ${isPartner ? "Flatmate" : "Room"} Requirement Details`}
        actions={
          <>
            <Link
              href={basePath}
              className="btn btn-ghost sm flex-1 sm:flex-none justify-center min-w-[70px] text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
            >
              <ArrowLeft size={13} className="shrink-0" />
              <span>Back</span>
            </Link>

            <Link
              href={`${basePath}/${requirementId}/edit`}
              className="btn btn-brand sm flex-1 sm:flex-none justify-center min-w-[125px] text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2"
            >
              <Pencil size={13} className="shrink-0" />
              <span>Edit</span>
            </Link>

            {requirement.status !== "approved" && (
              <button
                type="button"
                className="btn btn-ghost sm text-emerald-600 hover:text-emerald-700 flex-1 sm:flex-none justify-center min-w-[75px] text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
                onClick={() => {
                  setStatusTarget(requirement);
                  setTargetNewStatus("approved");
                }}
              >
                Approve
              </button>
            )}

            {requirement.status !== "rejected" && (
              <button
                type="button"
                className="btn btn-ghost sm text-rose-600 hover:text-rose-700 flex-1 sm:flex-none justify-center min-w-[65px] text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
                onClick={() => {
                  setStatusTarget(requirement);
                  setTargetNewStatus("rejected");
                }}
              >
                Reject
              </button>
            )}

            {requirement.status === "approved" && (
              <>
                <button
                  type="button"
                  className="btn btn-ghost sm text-amber-600 hover:text-amber-700 flex-1 sm:flex-none justify-center min-w-[65px] text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
                  onClick={() => {
                    setStatusTarget(requirement);
                    setTargetNewStatus("blocked");
                  }}
                >
                  Block
                </button>
                <button
                  type="button"
                  className="btn btn-ghost sm text-slate-600 hover:text-slate-700 flex-1 sm:flex-none justify-center min-w-[65px] text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
                  onClick={() => {
                    setStatusTarget(requirement);
                    setTargetNewStatus("closed");
                  }}
                >
                  Close
                </button>
              </>
            )}

            <button
              type="button"
              className="btn btn-ghost sm text-rose-600 hover:text-rose-700 flex-1 sm:flex-none justify-center min-w-[75px] text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
              onClick={() => setDeleteTarget(requirement)}
            >
              <Trash2 size={13} className="shrink-0" />
              <span>Delete</span>
            </button>
          </>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        {/* Rejection Alert If Rejected */}
        {requirement.status === "rejected" && requirement.rejectionReason && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl mb-6 flex items-start gap-3">
            <AlertTriangle size={18} className="text-rose-600 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-rose-800">Rejection Reason</h4>
              <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                {requirement.rejectionReason}
              </p>
            </div>
          </div>
        )}

        {/* ONE MAIN CARD CONTAINER MATCHING FRONTEND */}
        <div className="w-full rounded-[24px] sm:rounded-[32px] md:rounded-[40px] border border-gray-200 drop-shadow-md p-4 sm:p-8 md:p-12 lg:p-14 transition-all bg-white overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start gap-6 sm:gap-10 md:gap-14 lg:gap-16 w-full min-w-0">

            {/* LEFT SIDE: Creator Avatar & Profile Column */}
            <AdminOwnerCard
              ownerName={ownerName}
              occupation={occupation}
              gender={gender}
              userMobile={userMobile}
              userEmail={userEmail}
              userImage={userImage}
              userId={uAny?._id}
              userAccountStatus={userAccountStatus}
              postedBy={requirement.postedBy}
              role={userRole}
            />

            {/* RIGHT SIDE: Requirement Information in Organized Sections */}
            <div className="flex-1 w-full min-w-0 space-y-6 sm:space-y-8 md:space-y-10">

              {/* SECTION 1: REQUIREMENT OVERVIEW */}
              <div className="space-y-3 sm:space-y-4 min-w-0">
                <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
                  <h3 className="text-[#0066FF] font-semibold text-xs sm:text-sm md:text-base lg:text-xl tracking-wide uppercase">
                    REQUIREMENT OVERVIEW
                  </h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Chip tone={getStatusTone(requirement.status)} dot>
                      {requirement.status.toUpperCase()}
                    </Chip>
                    {requirement.postedBy && (
                      <span className="px-2.5 sm:px-3 py-0.5 rounded-full text-xs font-medium capitalize bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                        Posted by {requirement.postedBy}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1 min-w-0">
                  <h2 className="text-black text-lg sm:text-2xl md:text-3xl font-normal break-words">
                    {postTitle}
                  </h2>
                  <p className="text-gray-500 text-xs sm:text-sm md:text-base font-normal break-words">
                    {categoryHeader}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 pt-1 min-w-0">
                  <div className="min-w-0">
                    <span className="block text-gray-500 text-[11px] sm:text-xs md:text-sm font-medium">Location</span>
                    <div className="flex items-start gap-1.5 text-gray-800 text-xs sm:text-sm md:text-base font-medium mt-1 min-w-0">
                      <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <span className="break-words min-w-0">{locationText}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: MEDIA ASSETS MANAGEMENT (Conditional) */}
              {(imageList.length > 0 || videoList.length > 0) && (
                <div className="min-w-0 w-full pt-1">
                  <hr className="border-gray-200 border-t mb-4" />
                  <div className="space-y-3 min-w-0 w-full">
                    <h3 className="text-[#0066FF] font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                      MEDIA ASSETS MANAGEMENT
                    </h3>

                    <AdminMediaGallery
                      images={imageList}
                      videos={videoList}
                      title={postTitle}
                    />
                  </div>
                </div>
              )}

              {/* SECTION 3: SPACE DETAILS (Only for Partner posts) */}
              {isPartner && (
                <div className="space-y-4 min-w-0">
                  <hr className="border-gray-200 border-t my-4" />
                  <h3 className="text-[#0066FF] font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                    ROOM SPECIFICATIONS
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 pt-1 min-w-0">
                    {/* <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Partner Type</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                        {pTypeStr}
                      </p>
                    </div> */}

                    {/* <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Area (sqft)</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                          <LandPlot size={12} strokeWidth={2} className="text-emerald-500" />
                        </span>
                        <span className="text-black text-sm sm:text-base md:text-lg font-medium">{areaFormatted}</span>
                      </div>
                    </div> */}

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Occupancy Preference</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                        {occupancyPref}
                      </p>
                    </div>

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Furnishing Status</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                        {furnishing.replace(/_/g, " ")}
                      </p>
                    </div>

                    {/* <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Parking Facility</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">{parkingText}</p>
                    </div> */}

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Approx Rent / Budget (₹)</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                          <IndianRupee size={12} strokeWidth={2} className="text-emerald-500" />
                        </span>
                        <span className="text-black text-sm sm:text-base md:text-lg font-medium">{monthlyRent}</span>
                      </div>
                    </div>

                    {isPartner && (
                      <div>
                        <span className="block text-gray-500 text-xs sm:text-sm font-medium">Security Deposit (₹)</span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                            <IndianRupee size={12} strokeWidth={2} className="text-emerald-500" />
                          </span>
                          <span className="text-black text-sm sm:text-base md:text-lg font-medium">{deposit}</span>
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Brokerage Applicable</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">{brokerageText}</p>
                    </div>

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Available From</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">{availableFromDate}</p>
                    </div>

                    {/* {requirement.propertyDetails?.bedrooms && (
                      <div>
                        <span className="block text-gray-500 text-xs sm:text-sm font-medium">Bedrooms / BHK</span>
                        <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 uppercase">
                          {requirement.propertyDetails.bedrooms.replace(/_/g, " ")}
                        </p>
                      </div>
                    )}

                    {requirement.propertyDetails?.facing && (
                      <div>
                        <span className="block text-gray-500 text-xs sm:text-sm font-medium">Facing</span>
                        <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                          {requirement.propertyDetails.facing.replace(/_/g, "-")}
                        </p>
                      </div>
                    )}

                    {requirement.propertyDetails?.floor !== undefined && (
                      <div>
                        <span className="block text-gray-500 text-xs sm:text-sm font-medium">Floor</span>
                        <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">
                          {requirement.propertyDetails.floor === 0 ? "Ground Floor (0)" : `${requirement.propertyDetails.floor}`}
                          {requirement.propertyDetails.totalFloors !== undefined
                            ? ` of ${requirement.propertyDetails.totalFloors}`
                            : ""}
                        </p>
                      </div>
                    )}

                    {requirement.propertyDetails?.totalFloors !== undefined && (
                      <div>
                        <span className="block text-gray-500 text-xs sm:text-sm font-medium">Total Floors</span>
                        <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">
                          {requirement.propertyDetails.totalFloors}
                        </p>
                      </div>
                    )} */}
                  </div>
                </div>
              )}

              {/* SECTION 4: RENTAL SPECIFICATIONS */}
              {!isPartner && (
                <div className="space-y-4 min-w-0">
                  <hr className="border-gray-200 border-t my-4" />
                  <h3 className="text-[#0066FF] font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                    RENTAL SPECIFICATIONS
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 pt-1 min-w-0">
                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Occupancy Preference</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                        {occupancyPref}
                      </p>
                    </div>

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Approx Rent / Budget (₹)</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                          <IndianRupee size={12} strokeWidth={2} className="text-emerald-500" />
                        </span>
                        <span className="text-black text-sm sm:text-base md:text-lg font-medium">{monthlyRent}</span>
                      </div>
                    </div>

                    <div>
                      <span className="block text-gray-500 text-xs sm:text-sm font-medium">Available From</span>
                      <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1">{availableFromDate}</p>
                    </div>
                  </div>
                </div>)}

              {/* SECTION 5: PREFERENCES & LIFESTYLE */}
              <div className="space-y-4 min-w-0">
                <hr className="border-gray-200 border-t my-4" />
                <h3 className="text-[#0066FF] font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                  PREFERENCES
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 pt-1 min-w-0">
                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Gender Preference</span>
                    <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                      {genderPref}
                    </p>
                  </div>

                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Occupation Preference</span>
                    <p className="text-black text-sm sm:text-base md:text-lg font-medium mt-1 capitalize">
                      {occupationPref}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2 pt-2 min-w-0">
                  <span className="block text-gray-500 text-xs sm:text-sm font-medium">Description</span>
                  <div className="mt-1 break-words min-w-0">
                    <RichTextRenderer content={description} />
                  </div>
                </div>

                {/* Lifestyle Preferences with icons matching amenity UI */}
                {preferencesList.length > 0 && (
                  <div className="space-y-3 pt-2 min-w-0">
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">
                      Lifestyle Preferences
                    </span>

                    <div className="flex flex-wrap items-start gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8 pt-1 min-w-0">
                      {preferencesList.map((pref, idx) => (
                        <div
                          key={idx}
                          className="flex w-[68px] sm:w-20 md:w-24 min-w-0 flex-col items-center text-center"
                        >
                          <div className="relative h-12 w-16 sm:h-14 sm:w-20 md:h-16 md:w-24 flex items-center justify-center">
                            <div className="absolute bottom-0 left-0 h-8 sm:h-10 md:h-11 w-full rounded-full bg-emerald-50 border border-emerald-100" />
                            <div className="relative z-10 flex items-center justify-center">
                              {pref.image ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={pref.image}
                                  alt={pref.name}
                                  className="h-8 w-8 sm:h-10 sm:w-10 object-contain"
                                />
                              ) : (
                                getPreferenceVisual(pref.name)
                              )}
                            </div>
                          </div>

                          <span className="mt-1.5 w-full break-words text-center text-xs sm:text-sm font-medium text-gray-600 capitalize">
                            {pref.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AMENITIES (If applicable) */}
                {amenitiesList.length > 0 && (
                  <div className="space-y-3 pt-2 min-w-0">
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">
                      Amenities
                    </span>

                    <div className="flex flex-wrap items-start gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8 pt-1 min-w-0">
                      {amenitiesList.map((am, idx) => (
                        <div
                          key={idx}
                          className="flex w-[68px] sm:w-20 md:w-24 min-w-0 flex-col items-center text-center"
                        >
                          <div className="relative h-12 w-16 sm:h-14 sm:w-20 md:h-16 md:w-24 flex items-center justify-center">
                            <div className="absolute bottom-0 left-0 h-8 sm:h-10 md:h-11 w-full rounded-full bg-emerald-50 border border-emerald-100" />
                            <div className="relative z-10 flex items-center justify-center">
                              {am.image ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={am.image}
                                  alt={am.name}
                                  className="h-8 w-8 sm:h-10 sm:w-10 object-contain"
                                />
                              ) : (
                                getAmenityIcon(am.name)
                              )}
                            </div>
                          </div>

                          <span className="mt-1.5 w-full break-words text-center text-xs sm:text-sm font-medium text-gray-600 capitalize">
                            {am.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 6: OTHER INFORMATION */}
              <div className="space-y-4 min-w-0">
                <hr className="border-gray-200 border-t my-4" />
                <h3 className="text-[#0066FF] font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
                  OTHER INFORMATION
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 pt-1 min-w-0">
                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Favorites Count</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                        <Heart size={12} strokeWidth={2} className="text-emerald-500" />
                      </span>
                      <span className="text-black text-sm sm:text-base md:text-lg font-medium">{requirement.favoriteCount ?? 0}</span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Created At</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                        <Calendar size={12} strokeWidth={2} className="text-emerald-500" />
                      </span>
                      <span className="text-black text-sm sm:text-base md:text-lg font-medium">{new Date(requirement.createdAt).toLocaleDateString("en-IN")}</span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-gray-500 text-xs sm:text-sm font-medium">Last Updated</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full border-2 border-emerald-500">
                        <Clock size={12} strokeWidth={2} className="text-emerald-500" />
                      </span>
                      <span className="text-black text-sm sm:text-base md:text-lg font-medium">{new Date(requirement.updatedAt).toLocaleDateString("en-IN")}</span>
                    </div>
                  </div>

                  {/* <div>
                    <span className="text-gray-400 block mb-1">Slug URL Identifier</span>
                    <span className="font-mono text-slate-900 font-semibold">{requirement.slug || "—"}</span>
                  </div> */}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Dialogs */}
      {statusTarget && (
        <FlatmateRequirementStatusChangeDialog
          requirement={statusTarget}
          newStatus={targetNewStatus}
          onClose={() => setStatusTarget(null)}
          onSuccess={() => {
            setStatusTarget(null);
            loadRequirement();
          }}
        />
      )}

      {deleteTarget && (
        <DeleteFlatmateRequirementDialog
          requirement={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onSuccess={() => {
            setDeleteTarget(null);
            toast("Flatmate requirement deleted successfully.");
            router.push(basePath);
          }}
        />
      )}
    </>
  );
}
