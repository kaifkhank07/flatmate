"use client";

import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchFlatmateRequirementById,
  updateFlatmateRequirementApi,
  savePlaceLocationApi,
  uploadImageApi,
  uploadVideoApi,
  deleteImageApi,
  deleteVideoApi,
  fetchUserPreferences,
  fetchPropertyAmenities,
  FlatmateRequirementItem,
  PropertyMediaItem,
  UserPreferenceItem,
  PropertyAmenityItem,
  AutocompleteSuggestion,
  SavePlacePayload,
  ListingStatus,
} from "@/lib/api";
import { searchFrontendGooglePlaces, getFrontendPlaceDetails } from "@/lib/googlePlaces";
import Icon from "@/components/icons";
import { Card, PageHead } from "@/components/ui";
import { ArrowLeft, Plus, RotateCw } from "lucide-react";

interface MediaItemState {
  id: string;
  file?: File;
  previewUrl: string;
  mediaObject?: PropertyMediaItem;
  uploading: boolean;
  error?: string;
}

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

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [postType, setPostType] = useState<"property" | "partner">("property");
  const [propertyType, setPropertyType] = useState<"room" | "flat" | "pg" | "shared_apartment">("flat");
  const [partnerType, setPartnerType] = useState<"roommate" | "flatmate">("flatmate");
  const [postedBy, setPostedBy] = useState<"owner" | "flatmate">("flatmate");
  const [floor, setFloor] = useState<number | "">("");
  const [totalFloors, setTotalFloors] = useState<number | "">("");
  const [facing, setFacing] = useState<string>("");
  const [bedrooms, setBedrooms] = useState<string>("");
  const [area, setArea] = useState(0);
  const [rent, setRent] = useState(0);
  const [securityDeposit, setSecurityDeposit] = useState(0);
  const [maintenanceAmount, setMaintenanceAmount] = useState(0);
  const [maintenanceFrequency, setMaintenanceFrequency] = useState<"monthly" | "yearly" | "included" | "one_time">("yearly");
  const [furnishing, setFurnishing] = useState<"fully_furnished" | "semi_furnished" | "unfurnished">("semi_furnished");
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

  // Master Options
  const [preferenceOptions, setPreferenceOptions] = useState<UserPreferenceItem[]>([]);
  const [amenityOptions, setAmenityOptions] = useState<PropertyAmenityItem[]>([]);

  // Media Items State
  const [imageItems, setImageItems] = useState<MediaItemState[]>([]);
  const [videoItems, setVideoItems] = useState<MediaItemState[]>([]);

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
  }, []);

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
        setTitle(item.title || "");
        setDescription(item.description || "");
        setPostType(item.postType || "property");
        setPropertyType(item.propertyType || "flat");
        setPartnerType(item.partnerType || "flatmate");
        setPostedBy((item.postedBy as any) || "flatmate");
        setFloor(
          item.propertyDetails?.floor !== undefined
            ? item.propertyDetails.floor
            : ""
        );
        setTotalFloors(
          item.propertyDetails?.totalFloors !== undefined
            ? item.propertyDetails.totalFloors
            : ""
        );
        setFacing(item.propertyDetails?.facing || "");
        setBedrooms(item.propertyDetails?.bedrooms || "");
        setArea(item.area || 0);
        setRent(typeof item.rent === "number" ? item.rent : (item as any).budget || 0);
        setSecurityDeposit(item.securityDeposit || 0);
        setMaintenanceAmount(item.maintenanceCharges?.amount || 0);
        setMaintenanceFrequency((item.maintenanceCharges?.frequency as any) || "yearly");
        setFurnishing(item.furnishing || "semi_furnished");
        setParking(Boolean(item.parking));
        setBrokerage(Boolean(item.brokerage));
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
        if (dateStr) {
          setAvailableFrom(new Date(dateStr).toISOString().split("T")[0]);
        } else {
          setAvailableFrom("");
        }

        setStatus((item.status as ListingStatus) || "pending");
        setRejectionReason(item.rejectionReason || "");

        setExistingLocation(item.location);
        setSelectedGooglePlace(null);
        setIsChangingLocation(false);
        setLocationSearchTerm("");

        const existingImgs: MediaItemState[] = ((item.images as any[]) || []).map((imgObj: any) => ({
          id: imgObj._id || imgObj.id || `img-${Math.random()}`,
          previewUrl: imgObj.url || imgObj.path,
          mediaObject: imgObj,
          uploading: false,
        }));
        setImageItems(existingImgs);

        const existingVids: MediaItemState[] = ((item.videos as any[]) || []).map((vidObj: any) => ({
          id: vidObj._id || vidObj.id || `vid-${Math.random()}`,
          previewUrl: vidObj.url || vidObj.path,
          mediaObject: vidObj,
          uploading: false,
        }));
        setVideoItems(existingVids);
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

  // Google Places Autocomplete Effect
  useEffect(() => {
    if (!isChangingLocation) return;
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
        setLocationSearchError(err.message || "Unable to search Google Places");
      } finally {
        setLoadingLocationSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [locationSearchTerm, isChangingLocation]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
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
        toast("Could not retrieve detailed place coordinates.");
      }
    } catch (err: any) {
      toast(err.message || "Error fetching place details.");
    } finally {
      setLoadingLocationSuggestions(false);
    }
  };

  const handlePostTypeChange = (newPostType: "property" | "partner") => {
    if (newPostType === postType) return;
    setPostType(newPostType);

    if (newPostType === "property") {
      imageItems.forEach((img) => {
        if (img.previewUrl.startsWith("blob:")) URL.revokeObjectURL(img.previewUrl);
      });
      videoItems.forEach((vid) => {
        if (vid.previewUrl.startsWith("blob:")) URL.revokeObjectURL(vid.previewUrl);
      });
      setImageItems([]);
      setVideoItems([]);
      setArea(0);
      setSecurityDeposit(0);
      setFurnishing("semi_furnished");
      setParking(false);
      setMaintenanceAmount(0);
      setMaintenanceFrequency("yearly");
      setAmenities([]);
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
    setUserPreferences((prev) =>
      prev.includes(prefId) ? prev.filter((id) => id !== prefId) : [...prev, prefId]
    );
  };

  const toggleAmenity = (amenityId: string) => {
    setAmenities((prev) =>
      prev.includes(amenityId) ? prev.filter((id) => id !== amenityId) : [...prev, amenityId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast("Title is required.");
      return;
    }

    if (rent <= 0) {
      toast("Rent amount must be greater than zero.");
      return;
    }

    if (isChangingLocation && !selectedGooglePlace) {
      toast("Please select a verified location or cancel location change.");
      return;
    }

    if (!availableFrom) {
      toast("Please select an available from date.");
      return;
    }

    if (preferenceOptions.length >= 3 && userPreferences.length < 3) {
      toast("Please select at least 3 user preferences.");
      return;
    }

    if (postType === "partner") {
      if (amenityOptions.length >= 3 && amenities.length < 3) {
        toast("Please select at least 3 property amenities.");
        return;
      }

      if (imageItems.length === 0) {
        toast("At least one requirement photo is required for partner requirements.");
        return;
      }

      if (
        floor !== "" &&
        floor !== undefined &&
        totalFloors !== "" &&
        totalFloors !== undefined
      ) {
        if (Number(floor) > Number(totalFloors)) {
          toast("Floor cannot exceed total floors.");
          return;
        }
      }
    }

    if (status === "rejected" && !rejectionReason.trim()) {
      toast("Rejection reason is required when status is set to rejected.");
      return;
    }

    setSubmitting(true);

    const newlyUploadedImageIds: string[] = [];
    const newlyUploadedVideoIds: string[] = [];

    const cleanupNewlyUploadedMedia = async () => {
      if (newlyUploadedImageIds.length > 0) {
        await Promise.all(newlyUploadedImageIds.map((id) => deleteImageApi(id))).catch(() => {});
      }
      if (newlyUploadedVideoIds.length > 0) {
        await Promise.all(newlyUploadedVideoIds.map((id) => deleteVideoApi(id))).catch(() => {});
      }
    };

    try {
      const finalImageIds: string[] = [];
      const finalVideoIds: string[] = [];

      for (const item of imageItems) {
        if (item.file) {
          toast(`Uploading photo "${item.file.name}"…`);
          const res = await uploadImageApi(item.file, "flatmate", "image");
          if (!res.success || !res.data?._id) {
            await cleanupNewlyUploadedMedia();
            setSubmitting(false);
            toast(`Failed to upload photo "${item.file.name}": ${res.message || "Upload error"}`);
            return;
          }
          newlyUploadedImageIds.push(res.data._id);
          finalImageIds.push(res.data._id);
        } else if (item.mediaObject?._id) {
          finalImageIds.push(item.mediaObject._id);
        }
      }

      for (const item of videoItems) {
        if (item.file) {
          toast(`Uploading video "${item.file.name}"…`);
          const res = await uploadVideoApi(item.file, "flatmate", "video");
          if (!res.success || !res.data?._id) {
            await cleanupNewlyUploadedMedia();
            setSubmitting(false);
            toast(`Failed to upload video "${item.file.name}": ${res.message || "Upload error"}`);
            return;
          }
          newlyUploadedVideoIds.push(res.data._id);
          finalVideoIds.push(res.data._id);
        } else if (item.mediaObject?._id) {
          finalVideoIds.push(item.mediaObject._id);
        }
      }

      let locationId = typeof existingLocation === "object" && existingLocation !== null ? existingLocation._id : existingLocation;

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
      const isProperty = postType === "property";

      const payload: any = {
        title: title.trim(),
        description: description.trim() || undefined,
        postType,
        location: locationId,
        rent: Number(rent),
        availableFrom,
        genderPreference,
        occupancyPreference,
        brokerage,
        occupationPreference,
        userPreferences,
        status,
        rejectionReason: status === "rejected" ? rejectionReason : undefined,
      };

      if (isProperty) {
        payload.propertyType = propertyType || "flat";
        payload.postedBy = postedBy || "flatmate";
        payload.area = 0;
        payload.securityDeposit = 0;
        payload.maintenanceCharges = { amount: 0, frequency: "yearly" };
        payload.furnishing = "semi_furnished";
        payload.parking = false;
        payload.amenities = [];
        payload.images = finalImageIds;
        payload.videos = finalVideoIds;
      } else {
        payload.partnerType = partnerType || "flatmate";
        payload.postedBy = postedBy || "flatmate";
        if (floor !== "" || totalFloors !== "" || facing || bedrooms) {
          payload.propertyDetails = {
            ...(floor !== "" && { floor: Number(floor) }),
            ...(totalFloors !== "" && { totalFloors: Number(totalFloors) }),
            ...(facing && { facing }),
            ...(bedrooms && { bedrooms }),
          };
        }
        payload.area = Number(area) || 0;
        payload.securityDeposit = Number(securityDeposit) || 0;
        payload.maintenanceCharges =
          Number(maintenanceAmount) > 0
            ? {
                amount: Number(maintenanceAmount),
                frequency: maintenanceFrequency || "yearly",
              }
            : { amount: 0, frequency: "yearly" };
        payload.furnishing = furnishing;
        payload.parking = parking;
        payload.amenities = amenities;
        payload.images = finalImageIds;
        payload.videos = finalVideoIds;
      }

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

  const getLocationLabel = (loc: any) => {
    if (!loc) return "No location specified";
    if (typeof loc === "object") {
      return loc.name || loc.formattedAddress || loc.city || loc.state || "Location";
    }
    return String(loc);
  };

  if (loading) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow}
          title="Edit Requirement"
          sub="Loading requirement details…"
        />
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

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={`Edit Requirement: ${requirement.title}`}
        sub={`Requirement ID: ${requirement._id} • ${postType === "property" ? "Property Requirement" : "Partner Requirement"}`}
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link href={`${basePath}/${requirementId}`} className="btn btn-ghost sm">
              View Details
            </Link>
            <Link href={basePath} className="btn btn-ghost sm">
              <ArrowLeft size={13} /> Back
            </Link>
          </div>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <Card className="p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Requirement Ownership & Type */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                1. Requirement Ownership & Classification
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Post Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Post Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all ${
                        postType === "property"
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
                        postType === "partner"
                          ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                      onClick={() => handlePostTypeChange("partner")}
                    >
                      Have Room/Flat
                    </button>
                  </div>
                </div>

                {/* Sub-type selectors */}
                {postType === "property" ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Looking For Property Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value as any)}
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
                      value={partnerType}
                      onChange={(e) => setPartnerType(e.target.value as any)}
                    >
                      <option value="flatmate">Flatmate</option>
                      <option value="roommate">Roommate</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Posted By <span className="text-rose-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={postedBy}
                    onChange={(e) => setPostedBy(e.target.value as any)}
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

              <div className="space-y-3">
                {/* Existing Location vs Changing Location */}
                {!isChangingLocation ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="flex items-center gap-2">
                      <Icon name="map-pin" size={16} />
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase">Current Location</div>
                        <div className="text-sm font-bold text-slate-900">{getLocationLabel(existingLocation)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost sm text-amber-600 font-semibold"
                      onClick={() => {
                        setIsChangingLocation(true);
                        setLocationSearchTerm("");
                        setSelectedGooglePlace(null);
                      }}
                    >
                      Change Location
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl space-y-3" ref={locationDropdownRef}>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-amber-900 uppercase tracking-wider">
                        Select New Google Place Location <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        className="text-xs text-slate-500 hover:text-slate-800 underline"
                        onClick={() => {
                          setIsChangingLocation(false);
                          setSelectedGooglePlace(null);
                          setLocationSearchTerm("");
                        }}
                      >
                        Keep Existing Location
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                        placeholder="Search city, area, or society…"
                        value={locationSearchTerm}
                        onChange={(e) => {
                          setLocationSearchTerm(e.target.value);
                          setSelectedGooglePlace(null);
                        }}
                      />
                      {loadingLocationSuggestions && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-amber-500">
                          Searching…
                        </div>
                      )}
                    </div>

                    {locationSearchError && (
                      <p className="text-xs text-rose-500">{locationSearchError}</p>
                    )}

                    {isLocationDropdownOpen && locationSuggestions.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-100">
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
                      <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                        ✓ Selected New Location: <strong>{selectedGooglePlace.name}</strong> ({selectedGooglePlace.address?.city || selectedGooglePlace.formattedAddress})
                      </div>
                    )}
                  </div>
                )}

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Requirement Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    placeholder="e.g. Need Flatmate for 2BHK in Indiranagar"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Description
                  </label>
                  <textarea
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    rows={3}
                    placeholder="Describe your requirement, preferences, house rules, or expectations in detail…"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Space Specifications (Only when Have Room/Flat) */}
            {postType === "partner" && (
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
                      value={floor}
                      onChange={(e) => setFloor(e.target.value === "" ? "" : Number(e.target.value))}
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
                      value={totalFloors}
                      onChange={(e) => setTotalFloors(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="e.g. 5"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Facing
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={facing}
                      onChange={(e) => setFacing(e.target.value)}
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
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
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
                      value={area || ""}
                      onChange={(e) => setArea(Number(e.target.value))}
                      placeholder="e.g. 1200"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Furnishing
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

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="edit-parking-check"
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                      checked={parking}
                      onChange={(e) => setParking(e.target.checked)}
                    />
                    <label htmlFor="edit-parking-check" className="text-xs font-semibold text-slate-700 cursor-pointer">
                      Parking Facility Available
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Financial & Tenancy Details */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {postType === "partner" ? "4. Financial & Rental Terms" : "3. Financial & Rental Terms"}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Approx Monthly Rent (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={rent || ""}
                    onChange={(e) => setRent(Number(e.target.value))}
                    placeholder="e.g. 15000"
                    required
                  />
                </div>

                {postType === "partner" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Security Deposit (₹)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={securityDeposit || ""}
                      onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                      placeholder="e.g. 30000"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Available From Date <span className="text-rose-500">*</span>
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

              {postType === "partner" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Maintenance Amount (₹)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={maintenanceAmount || ""}
                      onChange={(e) => setMaintenanceAmount(Number(e.target.value))}
                      placeholder="e.g. 1500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Maintenance Frequency
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                      value={maintenanceFrequency}
                      onChange={(e) => setMaintenanceFrequency(e.target.value as any)}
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
                  id="edit-brokerage-check"
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                  checked={brokerage}
                  onChange={(e) => setBrokerage(e.target.checked)}
                />
                <label htmlFor="edit-brokerage-check" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Brokerage Applicable for this requirement
                </label>
              </div>
            </div>

            {/* Lifestyle & Match Preferences */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {postType === "partner" ? "5. Tenant & Lifestyle Preferences" : "4. Lifestyle Preferences"}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Gender Preference
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={genderPreference}
                    onChange={(e) => setGenderPreference(e.target.value as any)}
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
                    value={occupancyPreference}
                    onChange={(e) => setOccupancyPreference(e.target.value as any)}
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
                    value={occupationPreference}
                    onChange={(e) => setOccupationPreference(e.target.value as any)}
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

              {/* User Preferences Chips */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  User / Lifestyle Preferences (Select at least 3) <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
                  {preferenceOptions.map((pref) => {
                    const isSelected = userPreferences.includes(pref._id);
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
            {postType === "partner" && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  6. Property Amenities (Select at least 3) <span className="text-rose-500">*</span>
                </h4>
                <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
                  {amenityOptions.map((amenity) => {
                    const isSelected = amenities.includes(amenity._id);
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
            {postType === "partner" && (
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
                      <p className="text-xs text-slate-400">No photos present. Please upload at least one image.</p>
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
                      <p className="text-xs text-slate-400">Optional: Add walkthrough videos of the space.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Moderation Status */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                {postType === "partner" ? "8. Listing Moderation" : "5. Listing Moderation"}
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
                disabled={
                  submitting ||
                  (postType === "partner" &&
                    (imageItems.some((img) => img.uploading) || videoItems.some((vid) => vid.uploading)))
                }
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
