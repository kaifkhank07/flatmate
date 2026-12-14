"use client";

import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchFlatmateRequirementById,
  fetchUsers,
  updateFlatmateRequirementApi,
  savePlaceLocationApi,
  deleteImageApi,
  fetchUserPreferences,
  fetchPropertyAmenities,
  FlatmateRequirementItem,
  UserItem,
  UserPreferenceItem,
  PropertyAmenityItem,
  AutocompleteSuggestion,
  SavePlacePayload,
  ListingStatus,
  FlatmatePostedBy,
} from "@/lib/api";
import { searchFrontendGooglePlaces, getFrontendPlaceDetails } from "@/lib/googlePlaces";
import Icon from "@/components/icons";
import { Card, PageHead } from "@/components/ui";
import { ArrowLeft, RotateCw, Save } from "lucide-react";
import ListingRichTextEditor from "../shared/ListingRichTextEditor";
import AdminAmenitySelector from "../shared/AdminAmenitySelector";
import AdminPreferenceSelector from "../shared/AdminPreferenceSelector";
import {
  FlatmateMediaItemState,
  normalizeBedrooms,
  normalizeFacing,
  revokeBlobUrls,
  validateFlatmateForm,
  resolveAndUploadFlatmateImages,
  buildFlatmateRequirementPayload,
  normalizeFlatmatePostedBy,
} from "./flatmateFormHelpers";

export default function EditFlatmateRequirementPage({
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
  const [submitting, setSubmitting] = useState(false);
  const [requirement, setRequirement] = useState<FlatmateRequirementItem | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // User / Owner Picker State
  const [userId, setUserId] = useState("");
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [userOptions, setUserOptions] = useState<UserItem[]>([]);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [selectedUserType, setSelectedUserType] = useState<string>("");
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const skipNextUserSearchRef = useRef(true);
  const userSearchReqIdRef = useRef(0);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [postedBy, setPostedBy] = useState<FlatmatePostedBy>("flatmate");
  const [postType, setPostType] = useState<"property" | "partner">("property");
  const [propertyType, setPropertyType] = useState<"room" | "flat" | "pg" | "shared_apartment">("room");
  const [partnerType, setPartnerType] = useState<"roommate" | "flatmate">("flatmate");
  const [floor, setFloor] = useState<number | "">("");
  const [totalFloors, setTotalFloors] = useState<number | "">("");
  const [facing, setFacing] = useState<string>("");
  const [bedrooms, setBedrooms] = useState<string>("");
  const [area, setArea] = useState(0);
  const [rent, setRent] = useState(0);
  const [securityDeposit, setSecurityDeposit] = useState(0);
  const [maintenanceAmount, setMaintenanceAmount] = useState(0);
  const [maintenanceFrequency, setMaintenanceFrequency] = useState<
    "monthly" | "yearly" | "included" | "one_time"
  >("yearly");
  const [furnishing, setFurnishing] = useState<"fully_furnished" | "semi_furnished" | "unfurnished">(
    "semi_furnished"
  );
  const [parking, setParking] = useState(false);
  const [brokerage, setBrokerage] = useState(false);
  const [availableFrom, setAvailableFrom] = useState("");
  const [occupationPreference, setOccupationPreference] = useState<any>("any");
  const [genderPreference, setGenderPreference] = useState<any>("any");
  const [occupancyPreference, setOccupancyPreference] = useState<any>("any");
  const [userPreferences, setUserPreferences] = useState<string[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [status, setStatus] = useState<ListingStatus>("pending");
  const [rejectionReason, setRejectionReason] = useState("");

  // Enforce brokerage: false automatically when selected user is an owner
  useEffect(() => {
    if (selectedUserType === "owner" && brokerage) {
      setBrokerage(false);
    }
  }, [selectedUserType, brokerage]);

  // Location State
  const [existingLocation, setExistingLocation] = useState<any>(null);
  const [isChangingLocation, setIsChangingLocation] = useState(false);
  const [selectedGooglePlace, setSelectedGooglePlace] = useState<SavePlacePayload | null>(null);
  const [locationSearchTerm, setLocationSearchTerm] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [loadingLocationSuggestions, setLoadingLocationSuggestions] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState<string | null>(null);
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const locationDropdownRef = useRef<HTMLDivElement>(null);
  const locationSearchReqIdRef = useRef(0);

  // Master Options
  const [preferenceOptions, setPreferenceOptions] = useState<UserPreferenceItem[]>([]);
  const [amenityOptions, setAmenityOptions] = useState<PropertyAmenityItem[]>([]);

  // Media Items State (Photos displayed; existing video IDs preserved in payload)
  const [imageItems, setImageItems] = useState<FlatmateMediaItemState[]>([]);
  const imageItemsRef = useRef<FlatmateMediaItemState[]>([]);
  imageItemsRef.current = imageItems;
  const [existingVideoIds, setExistingVideoIds] = useState<string[]>([]);

  // Revoke any remaining blob preview URLs on unmount
  useEffect(() => {
    return () => {
      revokeBlobUrls(imageItemsRef.current);
    };
  }, []);

  const searchUsers = useCallback(async (query: string) => {
    const reqId = ++userSearchReqIdRef.current;
    const res = await fetchUsers({ limit: 50, search: query });
    if (reqId === userSearchReqIdRef.current && res.success && res.data) {
      setUserOptions(res.data.users || []);
    }
  }, []);

  // Load master options and initial user list concurrently
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchUserPreferences({ limit: 100 }),
      fetchPropertyAmenities({ limit: 100 }),
      fetchUsers({ limit: 50, search: "" }),
    ]).then(([prefRes, amenRes, usersRes]) => {
      if (!active) return;
      if (prefRes.success && prefRes.data) {
        setPreferenceOptions(prefRes.data.items || []);
      }
      if (amenRes.success && amenRes.data) {
        setAmenityOptions(amenRes.data.items || []);
      }
      if (usersRes.success && usersRes.data) {
        setUserOptions(usersRes.data.users || []);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Debounced user search (skip mount & programmatic population)
  useEffect(() => {
    if (skipNextUserSearchRef.current) {
      skipNextUserSearchRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      searchUsers(userSearchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchTerm, searchUsers]);

  // Load existing requirement details
  const loadRequirement = useCallback(async () => {
    if (!requirementId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchFlatmateRequirementById(requirementId);
      if (res.success && res.data) {
        const item = res.data;
        setRequirement(item);

        const userObj: any =
          typeof item.userId === "object" && item.userId !== null ? item.userId : null;
        const userIdStr =
          userObj?._id || (typeof item.userId === "string" ? item.userId : "");
        const userFullName = [userObj?.firstName, userObj?.lastName]
          .filter(Boolean)
          .join(" ")
          .trim();
        const userLabel =
          userFullName ||
          (userObj?.name && userObj.name !== userObj.email ? userObj.name : "") ||
          userObj?.email ||
          userObj?.mobile ||
          "";
        const resolvedUserType = normalizeFlatmatePostedBy(userObj?.userType || item.postedBy);

        skipNextUserSearchRef.current = true;
        setUserId(userIdStr);
        setUserSearchTerm(userLabel);
        setSelectedUserType(resolvedUserType);
        setPostedBy(resolvedUserType);

        setTitle(item.title || "");
        setDescription(item.description || "");
        setPostType(item.postType || "property");
        setPropertyType(item.propertyType || "room");
        setPartnerType(item.partnerType || "flatmate");
        setFloor(
          item.propertyDetails?.floor !== undefined ? item.propertyDetails.floor : ""
        );
        setTotalFloors(
          item.propertyDetails?.totalFloors !== undefined
            ? item.propertyDetails.totalFloors
            : ""
        );
        setFacing(normalizeFacing(item.propertyDetails?.facing));
        setBedrooms(normalizeBedrooms(item.propertyDetails?.bedrooms));
        setArea(item.area || 0);
        setRent(typeof item.rent === "number" ? item.rent : (item as any).budget || 0);
        setSecurityDeposit(item.securityDeposit || 0);
        setMaintenanceAmount(item.maintenanceCharges?.amount || 0);
        setMaintenanceFrequency((item.maintenanceCharges?.frequency as any) || "yearly");
        setFurnishing(item.furnishing || "semi_furnished");
        setParking(Boolean(item.parking));
        setBrokerage(resolvedUserType === "owner" ? false : Boolean(item.brokerage));
        setOccupationPreference(item.occupationPreference || "any");
        setGenderPreference(item.genderPreference || "any");
        setOccupancyPreference(item.occupancyPreference || "any");

        const prefSource = item.userPreferences || (item as any).lifestylePreferences || [];
        const prefIds: string[] = prefSource
          .map((p: any) => (typeof p === "object" && p !== null ? p._id || "" : String(p)))
          .filter(Boolean);
        setUserPreferences(prefIds);

        const amenIds: string[] = (item.amenities || [])
          .map((a: any) => (typeof a === "object" && a !== null ? a._id || "" : String(a)))
          .filter(Boolean);
        setAmenities(amenIds);

        const dateStr = item.availableFrom || (item as any).moveInDate;
        setAvailableFrom(dateStr ? new Date(dateStr).toISOString().split("T")[0] : "");

        setStatus((item.status as ListingStatus) || "pending");
        setRejectionReason(item.rejectionReason || "");

        setExistingLocation(item.location);
        setSelectedGooglePlace(null);
        setIsChangingLocation(false);
        setLocationSearchTerm("");

        const existingImgs: FlatmateMediaItemState[] = ((item.images as any[]) || []).map(
          (imgObj: any) => ({
            id: imgObj._id || imgObj.id || `img-${Math.random()}`,
            isExisting: true,
            previewUrl: imgObj.url || imgObj.path || "",
            mediaObject: imgObj,
            uploading: false,
          })
        );
        setImageItems(existingImgs);

        const existingVids: string[] = ((item.videos as any[]) || [])
          .map((v: any) => (typeof v === "object" ? v._id : v))
          .filter(Boolean);
        setExistingVideoIds(existingVids);
      } else {
        setLoadError(res.message || "Failed to load requirement details for editing");
      }
    } catch {
      setLoadError("An error occurred while loading requirement specifications");
    } finally {
      setLoading(false);
    }
  }, [requirementId]);

  useEffect(() => {
    if (requirementId) {
      loadRequirement();
    }
  }, [requirementId, loadRequirement]);

  // Google Places Autocomplete Effect with out-of-order protection
  useEffect(() => {
    if (!isChangingLocation) return;
    if (!locationSearchTerm || !locationSearchTerm.trim()) {
      setLocationSuggestions([]);
      setIsLocationDropdownOpen(false);
      setLocationSearchError(null);
      return;
    }

    const reqId = ++locationSearchReqIdRef.current;
    const timer = setTimeout(async () => {
      setLoadingLocationSuggestions(true);
      setLocationSearchError(null);
      try {
        const suggestions = await searchFrontendGooglePlaces(locationSearchTerm);
        if (reqId === locationSearchReqIdRef.current) {
          setLocationSuggestions(suggestions);
          setIsLocationDropdownOpen(true);
        }
      } catch (err: any) {
        if (reqId === locationSearchReqIdRef.current) {
          setLocationSuggestions([]);
          setLocationSearchError(err.message || "Unable to search Google Places");
        }
      } finally {
        if (reqId === locationSearchReqIdRef.current) {
          setLoadingLocationSuggestions(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [locationSearchTerm, isChangingLocation]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
      if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target as Node)) {
        setIsLocationDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectPlaceSuggestion = useCallback(
    async (suggestion: AutocompleteSuggestion) => {
      try {
        setLoadingLocationSuggestions(true);
        setIsLocationDropdownOpen(false);
        const placeDetails = await getFrontendPlaceDetails(suggestion.placeId);
        if (placeDetails) {
          setSelectedGooglePlace(placeDetails);
          setLocationSearchTerm("");
          setLocationSuggestions([]);
        } else {
          toast("Could not retrieve detailed place coordinates.");
        }
      } catch (err: any) {
        toast(err.message || "Error fetching place details.");
      } finally {
        setLoadingLocationSuggestions(false);
      }
    },
    [toast]
  );

  const handlePostTypeChange = useCallback((newPostType: "property" | "partner") => {
    setPostType((prev) => {
      if (newPostType === prev) return prev;
      if (newPostType === "property") {
        setImageItems((curr) => {
          revokeBlobUrls(curr);
          return [];
        });
        setArea(0);
        setSecurityDeposit(0);
        setFurnishing("semi_furnished");
        setParking(false);
        setMaintenanceAmount(0);
        setMaintenanceFrequency("yearly");
        setAmenities([]);
      }
      return newPostType;
    });
  }, []);

  const handleAddImageFiles = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newMediaItems: FlatmateMediaItemState[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      isExisting: false,
      file,
      previewUrl: URL.createObjectURL(file),
      uploading: false,
    }));

    setImageItems((prev) => [...prev, ...newMediaItems]);
    e.target.value = "";
  }, []);

  const handleRemoveImageItem = useCallback((id: string) => {
    setImageItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const toggleUserPreference = useCallback((prefId: string) => {
    setUserPreferences((prev) =>
      prev.includes(prefId) ? prev.filter((id) => id !== prefId) : [...prev, prefId]
    );
  }, []);

  const toggleAmenity = useCallback((amenityId: string) => {
    setAmenities((prev) =>
      prev.includes(amenityId) ? prev.filter((id) => id !== amenityId) : [...prev, amenityId]
    );
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateFlatmateForm({
      userId,
      locationValid: !(isChangingLocation && !selectedGooglePlace),
      locationErrorMessage: "Please select a verified location or cancel location change.",
      title,
      rent,
      availableFrom,
      description,
      preferenceOptionsCount: preferenceOptions.length,
      userPreferencesCount: userPreferences.length,
      postType,
      amenityOptionsCount: amenityOptions.length,
      amenitiesCount: amenities.length,
      imageCount: imageItems.length,
      floor,
      totalFloors,
      status,
      rejectionReason,
    });

    if (validationError) {
      toast(validationError);
      return;
    }

    setSubmitting(true);
    const newlyUploadedImageIds: string[] = [];

    const cleanupNewlyUploadedMedia = async () => {
      if (newlyUploadedImageIds.length > 0) {
        await Promise.all(newlyUploadedImageIds.map((id) => deleteImageApi(id))).catch(() => { });
      }
    };

    try {
      let finalImageIds: string[] = [];
      if (imageItems.length > 0) {
        const hasNewFiles = imageItems.some((item) => Boolean(item.file));
        if (hasNewFiles) toast("Uploading requirement photos…");
        const uploadRes = await resolveAndUploadFlatmateImages(imageItems, newlyUploadedImageIds);
        if (uploadRes.error) {
          await cleanupNewlyUploadedMedia();
          setSubmitting(false);
          toast(uploadRes.error);
          return;
        }
        finalImageIds = uploadRes.imageIds;
      }

      let locationId =
        typeof existingLocation === "object" && existingLocation !== null
          ? existingLocation._id
          : existingLocation;

      if (isChangingLocation && selectedGooglePlace) {
        toast("Saving new location…");
        const locRes = await savePlaceLocationApi(selectedGooglePlace);
        if (!locRes.success || !locRes.data?._id) {
          await cleanupNewlyUploadedMedia();
          setSubmitting(false);
          toast(locRes.message || "Failed to save selected Google location");
          return;
        }
        locationId = locRes.data._id;
      }

      toast("Updating flatmate requirement…");
      const payload = buildFlatmateRequirementPayload({
        userId,
        selectedUserType,
        postedBy,
        title,
        description,
        postType,
        propertyType,
        partnerType,
        locationId,
        rent,
        availableFrom,
        genderPreference,
        occupancyPreference,
        brokerage,
        occupationPreference,
        userPreferences,
        status,
        rejectionReason,
        floor,
        totalFloors,
        facing,
        bedrooms,
        area,
        securityDeposit,
        maintenanceCharges: {
          amount: maintenanceAmount,
          frequency: maintenanceFrequency,
        },
        furnishing,
        parking,
        amenities,
        imageIds: finalImageIds,
        videoIds: postType === "property" ? [] : existingVideoIds,
      });

      const res = await updateFlatmateRequirementApi(requirementId, payload);

      if (!res.success || !res.data) {
        await cleanupNewlyUploadedMedia();
        setSubmitting(false);
        toast(res.message || "Failed to update requirement");
        return;
      }

      setSubmitting(false);
      toast("Flatmate requirement updated successfully!");
      router.push(basePath);
    } catch (err: any) {
      await cleanupNewlyUploadedMedia();
      setSubmitting(false);
      toast(err.message || "An unexpected error occurred during update.");
    }
  };

  if (loading) {
    return (
      <>
        <PageHead eyebrow={eyebrow} title="Edit Requirement" sub="Loading requirement details…" />
        <div className="stream" style={{ width: "100%" }}>
          <Card className="p-16 text-center">
            <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
              <RotateCw className="animate-spin text-amber-500" size={24} />
              <p className="text-sm">Retrieving requirement details for editing…</p>
            </div>
          </Card>
        </div>
      </>
    );
  }

  if (loadError || !requirement) {
    return (
      <>
        <PageHead eyebrow={eyebrow} title="Edit Requirement" />
        <div className="stream" style={{ width: "100%" }}>
          <Card className="p-12 text-center space-y-4">
            <h3 className="text-base font-semibold text-rose-600">
              {loadError || "Requirement not found"}
            </h3>
            <Link href={basePath} className="btn btn-brand sm inline-flex items-center gap-2">
              <ArrowLeft size={13} /> Back to Requirements
            </Link>
          </Card>
        </div>
      </>
    );
  }

  const isPartner = postType === "partner";
  const hasUploadingMedia = isPartner && imageItems.some((img) => img.uploading);

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={`Edit Requirement: ${title || requirement.title || "Untitled"}`}
        sub={`Requirement ID: ${requirement._id} • ${postType === "property" ? "Property Requirement" : "Partner Requirement"}`}
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link href={`${basePath}/${requirementId}`} className="btn btn-ghost sm">
              View Details
            </Link>
            <Link href={basePath} className="btn btn-ghost sm">
              <ArrowLeft size={13} /> Back
            </Link>
            <button
              type="submit"
              form="edit-flatmate-form"
              className="btn btn-brand sm"
              disabled={submitting || hasUploadingMedia}
            >
              <Save size={13} />
              {submitting ? "Saving Changes…" : "Save Changes"}
            </button>
          </div>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <Card className="p-6 sm:p-8">
          <form id="edit-flatmate-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Section 1: User / Owner Selection & Requirement Classification */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                1. Owner Identification & Requirement Type
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
                {/* Search User */}
                <div className="relative sm:col-span-2" ref={userDropdownRef}>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Search User <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    placeholder="Search user by name, email, or mobile number…"
                    value={userSearchTerm}
                    onChange={(e) => {
                      setUserSearchTerm(e.target.value);
                      setUserId("");
                      setSelectedUserType("");
                      setPostedBy("flatmate");
                      setIsUserDropdownOpen(true);
                    }}
                    onFocus={() => setIsUserDropdownOpen(true)}
                  />

                  {isUserDropdownOpen && userOptions.length > 0 && (
                    <div className="absolute z-20 w-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {userOptions.map((user) => {
                        const displayName =
                          [user.firstName, user.lastName].filter(Boolean).join(" ") || "Unnamed User";
                        const contactDetails = [user.email, user.mobile].filter(Boolean).join(" • ");
                        return (
                          <div
                            key={user._id}
                            className="px-3.5 py-2.5 hover:bg-amber-50 cursor-pointer flex items-center justify-between transition-colors gap-2"
                            onClick={() => {
                              const nextUserType = normalizeFlatmatePostedBy(user.userType);
                              skipNextUserSearchRef.current = true;
                              setUserId(user._id);
                              setSelectedUserType(nextUserType);
                              setPostedBy(nextUserType);
                              if (nextUserType === "owner") {
                                setBrokerage(false);
                              }
                              setUserSearchTerm(
                                [user.firstName, user.lastName].filter(Boolean).join(" ") ||
                                user.email ||
                                user.mobile ||
                                ""
                              );
                              setIsUserDropdownOpen(false);
                            }}
                          >
                            <div className="min-w-0">
                              <span className="block text-sm font-semibold text-slate-900 truncate">
                                {displayName}
                              </span>
                              <span className="block text-xs text-slate-500 truncate">
                                {contactDetails || "No email or mobile"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {user.userType && (
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-slate-100 text-slate-600">
                                  {user.userType}
                                </span>
                              )}
                              {userId === user._id && (
                                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                                  Selected
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Posted By (Auto) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Posted By (Auto)
                  </label>
                  <select
                    className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium cursor-not-allowed"
                    value={postedBy}
                    disabled
                  >
                    <option value="owner">Owner</option>
                    <option value="flatmate">Flatmate</option>
                    <option value="agent">Agent</option>
                    <option value="tenant">Tenant</option>
                  </select>
                </div>

                {/* Post Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Post Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className={`py-2.5 px-3 text-xs font-bold rounded-xl border text-center transition-all ${postType === "property"
                        ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      onClick={() => handlePostTypeChange("property")}
                    >
                      Need a Room
                    </button>
                    <button
                      type="button"
                      className={`py-2.5 px-3 text-xs font-bold rounded-xl border text-center transition-all ${postType === "partner"
                        ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      onClick={() => handlePostTypeChange("partner")}
                    >
                      Need a Flatmate
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Basic Overview (Location & Title) */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                2. Basic Overview
              </h4>

              {/* Existing Location vs Changing Location */}
              {!isChangingLocation && existingLocation ? (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-amber-900 uppercase tracking-wider block">
                      Current Saved Location:
                    </span>
                    <strong className="text-sm text-slate-900 block truncate">
                      {existingLocation.name || "Location"}
                    </strong>
                    <span className="text-xs text-slate-600 block truncate">
                      {existingLocation.formattedAddress ||
                        [existingLocation.city, existingLocation.state].filter(Boolean).join(", ")}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ml-3 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 rounded-lg transition-colors border border-amber-300 shrink-0"
                    onClick={() => {
                      setIsChangingLocation(true);
                      setLocationSearchTerm("");
                      setSelectedGooglePlace(null);
                    }}
                  >
                    Change Location
                  </button>
                </div>
              ) : isChangingLocation && selectedGooglePlace ? (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-amber-900 uppercase tracking-wider block">
                      New Selected Location:
                    </span>
                    <strong className="text-sm text-slate-900 block truncate">
                      {selectedGooglePlace.name}
                    </strong>
                    <span className="text-xs text-slate-600 block truncate">
                      {selectedGooglePlace.formattedAddress}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ml-3 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 rounded-lg transition-colors border border-rose-200 shrink-0"
                    onClick={() => {
                      setSelectedGooglePlace(null);
                      setLocationSearchTerm("");
                    }}
                  >
                    Reset
                  </button>
                </div>
              ) : (
                <div className="relative" ref={locationDropdownRef}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Search New Location <span className="text-rose-500">*</span>
                    </label>
                    {existingLocation && (
                      <button
                        type="button"
                        className="text-xs text-slate-500 hover:underline"
                        onClick={() => {
                          setIsChangingLocation(false);
                          setSelectedGooglePlace(null);
                        }}
                      >
                        Keep Existing Location
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    placeholder="Search city, sector, neighborhood, or landmark…"
                    value={locationSearchTerm}
                    onChange={(e) => {
                      setLocationSearchTerm(e.target.value);
                      setSelectedGooglePlace(null);
                    }}
                    onFocus={() => {
                      if (locationSuggestions.length > 0) setIsLocationDropdownOpen(true);
                    }}
                  />

                  {loadingLocationSuggestions && (
                    <div className="absolute right-3.5 top-9 text-xs text-slate-400 flex items-center gap-1">
                      <div className="w-3.5 h-3.5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                      <span>Searching Places…</span>
                    </div>
                  )}

                  {locationSearchError && (
                    <p className="text-xs text-rose-600 mt-1">{locationSearchError}</p>
                  )}

                  {isLocationDropdownOpen && locationSuggestions.length > 0 && (
                    <div className="absolute z-20 w-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {locationSuggestions.map((item) => (
                        <div
                          key={item.placeId}
                          className="px-3.5 py-2.5 hover:bg-amber-50 cursor-pointer transition-colors"
                          onClick={() => handleSelectPlaceSuggestion(item)}
                        >
                          <strong className="block text-xs font-bold text-slate-900">
                            {item.mainText || item.description}
                          </strong>
                          <span className="block text-[11px] text-slate-500 truncate">
                            {item.secondaryText || ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                  placeholder={
                    isPartner
                      ? "e.g. Looking for a Flatmate in Indiranagar, Bangalore"
                      : "e.g. Looking for 2 BHK Flat / Room in Koramangala"
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Section 3: Room Specifications (Only when Need a Flatmate) */}
            {isPartner && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  3. Room Specifications
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Occupancy <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={occupancyPreference}
                      onChange={(e) => setOccupancyPreference(e.target.value as any)}
                    >
                      <option value="any">Any</option>
                      <option value="single">Single</option>
                      <option value="shared">Shared</option>
                    </select>
                  </div>

                  {/* Furnishing Status */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Furnishing Status
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={furnishing}
                      onChange={(e) => setFurnishing(e.target.value as any)}
                    >
                      <option value="fully_furnished">Fully Furnished</option>
                      <option value="semi_furnished">Semi Furnished</option>
                      <option value="unfurnished">Unfurnished</option>
                    </select>
                  </div>

                  {/* Approx Monthly Rent */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Approx Monthly Rent (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={rent || ""}
                      onChange={(e) => setRent(Number(e.target.value) || 0)}
                      placeholder="e.g. 15000"
                      required
                    />
                  </div>

                  {/* Security Deposit */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Security Deposit (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={securityDeposit || ""}
                      onChange={(e) => setSecurityDeposit(Number(e.target.value) || 0)}
                      placeholder="e.g. 30000"
                    />
                  </div>

                  {selectedUserType !== "owner" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Brokerage Applicable
                      </label>
                      <select
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={brokerage ? "yes" : "no"}
                        onChange={(e) => setBrokerage(e.target.value === "yes")}
                      >
                        <option value="no">No (Zero Brokerage)</option>
                        <option value="yes">Yes (Brokerage Applicable)</option>
                      </select>
                    </div>
                  )}

                  {/* Available From */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Available From <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={availableFrom}
                      onChange={(e) => setAvailableFrom(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 3 (when Need a Room): Rental Specifications */}
            {!isPartner && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  3. Rental Specifications
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Occupancy Preference */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Occupancy Preference <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={occupancyPreference}
                      onChange={(e) => setOccupancyPreference(e.target.value as any)}
                    >
                      <option value="any">Any</option>
                      <option value="single">Single</option>
                      <option value="shared">Shared</option>
                    </select>
                  </div>

                  {/* Approx Monthly Rent */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Approx Monthly Rent (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={rent || ""}
                      onChange={(e) => setRent(Number(e.target.value) || 0)}
                      placeholder="e.g. 15000"
                      required
                    />
                  </div>

                  {/* Move-in Date */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Move-in Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={availableFrom}
                      onChange={(e) => setAvailableFrom(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 4: Preferences, Description & Amenities */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                4. Preferences
              </h4>

              {/* Gender & Occupation Preferences */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Gender Preference <span className="text-rose-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={genderPreference}
                    onChange={(e) => setGenderPreference(e.target.value as any)}
                  >
                    <option value="any">Any</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Occupation Preference <span className="text-rose-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={occupationPreference}
                    onChange={(e) => setOccupationPreference(e.target.value as any)}
                  >
                    <option value="any">Any Occupation</option>
                    <option value="working_professional">Working Professional</option>
                    <option value="student">Student</option>
                    <option value="self_employed">Self Employed</option>
                    <option value="business_owner">Business Owner</option>
                    <option value="freelancer">Freelancer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* Description (Rich Text Editor, 300 char limit) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description <span className="text-rose-500">*</span>
                </label>
                <ListingRichTextEditor
                  value={description}
                  onChange={setDescription}
                  maxLength={300}
                  restrictContactInfo={true}
                  placeholder={
                    isPartner
                      ? "e.g. Looking for a flatmate — mention house rules, highlights, landmarks…"
                      : "e.g. Looking for a room/flat with roommate — mention preferences…"
                  }
                />
              </div>

              {/* Lifestyle Preferences */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Lifestyle Preferences ({userPreferences.length} selected)
                  </label>
                </div>

                <AdminPreferenceSelector
                  preferenceOptions={preferenceOptions}
                  selectedPreferences={userPreferences}
                  onTogglePreference={toggleUserPreference}
                />
              </div>

              {/* Property Amenities (Only when Need a Flatmate) */}
              {isPartner && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Amenities ({amenities.length} selected)
                    </label>
                  </div>

                  <AdminAmenitySelector
                    amenityOptions={amenityOptions}
                    selectedAmenities={amenities}
                    onToggleAmenity={toggleAmenity}
                  />
                </div>
              )}
            </div>

            {/* Section 6: Media Assets (Photos only, when Need a Flatmate) */}
            {isPartner && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  6. Media Assets (Photos)
                </h4>

                {/* Photo Uploads */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Requirement Photos ({imageItems.length}) <span className="text-rose-500">*</span>
                    </label>
                    <label className="cursor-pointer text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1">
                      <Icon name="upload" size={13} />
                      <span>Add Images</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleAddImageFiles}
                      />
                    </label>
                  </div>

                  {imageItems.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {imageItems.map((img) => (
                        <div
                          key={img.id}
                          className="relative group rounded-xl overflow-hidden aspect-square border border-slate-200 bg-slate-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow transition-opacity"
                            onClick={() => handleRemoveImageItem(img.id)}
                          >
                            <Icon name="x" size={11} />
                          </button>
                          {img.isExisting && (
                            <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded font-mono">
                              Existing
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 border-2 border-dashed border-slate-200 rounded-xl text-center bg-slate-50/50">
                      <p className="text-xs text-slate-400">
                        No photos attached. Click &quot;Add Images&quot; above to upload at least one requirement photo.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Section 7 (or 5): Listing Moderation Status */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {isPartner ? "7. Listing Management & Moderation" : "5. Listing Management & Moderation"}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="draft">Draft</option>
                    <option value="rejected">Rejected</option>
                    <option value="blocked">Blocked</option>
                    <option value="closed">Closed</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
              </div>

              {status === "rejected" && (
                <div>
                  <label className="block text-xs font-semibold text-rose-600 uppercase tracking-wider mb-1">
                    Rejection Reason <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    className="w-full px-3.5 py-2 bg-rose-50 border border-rose-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-rose-500 transition-all font-medium"
                    rows={2}
                    placeholder="Provide explicit reasons for rejecting this requirement…"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    required
                  />
                </div>
              )}
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
              <Link href={basePath} className="btn btn-ghost sm">
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn-brand sm"
                disabled={submitting || hasUploadingMedia}
              >
                {submitting ? "Updating Requirement…" : "Save Changes"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
