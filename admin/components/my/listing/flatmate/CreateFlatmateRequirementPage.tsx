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
  uploadImageApi,
  uploadVideoApi,
  deleteImageApi,
  deleteVideoApi,
  createFlatmateRequirementApi,
  UserItem,
  UserPreferenceItem,
  PropertyAmenityItem,
  PropertyMediaItem,
  AutocompleteSuggestion,
  SavePlacePayload,
  ListingStatus,
} from "@/lib/api";
import { searchFrontendGooglePlaces, getFrontendPlaceDetails } from "@/lib/googlePlaces";
import Icon from "@/components/icons";
import { Card, PageHead } from "@/components/ui";
import { ArrowLeft, Plus } from "lucide-react";

interface MediaItemState {
  id: string;
  file?: File;
  previewUrl: string;
  mediaObject?: PropertyMediaItem;
  uploading: boolean;
  error?: string;
}

interface FormDataState {
  userId: string;
  title: string;
  description: string;
  postType: "property" | "partner";
  propertyType: "room" | "flat" | "pg" | "shared_apartment";
  partnerType: "roommate" | "flatmate";
  postedBy: "owner" | "flatmate";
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
  title: "",
  description: "",
  postType: "property",
  propertyType: "flat",
  partnerType: "flatmate",
  postedBy: "flatmate",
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
  const [, setLoadingUsers] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  // Location Google Places Autocomplete
  const [locationSearchTerm, setLocationSearchTerm] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [loadingLocationSuggestions, setLoadingLocationSuggestions] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState<string | null>(null);
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [selectedGooglePlace, setSelectedGooglePlace] = useState<SavePlacePayload | null>(null);
  const locationDropdownRef = useRef<HTMLDivElement>(null);

  // Master Options
  const [preferenceOptions, setPreferenceOptions] = useState<UserPreferenceItem[]>([]);
  const [amenityOptions, setAmenityOptions] = useState<PropertyAmenityItem[]>([]);

  // Media Items
  const [imageItems, setImageItems] = useState<MediaItemState[]>([]);
  const [videoItems, setVideoItems] = useState<MediaItemState[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const getUserLabel = (user: UserItem): string => {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.length > 0 ? parts.join(" ") : user.email || user.mobile || user._id;
  };

  const handlePostTypeChange = (newPostType: "property" | "partner") => {
    if (newPostType === formData.postType) return;

    if (newPostType === "property") {
      imageItems.forEach((img) => {
        if (img.previewUrl.startsWith("blob:")) URL.revokeObjectURL(img.previewUrl);
      });
      videoItems.forEach((vid) => {
        if (vid.previewUrl.startsWith("blob:")) URL.revokeObjectURL(vid.previewUrl);
      });
      setImageItems([]);
      setVideoItems([]);

      setFormData((prev) => ({
        ...prev,
        postType: "property",
        propertyType: prev.propertyType || "flat",
        area: 0,
        securityDeposit: 0,
        furnishing: "semi_furnished",
        parking: false,
        maintenanceCharges: {
          amount: 0,
          frequency: "yearly",
        },
        amenities: [],
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        postType: "partner",
        partnerType: prev.partnerType || "flatmate",
      }));
    }
  };

  const searchUsers = useCallback(async (query: string) => {
    setLoadingUsers(true);
    const res = await fetchUsers({ limit: 50, search: query });
    if (res.success && res.data) {
      setUserOptions(res.data.users || []);
    }
    setLoadingUsers(false);
  }, []);

  useEffect(() => {
    fetchUserPreferences({ limit: 100 }).then((res) => {
      if (res.success && res.data) {
        setPreferenceOptions(res.data.items || []);
      }
    });
    fetchPropertyAmenities({ limit: 100 }).then((res) => {
      if (res.success && res.data) {
        setAmenityOptions(res.data.items || []);
      }
    });
    searchUsers("");
  }, [searchUsers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(userSearchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchTerm, searchUsers]);

  useEffect(() => {
    if (!locationSearchTerm || !locationSearchTerm.trim()) {
      setLocationSuggestions([]);
      setIsLocationDropdownOpen(false);
      setLocationSearchError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingLocationSuggestions(true);
      setLocationSearchError(null);
      try {
        const suggestions = await searchFrontendGooglePlaces(locationSearchTerm);
        setLocationSuggestions(suggestions);
        setIsLocationDropdownOpen(true);
      } catch (err: any) {
        setLocationSuggestions([]);
        setLocationSearchError(err.message || "Failed to search locations");
      } finally {
        setLoadingLocationSuggestions(false);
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

  const handleSelectPlaceSuggestion = async (suggestion: AutocompleteSuggestion) => {
    try {
      setLoadingLocationSuggestions(true);
      setIsLocationDropdownOpen(false);
      const placeDetails = await getFrontendPlaceDetails(suggestion.placeId);
      if (placeDetails) {
        setSelectedGooglePlace(placeDetails);
        setLocationSearchTerm(placeDetails.name || placeDetails.formattedAddress || suggestion.description);
      } else {
        toast("Could not retrieve detailed coordinates for selected location.");
      }
    } catch (err: any) {
      toast(err.message || "Error retrieving place details.");
    } finally {
      setLoadingLocationSuggestions(false);
    }
  };

  const handleAddImageFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newMediaItems: MediaItemState[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      uploading: false,
    }));

    setImageItems((prev) => [...prev, ...newMediaItems]);
    e.target.value = "";
  };

  const handleRemoveImageItem = (id: string) => {
    setImageItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleAddVideoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newMediaItems: MediaItemState[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      uploading: false,
    }));

    setVideoItems((prev) => [...prev, ...newMediaItems]);
    e.target.value = "";
  };

  const handleRemoveVideoItem = (id: string) => {
    setVideoItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const toggleUserPreference = (prefId: string) => {
    setFormData((prev) => {
      const exists = prev.userPreferences.includes(prefId);
      return {
        ...prev,
        userPreferences: exists
          ? prev.userPreferences.filter((id) => id !== prefId)
          : [...prev.userPreferences, prefId],
      };
    });
  };

  const toggleAmenity = (amenityId: string) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(amenityId);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((id) => id !== amenityId)
          : [...prev.amenities, amenityId],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const resolvedUserId = formData.userId || (userOptions.length > 0 ? userOptions[0]._id : "");
    if (!resolvedUserId) {
      toast("Please select a target user/owner for this requirement.");
      return;
    }

    if (!selectedGooglePlace) {
      toast("Please search and select a verified Google Place location.");
      return;
    }

    if (!formData.title.trim()) {
      toast("Title is required.");
      return;
    }

    if (formData.rent <= 0) {
      toast("Approx rent amount must be greater than zero.");
      return;
    }

    if (preferenceOptions.length >= 3 && formData.userPreferences.length < 3) {
      toast("Please select at least 3 user preferences.");
      return;
    }

    if (formData.postType === "partner") {
      if (amenityOptions.length >= 3 && formData.amenities.length < 3) {
        toast("Please select at least 3 property amenities.");
        return;
      }

      if (imageItems.length === 0) {
        toast("At least one requirement photo is required for partner requirements.");
        return;
      }

      if (
        formData.floor !== "" &&
        formData.floor !== undefined &&
        formData.totalFloors !== "" &&
        formData.totalFloors !== undefined
      ) {
        if (Number(formData.floor) > Number(formData.totalFloors)) {
          toast("Floor cannot exceed total floors.");
          return;
        }
      }
    }

    if (formData.status === "rejected" && !formData.rejectionReason?.trim()) {
      toast("Rejection reason is required when status is set to rejected.");
      return;
    }

    setSubmitting(true);
    const createdImageIds: string[] = [];
    const createdVideoIds: string[] = [];

    const cleanupUploadedMedia = async () => {
      if (createdImageIds.length > 0) {
        await Promise.all(createdImageIds.map((id) => deleteImageApi(id))).catch(() => {});
      }
      if (createdVideoIds.length > 0) {
        await Promise.all(createdVideoIds.map((id) => deleteVideoApi(id))).catch(() => {});
      }
    };

    try {
      if (imageItems.length > 0) {
        toast("Uploading requirement photos…");
        for (const imgItem of imageItems) {
          if (imgItem.file) {
            const res = await uploadImageApi(imgItem.file, "flatmate", "image");
            if (!res.success || !res.data?._id) {
              await cleanupUploadedMedia();
              setSubmitting(false);
              toast(`Failed to upload image "${imgItem.file.name}": ${res.message || "Upload error"}`);
              return;
            }
            createdImageIds.push(res.data._id);
          } else if (imgItem.mediaObject?._id) {
            createdImageIds.push(imgItem.mediaObject._id);
          }
        }
      }

      if (videoItems.length > 0) {
        toast("Uploading walkthrough videos…");
        for (const vidItem of videoItems) {
          if (vidItem.file) {
            const res = await uploadVideoApi(vidItem.file, "flatmate", "video");
            if (!res.success || !res.data?._id) {
              await cleanupUploadedMedia();
              setSubmitting(false);
              toast(`Failed to upload video "${vidItem.file.name}": ${res.message || "Upload error"}`);
              return;
            }
            createdVideoIds.push(res.data._id);
          } else if (vidItem.mediaObject?._id) {
            createdVideoIds.push(vidItem.mediaObject._id);
          }
        }
      }

      toast("Saving location…");
      const locRes = await savePlaceLocationApi(selectedGooglePlace);
      if (!locRes.success || !locRes.data?._id) {
        await cleanupUploadedMedia();
        setSubmitting(false);
        toast(locRes.message || "Failed to save selected Google location");
        return;
      }

      const locationId = locRes.data._id;

      toast("Creating flatmate requirement…");
      const isProperty = formData.postType === "property";

      const payload: any = {
        userId: resolvedUserId,
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        postType: formData.postType,
        location: locationId,
        rent: Number(formData.rent),
        availableFrom: formData.availableFrom || new Date().toISOString().split("T")[0],
        genderPreference: formData.genderPreference,
        occupancyPreference: formData.occupancyPreference,
        brokerage: formData.brokerage,
        occupationPreference: formData.occupationPreference,
        userPreferences: formData.userPreferences,
        status: formData.status,
        rejectionReason: formData.status === "rejected" ? formData.rejectionReason : undefined,
      };

      if (isProperty) {
        payload.propertyType = formData.propertyType || "flat";
        payload.postedBy = formData.postedBy || "flatmate";
        payload.area = 0;
        payload.securityDeposit = 0;
        payload.maintenanceCharges = { amount: 0, frequency: "yearly" };
        payload.furnishing = "semi_furnished";
        payload.parking = false;
        payload.amenities = [];
        payload.images = createdImageIds;
        payload.videos = createdVideoIds;
      } else {
        payload.partnerType = formData.partnerType || "flatmate";
        payload.postedBy = formData.postedBy || "flatmate";
        if (
          formData.floor !== "" ||
          formData.totalFloors !== "" ||
          formData.facing ||
          formData.bedrooms
        ) {
          payload.propertyDetails = {
            ...(formData.floor !== "" && { floor: Number(formData.floor) }),
            ...(formData.totalFloors !== "" && {
              totalFloors: Number(formData.totalFloors),
            }),
            ...(formData.facing && { facing: formData.facing }),
            ...(formData.bedrooms && { bedrooms: formData.bedrooms }),
          };
        }
        payload.area = Number(formData.area) || 0;
        payload.securityDeposit = Number(formData.securityDeposit) || 0;
        payload.maintenanceCharges =
          Number(formData.maintenanceCharges.amount) > 0
            ? {
                amount: Number(formData.maintenanceCharges.amount),
                frequency: formData.maintenanceCharges.frequency || "yearly",
              }
            : { amount: 0, frequency: "yearly" };
        payload.furnishing = formData.furnishing;
        payload.parking = formData.parking;
        payload.amenities = formData.amenities;
        payload.images = createdImageIds;
        payload.videos = createdVideoIds;
      }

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
          <Link href={basePath} className="btn btn-ghost sm">
            <ArrowLeft size={13} /> Back to Requirements
          </Link>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <Card className="p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* User Assignment & Post Type */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                1. Requirement Ownership & Type
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Searchable User Dropdown */}
                <div className="relative" ref={userDropdownRef}>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Assign User / Owner <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      placeholder="Type name, email or phone to search user…"
                      value={
                        formData.userId
                          ? (() => {
                              const found = userOptions.find((u) => u._id === formData.userId);
                              return found ? getUserLabel(found) : userSearchTerm;
                            })()
                          : userSearchTerm
                      }
                      onChange={(e) => {
                        setUserSearchTerm(e.target.value);
                        setFormData((prev) => ({ ...prev, userId: "" }));
                        setIsUserDropdownOpen(true);
                      }}
                      onFocus={() => setIsUserDropdownOpen(true)}
                    />
                    {formData.userId && (
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, userId: "" }));
                          setUserSearchTerm("");
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {isUserDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-100">
                      {userOptions.length > 0 ? (
                        userOptions.map((user) => (
                          <div
                            key={user._id}
                            className="p-2.5 hover:bg-amber-50 cursor-pointer flex flex-col transition-colors"
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, userId: user._id }));
                              setUserSearchTerm(`${getUserLabel(user)} (${user.email || user.mobile || user._id})`);
                              setIsUserDropdownOpen(false);
                            }}
                          >
                            <span className="text-sm font-semibold text-slate-900">{getUserLabel(user)}</span>
                            <span className="text-xs text-slate-500">{user.email || user.mobile || user._id}</span>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-xs text-slate-500 text-center">No users found.</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Post Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Post Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all ${
                        formData.postType === "property"
                          ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                      onClick={() => handlePostTypeChange("property")}
                    >
                      Need Room/Flat
                    </button>
                    <button
                      type="button"
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all ${
                        formData.postType === "partner"
                          ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                      onClick={() => handlePostTypeChange("partner")}
                    >
                      Have Room/Flat
                    </button>
                  </div>
                </div>
              </div>

              {/* Sub-type selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formData.postType === "property" ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Looking For Property Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.propertyType}
                      onChange={(e) => setFormData((prev) => ({ ...prev, propertyType: e.target.value as any }))}
                    >
                      <option value="flat">Flat</option>
                      <option value="room">Room</option>
                      <option value="pg">PG</option>
                      <option value="shared_apartment">Shared Apartment</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Looking For Partner Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.partnerType}
                      onChange={(e) => setFormData((prev) => ({ ...prev, partnerType: e.target.value as any }))}
                    >
                      <option value="flatmate">Flatmate</option>
                      <option value="roommate">Roommate</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Posted By <span className="text-rose-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.postedBy}
                    onChange={(e) => setFormData((prev) => ({ ...prev, postedBy: e.target.value as any }))}
                  >
                    <option value="flatmate">Flatmate</option>
                    <option value="owner">Owner</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Location & Title */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                2. Location & Overview
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Location Search Input */}
                <div className="relative" ref={locationDropdownRef}>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Google Place Location <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      placeholder="Search city, area, or society…"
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
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-amber-500">
                        Searching…
                      </div>
                    )}
                  </div>

                  {locationSearchError && (
                    <p className="text-xs text-rose-500 mt-1">{locationSearchError}</p>
                  )}

                  {isLocationDropdownOpen && locationSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-100">
                      {locationSuggestions.map((suggestion) => (
                        <div
                          key={suggestion.placeId}
                          className="p-2.5 hover:bg-amber-50 cursor-pointer flex flex-col transition-colors"
                          onClick={() => handleSelectPlaceSuggestion(suggestion)}
                        >
                          <span className="text-sm font-semibold text-slate-900">
                            {suggestion.mainText || suggestion.description}
                          </span>
                          <span className="text-xs text-slate-500">
                            {suggestion.secondaryText || ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedGooglePlace && (
                    <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                      ✓ Selected: <strong>{selectedGooglePlace.name}</strong> ({selectedGooglePlace.address?.city || selectedGooglePlace.formattedAddress})
                    </div>
                  )}
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Requirement Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    placeholder="e.g. Need Flatmate for 2BHK in Indiranagar"
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                  rows={3}
                  placeholder="Describe your requirement, preferences, house rules, or expectations in detail…"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </div>

            {/* Space Specifications (Only when Have Room/Flat) */}
            {formData.postType === "partner" && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  3. Space & Physical Specifications
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Floor
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.floor}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          floor: e.target.value === "" ? "" : Number(e.target.value),
                        }))
                      }
                      placeholder="e.g. 2"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Total Floors
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.totalFloors}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          totalFloors: e.target.value === "" ? "" : Number(e.target.value),
                        }))
                      }
                      placeholder="e.g. 5"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Facing
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.facing}
                      onChange={(e) => setFormData((prev) => ({ ...prev, facing: e.target.value }))}
                    >
                      <option value="">Select</option>
                      <option value="North">North</option>
                      <option value="East">East</option>
                      <option value="West">West</option>
                      <option value="South">South</option>
                      <option value="North-East">North-East</option>
                      <option value="North-West">North-West</option>
                      <option value="South-East">South-East</option>
                      <option value="South-West">South-West</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Bedrooms
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.bedrooms}
                      onChange={(e) => setFormData((prev) => ({ ...prev, bedrooms: e.target.value }))}
                    >
                      <option value="">Select</option>
                      <option value="1rk">1 RK</option>
                      <option value="1bhk">1 BHK</option>
                      <option value="2bhk">2 BHK</option>
                      <option value="3bhk">3 BHK</option>
                      <option value="4bhk">4 BHK</option>
                      <option value="4plus_bhk">4+ BHK</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Area (Sq Ft)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.area || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, area: Number(e.target.value) }))}
                      placeholder="e.g. 1200"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Furnishing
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

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="parking-check"
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                      checked={formData.parking}
                      onChange={(e) => setFormData((prev) => ({ ...prev, parking: e.target.checked }))}
                    />
                    <label htmlFor="parking-check" className="text-xs font-semibold text-slate-700 cursor-pointer">
                      Parking Facility Available
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Financial & Tenancy Details */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {formData.postType === "partner" ? "4. Financial & Rental Terms" : "3. Financial & Rental Terms"}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Approx Monthly Rent (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.rent || ""}
                    onChange={(e) => setFormData((prev) => ({ ...prev, rent: Number(e.target.value) }))}
                    placeholder="e.g. 15000"
                    required
                  />
                </div>

                {formData.postType === "partner" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Security Deposit (₹)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.securityDeposit || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, securityDeposit: Number(e.target.value) }))}
                      placeholder="e.g. 30000"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Available From Date
                  </label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.availableFrom}
                    onChange={(e) => setFormData((prev) => ({ ...prev, availableFrom: e.target.value }))}
                  />
                </div>
              </div>

              {formData.postType === "partner" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Maintenance Amount (₹)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={formData.maintenanceCharges.amount || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          maintenanceCharges: {
                            ...prev.maintenanceCharges,
                            amount: Number(e.target.value),
                          },
                        }))
                      }
                      placeholder="e.g. 1500"
                    />
                  </div>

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
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                      <option value="included">Included in Rent</option>
                      <option value="one_time">One-time</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="brokerage-check"
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                  checked={formData.brokerage}
                  onChange={(e) => setFormData((prev) => ({ ...prev, brokerage: e.target.checked }))}
                />
                <label htmlFor="brokerage-check" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Brokerage Applicable for this requirement
                </label>
              </div>
            </div>

            {/* Lifestyle & Match Preferences */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {formData.postType === "partner" ? "5. Tenant & Lifestyle Preferences" : "4. Lifestyle Preferences"}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Gender Preference
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.genderPreference}
                    onChange={(e) => setFormData((prev) => ({ ...prev, genderPreference: e.target.value as any }))}
                  >
                    <option value="any">Any / No Preference</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Occupancy Preference
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.occupancyPreference}
                    onChange={(e) => setFormData((prev) => ({ ...prev, occupancyPreference: e.target.value as any }))}
                  >
                    <option value="any">Any</option>
                    <option value="single">Single</option>
                    <option value="shared">Shared</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Occupation Preference
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.occupationPreference}
                    onChange={(e) => setFormData((prev) => ({ ...prev, occupationPreference: e.target.value as any }))}
                  >
                    <option value="any">Any</option>
                    <option value="working_professional">Working Professional</option>
                    <option value="student">Student</option>
                    <option value="self_employed">Self Employed</option>
                    <option value="business_owner">Business Owner</option>
                    <option value="freelancer">Freelancer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* User / Lifestyle Preferences Multiselect Chips */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  User / Lifestyle Preferences (Select at least 3) <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
                  {preferenceOptions.map((pref) => {
                    const isSelected = formData.userPreferences.includes(pref._id);
                    return (
                      <button
                        key={pref._id}
                        type="button"
                        onClick={() => toggleUserPreference(pref._id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          isSelected
                            ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {pref.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Property Amenities (Only for partner requirements) */}
            {formData.postType === "partner" && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  6. Property Amenities (Select at least 3) <span className="text-rose-500">*</span>
                </h4>
                <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
                  {amenityOptions.map((amenity) => {
                    const isSelected = formData.amenities.includes(amenity._id);
                    return (
                      <button
                        key={amenity._id}
                        type="button"
                        onClick={() => toggleAmenity(amenity._id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          isSelected
                            ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {amenity.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Media Uploads (Only for partner requirements) */}
            {formData.postType === "partner" && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  7. Media Assets (Photos & Videos)
                </h4>

                {/* Photos */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Requirement Photos <span className="text-rose-500">*</span>
                    </label>
                    <label className="btn btn-ghost sm cursor-pointer inline-flex items-center gap-1.5">
                      <Plus size={13} />
                      <span>Select Photos</span>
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
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {imageItems.map((img) => (
                        <div
                          key={img.id}
                          className="relative group rounded-xl overflow-hidden aspect-square border border-slate-200 bg-slate-100 flex items-center justify-center"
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
                      <p className="text-xs text-slate-400">No photos selected. Please upload at least one image.</p>
                    </div>
                  )}
                </div>

                {/* Videos */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Walkthrough Videos (Optional)
                    </label>
                    <label className="btn btn-ghost sm cursor-pointer inline-flex items-center gap-1.5">
                      <Plus size={13} />
                      <span>Select Videos</span>
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        className="hidden"
                        onChange={handleAddVideoFiles}
                      />
                    </label>
                  </div>

                  {videoItems.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {videoItems.map((vid) => (
                        <div
                          key={vid.id}
                          className="relative group rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-900 flex items-center justify-center"
                        >
                          <video src={vid.previewUrl} className="w-full h-full object-cover" controls />
                          <button
                            type="button"
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow z-10 transition-opacity"
                            onClick={() => handleRemoveVideoItem(vid.id)}
                          >
                            <Icon name="x" size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 border-2 border-dashed border-slate-200 rounded-xl text-center bg-slate-50/50">
                      <p className="text-xs text-slate-400">Optional: Add walkthrough videos of the property.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Moderation Status */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {formData.postType === "partner" ? "8. Listing Moderation" : "5. Listing Moderation"}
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
                disabled={
                  submitting ||
                  (formData.postType === "partner" &&
                    (imageItems.some((img) => img.uploading) || videoItems.some((vid) => vid.uploading)))
                }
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
