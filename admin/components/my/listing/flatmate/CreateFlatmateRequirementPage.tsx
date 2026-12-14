"use client";

import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchUsers,
  fetchUserPreferences,
  fetchPropertyAmenities,
  savePlaceLocationApi,
  deleteImageApi,
  createFlatmateRequirementApi,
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
import { ArrowLeft } from "lucide-react";
import ListingRichTextEditor from "../shared/ListingRichTextEditor";
import AdminAmenitySelector from "../shared/AdminAmenitySelector";
import AdminPreferenceSelector from "../shared/AdminPreferenceSelector";
import {
  FlatmateMediaItemState,
  revokeBlobUrls,
  validateFlatmateForm,
  resolveAndUploadFlatmateImages,
  buildFlatmateRequirementPayload,
  normalizeFlatmatePostedBy,
} from "./flatmateFormHelpers";

interface FormDataState {
  userId: string;
  postedBy: FlatmatePostedBy;
  title: string;
  description: string;
  postType: "property" | "partner";
  propertyType: "room" | "flat" | "pg" | "shared_apartment";
  partnerType: "roommate" | "flatmate";
  floor?: number | "";
  totalFloors?: number | "";
  facing?: string;
  bedrooms?: string;
  area: number;
  rent: number;
  securityDeposit: number;
  maintenanceCharges: {
    amount: number;
    frequency: "monthly" | "yearly" | "included" | "one_time";
  };
  furnishing: "fully_furnished" | "semi_furnished" | "unfurnished";
  parking: boolean;
  brokerage: boolean;
  availableFrom: string;
  genderPreference: "male" | "female" | "other" | "any";
  occupancyPreference: "any" | "single" | "shared";
  occupationPreference:
    | "student"
    | "working_professional"
    | "self_employed"
    | "business_owner"
    | "freelancer"
    | "other"
    | "any";
  userPreferences: string[];
  amenities: string[];
  status: ListingStatus;
  rejectionReason?: string;
}

const DEFAULT_FORM: FormDataState = {
  userId: "",
  postedBy: "flatmate",
  title: "",
  description: "",
  postType: "property",
  propertyType: "room",
  partnerType: "flatmate",
  floor: "",
  totalFloors: "",
  facing: "",
  bedrooms: "",
  area: 0,
  rent: 0,
  securityDeposit: 0,
  maintenanceCharges: {
    amount: 0,
    frequency: "yearly",
  },
  furnishing: "semi_furnished",
  parking: false,
  brokerage: false,
  availableFrom: "",
  genderPreference: "any",
  occupancyPreference: "any",
  occupationPreference: "any",
  userPreferences: [],
  amenities: [],
  status: "approved",
  rejectionReason: "",
};

export default function CreateFlatmateRequirementPage({
  eyebrow = "Flatmate Requirements",
}: {
  eyebrow?: string;
}) {
  usePageMotion();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const basePath = pathname.startsWith("/super-admin")
    ? "/super-admin/flatmate-requirements"
    : "/admin/flatmate-requirements";

  const [formData, setFormData] = useState<FormDataState>(DEFAULT_FORM);

  // User Searchable Picker
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [userOptions, setUserOptions] = useState<UserItem[]>([]);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [selectedUserType, setSelectedUserType] = useState<string>("");
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const hasMountedUserSearchRef = useRef(false);
  const userSearchReqIdRef = useRef(0);

  // Enforce brokerage: false automatically when selected user is an owner
  useEffect(() => {
    if (selectedUserType === "owner" && formData.brokerage) {
      setFormData((prev) => ({ ...prev, brokerage: false }));
    }
  }, [selectedUserType, formData.brokerage]);

  // Location Google Places Autocomplete
  const [locationSearchTerm, setLocationSearchTerm] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [loadingLocationSuggestions, setLoadingLocationSuggestions] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState<string | null>(null);
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [selectedGooglePlace, setSelectedGooglePlace] = useState<SavePlacePayload | null>(null);
  const locationDropdownRef = useRef<HTMLDivElement>(null);
  const locationSearchReqIdRef = useRef(0);

  // Master Options
  const [preferenceOptions, setPreferenceOptions] = useState<UserPreferenceItem[]>([]);
  const [amenityOptions, setAmenityOptions] = useState<PropertyAmenityItem[]>([]);

  // Media Items (Photos only)
  const [imageItems, setImageItems] = useState<FlatmateMediaItemState[]>([]);
  const imageItemsRef = useRef<FlatmateMediaItemState[]>([]);
  imageItemsRef.current = imageItems;

  const [submitting, setSubmitting] = useState(false);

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

  // Load master preferences, amenities, and initial user list concurrently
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

  // Debounced user search (skip redundant initial empty call)
  useEffect(() => {
    if (!hasMountedUserSearchRef.current) {
      hasMountedUserSearchRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      searchUsers(userSearchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchTerm, searchUsers]);

  // Debounced Google Places search with out-of-order protection
  useEffect(() => {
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
          setLocationSearchError(err.message || "Failed to search locations");
        }
      } finally {
        if (reqId === locationSearchReqIdRef.current) {
          setLoadingLocationSuggestions(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [locationSearchTerm]);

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

  const handlePostTypeChange = useCallback((newPostType: "property" | "partner") => {
    setFormData((prev) => {
      if (newPostType === prev.postType) return prev;
      if (newPostType === "property") {
        setImageItems((curr) => {
          revokeBlobUrls(curr);
          return [];
        });
        return {
          ...prev,
          postType: "property",
          propertyType: prev.propertyType || "room",
          area: 0,
          securityDeposit: 0,
          furnishing: "semi_furnished",
          parking: false,
          maintenanceCharges: {
            amount: 0,
            frequency: "yearly",
          },
          amenities: [],
        };
      }
      return {
        ...prev,
        postType: "partner",
        partnerType: prev.partnerType || "flatmate",
      };
    });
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
          toast("Could not retrieve detailed coordinates for selected location.");
        }
      } catch (err: any) {
        toast(err.message || "Error retrieving place details.");
      } finally {
        setLoadingLocationSuggestions(false);
      }
    },
    [toast]
  );

  const handleAddImageFiles = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newMediaItems: FlatmateMediaItemState[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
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
    setFormData((prev) => {
      const exists = prev.userPreferences.includes(prefId);
      return {
        ...prev,
        userPreferences: exists
          ? prev.userPreferences.filter((id) => id !== prefId)
          : [...prev.userPreferences, prefId],
      };
    });
  }, []);

  const toggleAmenity = useCallback((amenityId: string) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(amenityId);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((id) => id !== amenityId)
          : [...prev.amenities, amenityId],
      };
    });
  }, []);

  const handleDescriptionChange = useCallback((val: string) => {
    setFormData((prev) => ({ ...prev, description: val }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateFlatmateForm({
      userId: formData.userId,
      locationValid: Boolean(selectedGooglePlace),
      locationErrorMessage: "Please search and select a verified Google Place location.",
      title: formData.title,
      rent: formData.rent,
      availableFrom: formData.availableFrom,
      description: formData.description,
      preferenceOptionsCount: preferenceOptions.length,
      userPreferencesCount: formData.userPreferences.length,
      postType: formData.postType,
      amenityOptionsCount: amenityOptions.length,
      amenitiesCount: formData.amenities.length,
      imageCount: imageItems.length,
      floor: formData.floor,
      totalFloors: formData.totalFloors,
      status: formData.status,
      rejectionReason: formData.rejectionReason,
    });

    if (validationError) {
      toast(validationError);
      return;
    }

    setSubmitting(true);
    const createdImageIds: string[] = [];

    const cleanupUploadedMedia = async () => {
      if (createdImageIds.length > 0) {
        await Promise.all(createdImageIds.map((id) => deleteImageApi(id))).catch(() => {});
      }
    };

    try {
      let finalImageIds: string[] = [];
      if (imageItems.length > 0) {
        toast("Uploading requirement photos…");
        const uploadRes = await resolveAndUploadFlatmateImages(imageItems, createdImageIds);
        if (uploadRes.error) {
          await cleanupUploadedMedia();
          setSubmitting(false);
          toast(uploadRes.error);
          return;
        }
        finalImageIds = uploadRes.imageIds;
      }

      toast("Saving location…");
      const locRes = await savePlaceLocationApi(selectedGooglePlace!);
      if (!locRes.success || !locRes.data?._id) {
        await cleanupUploadedMedia();
        setSubmitting(false);
        toast(locRes.message || "Failed to save selected Google location");
        return;
      }

      toast("Creating flatmate requirement…");
      const payload = buildFlatmateRequirementPayload({
        userId: formData.userId,
        selectedUserType,
        postedBy: formData.postedBy,
        title: formData.title,
        description: formData.description,
        postType: formData.postType,
        propertyType: formData.propertyType,
        partnerType: formData.partnerType,
        locationId: locRes.data._id,
        rent: formData.rent,
        availableFrom: formData.availableFrom,
        genderPreference: formData.genderPreference,
        occupancyPreference: formData.occupancyPreference,
        brokerage: formData.brokerage,
        occupationPreference: formData.occupationPreference,
        userPreferences: formData.userPreferences,
        status: formData.status,
        rejectionReason: formData.rejectionReason,
        floor: formData.floor,
        totalFloors: formData.totalFloors,
        facing: formData.facing,
        bedrooms: formData.bedrooms,
        area: formData.area,
        securityDeposit: formData.securityDeposit,
        maintenanceCharges: formData.maintenanceCharges,
        furnishing: formData.furnishing,
        parking: formData.parking,
        amenities: formData.amenities,
        imageIds: finalImageIds,
        videoIds: [],
      });

      const res = await createFlatmateRequirementApi(payload);

      if (!res.success || !res.data) {
        await cleanupUploadedMedia();
        setSubmitting(false);
        toast(res.message || "Failed to create Flatmate Requirement");
        return;
      }

      setSubmitting(false);
      toast("Flatmate Requirement created successfully!");
      router.push(basePath);
    } catch (err: any) {
      await cleanupUploadedMedia();
      setSubmitting(false);
      toast(err.message || "An unexpected error occurred during creation.");
    }
  };

  const isPartner = formData.postType === "partner";
  const hasUploadingMedia = isPartner && imageItems.some((img) => img.uploading);

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title="Create Flatmate Requirement"
        sub={
          formData.postType === "property"
            ? "Create requirement post searching for flat/room partner with lifestyle filters."
            : "Create requirement post offering space with full specs, amenities, and media."
        }
        actions={
          <div style={{ display: "flex", gap: 10 }}>
            <Link href={basePath} className="btn btn-ghost sm">
              <ArrowLeft size={13} /> Back to Requirements
            </Link>
            <button
              type="submit"
              form="create-flatmate-form"
              className="btn btn-brand sm"
              disabled={submitting || hasUploadingMedia}
            >
              {submitting ? "Creating Requirement…" : "Create Requirement"}
            </button>
          </div>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <Card className="p-6 sm:p-8">
          <form id="create-flatmate-form" onSubmit={handleSubmit} className="space-y-6">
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
                      setFormData((prev) => ({ ...prev, userId: "", postedBy: "flatmate" }));
                      setSelectedUserType("");
                      setIsUserDropdownOpen(true);
                    }}
                    onFocus={() => setIsUserDropdownOpen(true)}
                    required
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
                              setSelectedUserType(nextUserType);
                              setFormData((prev) => ({
                                ...prev,
                                userId: user._id,
                                postedBy: nextUserType,
                                brokerage: nextUserType === "owner" ? false : prev.brokerage,
                              }));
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
                              {formData.userId === user._id && (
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
                    value={formData.postedBy}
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
                      className={`py-2.5 px-3 text-xs font-bold rounded-xl border text-center transition-all ${
                        formData.postType === "property"
                          ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                      onClick={() => handlePostTypeChange("property")}
                    >
                      Need a Room
                    </button>
                    <button
                      type="button"
                      className={`py-2.5 px-3 text-xs font-bold rounded-xl border text-center transition-all ${
                        formData.postType === "partner"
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

              {/* Location Search / Selection */}
              {selectedGooglePlace ? (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-amber-900 uppercase tracking-wider block">
                      Selected Location:
                    </span>
                    <strong className="text-sm text-slate-900 block truncate">
                      {selectedGooglePlace.name}
                    </strong>
                    <span className="text-xs text-slate-600 block truncate">
                      {selectedGooglePlace.formattedAddress}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 mt-0.5 block">
                      Lat: {selectedGooglePlace.latitude}, Lng: {selectedGooglePlace.longitude}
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
                    Change
                  </button>
                </div>
              ) : (
                <div className="relative" ref={locationDropdownRef}>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Search Location <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    placeholder="Search city, sector, neighborhood, or landmark…"
                    value={locationSearchTerm}
                    onChange={(e) => setLocationSearchTerm(e.target.value)}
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
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>
            </div>

            {/* Section 3: Space & Property Details (Only when Have Room/Flat) */}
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
                      value={formData.occupancyPreference}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, occupancyPreference: e.target.value as any }))
                      }
                    >
                      <option value="any">Any</option>
                      <option value="single">Single</option>
                      <option value="shared">Shared</option>
                    </select>
                  </div>

                  {/* 1. Area (sqft) */}
                  {/* <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Area (sqft)
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.area || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, area: Number(e.target.value) || 0 }))}
                      placeholder="e.g. 1200"
                    />
                  </div> */}

                  {/* 2. Furnishing Status */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Furnishing Status
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.furnishing}
                      onChange={(e) => setFormData((prev) => ({ ...prev, furnishing: e.target.value as any }))}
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
                      value={formData.rent || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, rent: Number(e.target.value) || 0 }))}
                      placeholder="e.g. 15000"
                      required
                    />
                  </div>

                  {/* Security Deposit (Have Room/Flat) */}
                  {isPartner && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Security Deposit (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.securityDeposit || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, securityDeposit: Number(e.target.value) || 0 }))
                        }
                        placeholder="e.g. 30000"
                      />
                    </div>
                  )}

                  {selectedUserType !== "owner" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Brokerage Applicable
                      </label>
                      <select
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.brokerage ? "yes" : "no"}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, brokerage: e.target.value === "yes" }))
                        }
                      >
                        <option value="no">No (Zero Brokerage)</option>
                        <option value="yes">Yes (Brokerage Applicable)</option>
                      </select>
                    </div>
                  )}

                  {/* Available From */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      {isPartner ? "Available From" : "Move-in Date"} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.availableFrom}
                      onChange={(e) => setFormData((prev) => ({ ...prev, availableFrom: e.target.value }))}
                      required
                    />
                  </div>

                  {/* 3. Parking Facility */}
                  {/* <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Parking Facility
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.parking ? "yes" : "no"}
                      onChange={(e) => setFormData((prev) => ({ ...prev, parking: e.target.value === "yes" }))}
                    >
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </div> */}

                  {/* 4. Bedrooms / BHK */}
                  {/* <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Bedrooms / BHK
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.bedrooms || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, bedrooms: e.target.value }))}
                    >
                      <option value="">Select BHK</option>
                      <option value="1_rk">1 RK</option>
                      <option value="1_bhk">1 BHK</option>
                      <option value="2_bhk">2 BHK</option>
                      <option value="3_bhk">3 BHK</option>
                      <option value="4_bhk">4 BHK</option>
                      <option value="5_bhk">5 BHK</option>
                      <option value="5_plus_bhk">5+ BHK</option>
                    </select>
                  </div> */}

                  {/* 5. Facing */}
                  {/* <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Facing
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.facing || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, facing: e.target.value }))}
                    >
                      <option value="">Select Facing</option>
                      <option value="east">East</option>
                      <option value="west">West</option>
                      <option value="north">North</option>
                      <option value="south">South</option>
                      <option value="north_east">North-East</option>
                      <option value="north_west">North-West</option>
                      <option value="south_east">South-East</option>
                      <option value="south_west">South-West</option>
                    </select>
                  </div> */}

                  {/* 6. Floor */}
                  {/* <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Floor
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.floor !== undefined ? formData.floor : ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          floor: e.target.value === "" ? "" : Number(e.target.value),
                        }))
                      }
                      placeholder="0 for Ground floor"
                    />
                  </div> */}

                  {/* 7. Total Floors */}
                  {/* <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Total Floors
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.totalFloors !== undefined ? formData.totalFloors : ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          totalFloors: e.target.value === "" ? "" : Number(e.target.value),
                        }))
                      }
                      placeholder="e.g. 10"
                    />
                  </div> */}
                </div>
              </div>
            )}

            {/* Section 4 (or 3): Rental Specifications */}
            {!isPartner && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  {isPartner ? "4. Rental Specifications" : "3. Rental Specifications"}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Occupancy Preference */}
                  {!isPartner && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Occupancy Preference <span className="text-rose-500">*</span>
                      </label>
                      <select
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.occupancyPreference}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            occupancyPreference: e.target.value as any,
                          }))
                        }
                      >
                        <option value="any">Any</option>
                        <option value="single">Single</option>
                        <option value="shared">Shared</option>
                      </select>
                    </div>
                  )}

                  {/* Approx Monthly Rent */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Approx Monthly Rent (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.rent || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, rent: Number(e.target.value) || 0 }))
                      }
                      placeholder="e.g. 15000"
                      required
                    />
                  </div>

                  {/* Security Deposit (Have Room/Flat) */}
                  {isPartner && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Security Deposit (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.securityDeposit || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            securityDeposit: Number(e.target.value) || 0,
                          }))
                        }
                        placeholder="e.g. 30000"
                      />
                    </div>
                  )}

                  {/* Brokerage Applicable */}
                  {/* {selectedUserType !== "owner" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Brokerage Applicable
                      </label>
                      <select
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.brokerage ? "yes" : "no"}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, brokerage: e.target.value === "yes" }))
                        }
                      >
                        <option value="no">No (Zero Brokerage)</option>
                        <option value="yes">Yes (Brokerage Applicable)</option>
                      </select>
                    </div>
                  )} */}

                  {/* Available From */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      {isPartner ? "Available From" : "Move-in Date"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.availableFrom}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, availableFrom: e.target.value }))
                      }
                      required
                    />
                  </div>

                  {/* Maintenance Amount (Have Room/Flat) */}
                  {isPartner && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Maintenance Amount (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.maintenanceCharges.amount || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            maintenanceCharges: {
                              ...prev.maintenanceCharges,
                              amount: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        placeholder="e.g. 1500"
                      />
                    </div>
                  )}

                  {/* Maintenance Frequency (Have Room/Flat when amount > 0) */}
                  {isPartner && formData.maintenanceCharges.amount > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Maintenance Frequency
                      </label>
                      <select
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        value={formData.maintenanceCharges.frequency}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            maintenanceCharges: {
                              ...prev.maintenanceCharges,
                              frequency: e.target.value as any,
                            },
                          }))
                        }
                      >
                        <option value="included">Included in Rent</option>
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                        <option value="one_time">One Time</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Section 5 (or 4): Preferences, Description & Amenities */}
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
                    value={formData.genderPreference}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, genderPreference: e.target.value as any }))
                    }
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
                    value={formData.occupationPreference}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        occupationPreference: e.target.value as any,
                      }))
                    }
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
                  value={formData.description}
                  onChange={handleDescriptionChange}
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
                    Lifestyle Preferences ({formData.userPreferences.length} selected)
                  </label>
                </div>

                <AdminPreferenceSelector
                  preferenceOptions={preferenceOptions}
                  selectedPreferences={formData.userPreferences}
                  onTogglePreference={toggleUserPreference}
                />
              </div>

              {/* Property Amenities (Only when Have Room/Flat) */}
              {isPartner && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Amenities ({formData.amenities.length} selected)
                    </label>
                  </div>

                  <AdminAmenitySelector
                    amenityOptions={amenityOptions}
                    selectedAmenities={formData.amenities}
                    onToggleAmenity={toggleAmenity}
                  />
                </div>
              )}
            </div>

            {/* Section 6: Media Assets (Photos only, when Have Room/Flat) */}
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
                      <span>Select Images</span>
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
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 border-2 border-dashed border-slate-200 rounded-xl text-center bg-slate-50/50">
                      <p className="text-xs text-slate-400">
                        No photos added. Click &quot;Select Images&quot; above to upload at least one requirement photo.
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
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as any }))}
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

              {formData.status === "rejected" && (
                <div>
                  <label className="block text-xs font-semibold text-rose-600 uppercase tracking-wider mb-1">
                    Rejection Reason <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    className="w-full px-3.5 py-2 bg-rose-50 border border-rose-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-rose-500 transition-all font-medium"
                    rows={2}
                    placeholder="Provide explicit reasons for rejecting this requirement…"
                    value={formData.rejectionReason}
                    onChange={(e) => setFormData((prev) => ({ ...prev, rejectionReason: e.target.value }))}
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
                {submitting ? "Creating Requirement…" : "Create Requirement"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
