"use client";

import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchPropertyById,
  fetchUsers,
  fetchPropertyAmenities,
  savePlaceLocationApi,
  uploadImageApi,
  uploadVideoApi,
  deleteImageApi,
  deleteVideoApi,
  updatePropertyApi,
  PropertyItem,
  UserItem,
  LocationItem,
  PropertyAmenityItem,
  PropertyMediaItem,
  AutocompleteSuggestion,
  SavePlacePayload,
  ListingStatus,
} from "@/lib/api";
import { searchFrontendGooglePlaces, getFrontendPlaceDetails } from "@/lib/googlePlaces";
import Icon from "@/components/icons";
import { Card, PageHead } from "@/components/ui";
import { ArrowLeft, RotateCw, Save } from "lucide-react";

interface MediaItemState {
  id: string;
  isExisting: boolean;
  file?: File;
  previewUrl: string;
  mediaObject?: PropertyMediaItem;
  uploading: boolean;
  error?: string;
}

interface PropertyFormData {
  userId: string;
  title: string;
  description: string;
  propertyType:
    | "flat_apartment"
    | "house"
    | "villa";
  floor?: number | "";
  totalFloors?: number | "";
  facing?: string;
  bedrooms?: string;
  brokerage: boolean;
  postedBy: "owner" | "flatmate" | "agent" | "builder";
  location: string;
  rentAmount: number;
  securityDeposit: number;
  maintenanceAmount: number;
  maintenanceFrequency: "monthly" | "yearly" | "included" | "one_time";
  furnishing: "fully_furnished" | "semi_furnished" | "unfurnished";
  availableFrom: string;
  tenantPreference: "anyone" | "bachelors" | "family";
  parkingAvailable: boolean;
  areaValue: number;
  amenities: string[];
  status: ListingStatus;
  rejectionReason?: string;
}

export default function EditPropertyPage({
  propertyId,
  eyebrow = "Property Management",
}: {
  propertyId: string;
  eyebrow?: string;
}) {
  usePageMotion();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const basePath = pathname.startsWith("/super-admin")
    ? "/super-admin/properties"
    : "/admin/properties";

  const [loadingDetails, setLoadingDetails] = useState(true);
  const [formData, setFormData] = useState<PropertyFormData>({
    userId: "",
    title: "",
    description: "",
    propertyType: "flat_apartment",
    floor: "",
    totalFloors: "",
    facing: "",
    bedrooms: "",
    brokerage: false,
    postedBy: "owner",
    location: "",
    rentAmount: 0,
    securityDeposit: 0,
    maintenanceAmount: 0,
    maintenanceFrequency: "yearly",
    furnishing: "semi_furnished",
    availableFrom: "",
    tenantPreference: "anyone",
    parkingAvailable: false,
    areaValue: 0,
    amenities: [],
    status: "pending",
    rejectionReason: "",
  });

  // Searchable Owner State
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [userOptions, setUserOptions] = useState<UserItem[]>([]);
  const [, setLoadingUsers] = useState(false);
  const [isOwnerDropdownOpen, setIsOwnerDropdownOpen] = useState(false);
  const ownerDropdownRef = useRef<HTMLDivElement>(null);

  // Frontend Google Location State
  const [existingLocation, setExistingLocation] = useState<LocationItem | null>(null);
  const [newSelectedGooglePlace, setNewSelectedGooglePlace] = useState<SavePlacePayload | null>(null);
  const [isChangingLocation, setIsChangingLocation] = useState(false);
  const [locationSearchTerm, setLocationSearchTerm] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [loadingLocationSuggestions, setLoadingLocationSuggestions] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState<string | null>(null);
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const locationDropdownRef = useRef<HTMLDivElement>(null);

  // Amenities Master Data
  const [amenityOptions, setAmenityOptions] = useState<PropertyAmenityItem[]>([]);

  // Media State
  const [imageItems, setImageItems] = useState<MediaItemState[]>([]);
  const [videoItems, setVideoItems] = useState<MediaItemState[]>([]);

  // Explicit Deletion Trackers for existing media
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [removedVideoIds, setRemovedVideoIds] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);

  // Search Users
  const searchUsers = useCallback(async (query: string) => {
    setLoadingUsers(true);
    const res = await fetchUsers({ limit: 50, search: query });
    if (res.success && res.data) {
      setUserOptions(res.data.users || []);
    }
    setLoadingUsers(false);
  }, []);

  // Populate Property Data
  const loadPropertyDetails = useCallback(async (id: string) => {
    setLoadingDetails(true);
    const [propRes, amensRes] = await Promise.all([
      fetchPropertyById(id),
      fetchPropertyAmenities({ limit: 100 }),
    ]);

    if (amensRes.success && amensRes.data) {
      setAmenityOptions(amensRes.data.items || []);
    }

    if (propRes.success && propRes.data) {
      const item: PropertyItem = propRes.data;

      const userObj = typeof item.userId === "object" ? item.userId : (typeof item.ownerId === "object" ? item.ownerId : null);
      const userIdStr = userObj?._id || (typeof item.userId === "string" ? item.userId : (typeof item.ownerId === "string" ? item.ownerId : ""));
      const userLabel = userObj?.email || userObj?.mobile || userIdStr || "";

      const locObj = typeof item.location === "object" ? item.location : null;
      const locIdStr = locObj?._id || (typeof item.location === "string" ? item.location : "");

      setUserSearchTerm(userLabel);
      setExistingLocation(
        locObj && locObj._id
          ? ({
            _id: locObj._id,
            name: locObj.name || "Location",
            formattedAddress: locObj.formattedAddress || "",
            city: locObj.city,
            state: locObj.state,
            country: locObj.country,
          } as LocationItem)
          : null
      );
      setNewSelectedGooglePlace(null);
      setIsChangingLocation(false);
      setLocationSearchTerm("");

      let pType: any = "flat_apartment";
      if (typeof item.propertyType === "object" && item.propertyType !== null) {
        pType = (item.propertyType as any).category || "flat_apartment";
      } else if (typeof item.propertyType === "string") {
        pType = item.propertyType === "flats_apartments" ? "flat_apartment" : item.propertyType;
      }

      setFormData({
        userId: userIdStr,
        title: item.title || "",
        description: item.description || "",
        propertyType: pType,
        floor: item.propertyDetails?.floor !== undefined ? item.propertyDetails.floor : "",
        totalFloors: item.propertyDetails?.totalFloors !== undefined ? item.propertyDetails.totalFloors : "",
        facing: item.propertyDetails?.facing || "",
        bedrooms: item.propertyDetails?.bedrooms || "",
        brokerage: typeof item.brokerage === "boolean" ? item.brokerage : Boolean(item.brokerageDetails?.applicable),
        postedBy: (item.postedBy as any) || "owner",
        location: locIdStr,
        rentAmount: typeof item.rent === "number" ? item.rent : 0,
        securityDeposit: typeof item.securityDeposit === "number" ? item.securityDeposit : 0,
        maintenanceAmount: item.maintenanceCharges?.amount || 0,
        maintenanceFrequency: (item.maintenanceCharges?.frequency as any) || "yearly",
        furnishing: (item.furnishing as any) || "semi_furnished",
        availableFrom: item.availableFrom ? item.availableFrom.split("T")[0] : "",
        tenantPreference: (item.tenantPreference as any) || "anyone",
        parkingAvailable: Boolean(item.parking),
        areaValue: typeof item.area === "number" ? item.area : 0,
        amenities: Array.isArray(item.amenities)
          ? item.amenities.map((am: any) => (typeof am === "object" && am ? am._id : am))
          : [],
        status: item.status || "pending",
        rejectionReason: item.rejectionReason || "",
      });

      if (Array.isArray(item.images)) {
        setImageItems(
          item.images.map((img: any) => ({
            id: img._id || `ex-img-${Math.random()}`,
            isExisting: true,
            previewUrl: img.url,
            mediaObject: img,
            uploading: false,
          }))
        );
      } else {
        setImageItems([]);
      }

      if (Array.isArray(item.videos)) {
        setVideoItems(
          item.videos.map((vid: any) => ({
            id: vid._id || `ex-vid-${Math.random()}`,
            isExisting: true,
            previewUrl: vid.url,
            mediaObject: vid,
            uploading: false,
          }))
        );
      } else {
        setVideoItems([]);
      }
    } else {
      toast(propRes.message || "Failed to load property details");
    }
    setLoadingDetails(false);
  }, [toast]);

  useEffect(() => {
    if (propertyId) {
      loadPropertyDetails(propertyId);
      searchUsers("");
    }
  }, [propertyId, loadPropertyDetails, searchUsers]);

  // Debounced User Search
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(userSearchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchTerm, searchUsers]);

  // Google Places Autocomplete
  useEffect(() => {
    if (!isChangingLocation || !locationSearchTerm || !locationSearchTerm.trim()) {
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

  // Click Outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ownerDropdownRef.current && !ownerDropdownRef.current.contains(event.target as Node)) {
        setIsOwnerDropdownOpen(false);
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
      setNewSelectedGooglePlace(placeDetails);
      setLocationSearchTerm("");
      setLocationSuggestions([]);
    } catch (err: any) {
      toast(err.message || "Failed to fetch details for selected Google Place");
    } finally {
      setLoadingLocationSuggestions(false);
    }
  };

  const handleAddImageFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newMediaItems: MediaItemState[] = Array.from(files).map((file) => ({
      id: `img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      isExisting: false,
      file,
      previewUrl: URL.createObjectURL(file),
      uploading: false,
    }));

    setImageItems((prev) => [...prev, ...newMediaItems]);
    e.target.value = "";
  };

  const handleRemoveImageItem = (itemToRemove: MediaItemState) => {
    if (itemToRemove.isExisting && itemToRemove.mediaObject?._id) {
      setRemovedImageIds((prev) => [...prev, itemToRemove.mediaObject!._id]);
    }
    if (itemToRemove.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(itemToRemove.previewUrl);
    }
    setImageItems((prev) => prev.filter((item) => item.id !== itemToRemove.id));
  };

  const handleAddVideoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newMediaItems: MediaItemState[] = Array.from(files).map((file) => ({
      id: `vid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      isExisting: false,
      file,
      previewUrl: URL.createObjectURL(file),
      uploading: false,
    }));

    setVideoItems((prev) => [...prev, ...newMediaItems]);
    e.target.value = "";
  };

  const handleRemoveVideoItem = (itemToRemove: MediaItemState) => {
    if (itemToRemove.isExisting && itemToRemove.mediaObject?._id) {
      setRemovedVideoIds((prev) => [...prev, itemToRemove.mediaObject!._id]);
    }
    if (itemToRemove.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(itemToRemove.previewUrl);
    }
    setVideoItems((prev) => prev.filter((item) => item.id !== itemToRemove.id));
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

    let resolvedOwnerId = formData.userId;
    if (!resolvedOwnerId && userSearchTerm.trim() && userOptions.length > 0) {
      const match =
        userOptions.find(
          (u) =>
            u.email?.toLowerCase() === userSearchTerm.trim().toLowerCase() ||
            u.mobile === userSearchTerm.trim() ||
            u._id === userSearchTerm.trim()
        ) || userOptions[0];
      if (match) {
        resolvedOwnerId = match._id;
        setFormData((prev) => ({ ...prev, userId: match._id }));
        setUserSearchTerm(match.email || match.mobile || match._id);
      }
    }

    if (!resolvedOwnerId) {
      toast("Please select a valid property owner user.");
      return;
    }

    if (!formData.title.trim()) {
      toast("Please enter a property title.");
      return;
    }

    if (!formData.description.trim()) {
      toast("Please enter a property description.");
      return;
    }

    if (!existingLocation && !newSelectedGooglePlace) {
      toast("Please provide a valid property location.");
      return;
    }

    if (formData.rentAmount <= 0) {
      toast("Rent amount must be greater than 0.");
      return;
    }

    if (formData.status === "rejected" && !formData.rejectionReason?.trim()) {
      toast("Rejection reason is required when status is set to rejected.");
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

    setSubmitting(true);
    const uploadedNewImageIds: string[] = [];
    const uploadedNewVideoIds: string[] = [];

    const cleanupNewlyUploadedMedia = async () => {
      if (uploadedNewImageIds.length > 0) {
        await Promise.all(uploadedNewImageIds.map((id) => deleteImageApi(id))).catch(() => { });
      }
      if (uploadedNewVideoIds.length > 0) {
        await Promise.all(uploadedNewVideoIds.map((id) => deleteVideoApi(id))).catch(() => { });
      }
    };

    try {
      // 1. Upload new Images
      const finalImageIds: string[] = [];
      for (const item of imageItems) {
        if (item.isExisting && item.mediaObject?._id) {
          finalImageIds.push(item.mediaObject._id);
        } else if (item.file) {
          toast(`Uploading image ${item.file.name}…`);
          const res = await uploadImageApi(item.file, "property", "image");
          if (!res.success || !res.data?._id) {
            await cleanupNewlyUploadedMedia();
            setSubmitting(false);
            toast(`Failed to upload image "${item.file.name}": ${res.message || "Upload error"}`);
            return;
          }
          uploadedNewImageIds.push(res.data._id);
          finalImageIds.push(res.data._id);
        }
      }

      // 2. Upload new Videos
      const finalVideoIds: string[] = [];
      for (const item of videoItems) {
        if (item.isExisting && item.mediaObject?._id) {
          finalVideoIds.push(item.mediaObject._id);
        } else if (item.file) {
          toast(`Uploading video ${item.file.name}…`);
          const res = await uploadVideoApi(item.file, "property", "video");
          if (!res.success || !res.data?._id) {
            await cleanupNewlyUploadedMedia();
            setSubmitting(false);
            toast(`Failed to upload video "${item.file.name}": ${res.message || "Upload error"}`);
            return;
          }
          uploadedNewVideoIds.push(res.data._id);
          finalVideoIds.push(res.data._id);
        }
      }

      // 3. Resolve Location
      let finalLocationId = existingLocation?._id || formData.location;
      if (isChangingLocation && newSelectedGooglePlace) {
        toast("Saving updated location…");
        const locRes = await savePlaceLocationApi(newSelectedGooglePlace);
        if (!locRes.success || !locRes.data?._id) {
          await cleanupNewlyUploadedMedia();
          setSubmitting(false);
          toast(locRes.message || "Failed to save selected Google location");
          return;
        }
        finalLocationId = locRes.data._id;
      }

      // 4. Update Property
      toast("Updating property listing…");
      const payload: any = {
        userId: resolvedOwnerId,
        title: formData.title.trim(),
        description: formData.description.trim(),
        propertyType: formData.propertyType,
        propertyDetails: {
          floor: formData.floor !== "" ? Number(formData.floor) : undefined,
          totalFloors: formData.totalFloors !== "" ? Number(formData.totalFloors) : undefined,
          facing: formData.facing || undefined,
          bedrooms: formData.bedrooms || undefined,
        },
        brokerage: formData.brokerage,
        postedBy: formData.postedBy,
        location: finalLocationId,
        rent: Number(formData.rentAmount),
        securityDeposit: Number(formData.securityDeposit),
        maintenanceCharges: {
          amount: Number(formData.maintenanceAmount),
          frequency: formData.maintenanceFrequency,
        },
        furnishing: formData.furnishing,
        availableFrom: formData.availableFrom || new Date().toISOString(),
        tenantPreference: formData.tenantPreference,
        parking: formData.parkingAvailable,
        area: Number(formData.areaValue),
        amenities: formData.amenities,
        images: finalImageIds,
        videos: finalVideoIds,
        status: formData.status,
        ...(formData.status === "rejected" && formData.rejectionReason
          ? { rejectionReason: formData.rejectionReason.trim() }
          : {}),
      };

      const updateRes = await updatePropertyApi(propertyId, payload);
      if (!updateRes.success) {
        await cleanupNewlyUploadedMedia();
        setSubmitting(false);
        toast(updateRes.message || "Failed to update property listing");
        return;
      }

      // 5. Delete removed media items asynchronously
      if (removedImageIds.length > 0) {
        Promise.all(removedImageIds.map((id) => deleteImageApi(id))).catch(() => { });
      }
      if (removedVideoIds.length > 0) {
        Promise.all(removedVideoIds.map((id) => deleteVideoApi(id))).catch(() => { });
      }

      toast("Property listing updated successfully!");
      router.push(`${basePath}/${propertyId}`);
    } catch (err: any) {
      await cleanupNewlyUploadedMedia();
      setSubmitting(false);
      toast(err.message || "Error updating property listing");
    }
  };

  if (loadingDetails) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow}
          title="Edit Property"
          sub="Loading property listing details..."
        />
        <div className="stream" style={{ width: "100%" }}>
          <Card className="p-16 text-center">
            <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
              <RotateCw className="animate-spin text-amber-500" size={24} />
              <p className="text-sm">Retrieving property details…</p>
            </div>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={`Edit Property: ${formData.title || "Untitled"}`}
        sub="Update listing specifications, pricing, amenities, and moderation status."
        actions={
          <div style={{ display: "flex", gap: 10 }}>
            <Link href={`${basePath}/${propertyId}`} className="btn btn-ghost sm">
              <ArrowLeft size={13} /> Back to Details
            </Link>
            <button
              type="submit"
              form="edit-property-form"
              className="btn btn-brand sm"
              disabled={submitting || imageItems.some((img) => img.uploading) || videoItems.some((vid) => vid.uploading)}
            >
              <Save size={13} />
              {submitting ? "Saving Changes…" : "Save Changes"}
            </button>
          </div>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <Card className="p-6 sm:p-8">
          <form id="edit-property-form" onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Owner Selection */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                1. Owner Identification & Administrative Linking
              </h4>

              <div className="relative" ref={ownerDropdownRef}>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Property Owner User <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                  placeholder="Search owner by email, phone, or User ID…"
                  value={userSearchTerm}
                  onChange={(e) => {
                    setUserSearchTerm(e.target.value);
                    setIsOwnerDropdownOpen(true);
                  }}
                  onFocus={() => setIsOwnerDropdownOpen(true)}
                  required
                />

                {isOwnerDropdownOpen && userOptions.length > 0 && (
                  <div className="absolute z-20 w-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {userOptions.map((user) => (
                      <div
                        key={user._id}
                        className="px-3.5 py-2.5 hover:bg-amber-50 cursor-pointer flex items-center justify-between transition-colors"
                        onClick={() => {
                          setFormData({ ...formData, userId: user._id });
                          setUserSearchTerm(user.email || user.mobile || user._id);
                          setIsOwnerDropdownOpen(false);
                        }}
                      >
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900 truncate">
                            {[user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || user.mobile || user._id}
                          </span>
                          <span className="block text-xs text-slate-500 font-mono">
                            {user.email ? `${user.email} • ` : ""}
                            {user.mobile ? `${user.mobile} • ` : ""}
                            ID: {user._id.slice(-6)}
                          </span>
                        </div>
                        {formData.userId === user._id && (
                          <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Selected</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 2. Location */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                2. Location Information (Google Places Integration)
              </h4>

              {!isChangingLocation && existingLocation ? (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-amber-900 uppercase tracking-wider block">
                      Current Saved Location:
                    </span>
                    <strong className="text-sm text-slate-900 block truncate">
                      {existingLocation.name}
                    </strong>
                    <span className="text-xs text-slate-600 block truncate">
                      {existingLocation.formattedAddress || `${existingLocation.city || ""}, ${existingLocation.state || ""}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ml-3 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 rounded-lg transition-colors border border-amber-300 shrink-0"
                    onClick={() => {
                      setIsChangingLocation(true);
                      setLocationSearchTerm("");
                    }}
                  >
                    Change Location
                  </button>
                </div>
              ) : isChangingLocation && newSelectedGooglePlace ? (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-amber-900 uppercase tracking-wider block">
                      New Selected Location:
                    </span>
                    <strong className="text-sm text-slate-900 block truncate">
                      {newSelectedGooglePlace.name}
                    </strong>
                    <span className="text-xs text-slate-600 block truncate">
                      {newSelectedGooglePlace.formattedAddress}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ml-3 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 rounded-lg transition-colors border border-rose-200 shrink-0"
                    onClick={() => {
                      setNewSelectedGooglePlace(null);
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
                          setNewSelectedGooglePlace(null);
                        }}
                      >
                        Keep Existing Location
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    placeholder="Search city, neighborhood, or landmark…"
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
                            {item.mainText}
                          </strong>
                          <span className="block text-[11px] text-slate-500 truncate">
                            {item.secondaryText}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Basic Listing Overview */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                3. Listing Details & Classification
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Property Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                  placeholder="e.g. Spacious 2BHK Apartment with Balcony"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Property Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.propertyType}
                    onChange={(e) => setFormData({ ...formData, propertyType: e.target.value as any })}
                  >
                    <option value="flat_apartment">Flat / Apartment</option>
                    <option value="house">House</option>
                    <option value="villa">Villa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Posted By
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.postedBy}
                    onChange={(e) => setFormData({ ...formData, postedBy: e.target.value as any })}
                  >
                    <option value="owner">Owner</option>
                    <option value="flatmate">Flatmate</option>
                    <option value="agent">Agent</option>
                    <option value="builder">Builder</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Brokerage Applicable
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.brokerage ? "yes" : "no"}
                    onChange={(e) => setFormData({ ...formData, brokerage: e.target.value === "yes" })}
                  >
                    <option value="no">No (Zero Brokerage)</option>
                    <option value="yes">Yes (Brokerage Applicable)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Area (sq. ft)
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.areaValue || ""}
                    onChange={(e) => setFormData({ ...formData, areaValue: Number(e.target.value) || 0 })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Furnishing <span className="text-rose-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.furnishing}
                    onChange={(e) => setFormData({ ...formData, furnishing: e.target.value as any })}
                  >
                    <option value="fully_furnished">Fully Furnished</option>
                    <option value="semi_furnished">Semi Furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Parking Facility
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.parkingAvailable ? "yes" : "no"}
                    onChange={(e) => setFormData({ ...formData, parkingAvailable: e.target.value === "yes" })}
                  >
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>

              {/* Property Structural Configuration */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Configuration Details (Optional)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Bedrooms / BHK
                    </label>
                    <select
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-medium"
                      value={formData.bedrooms || ""}
                      onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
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
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Facing
                    </label>
                    <select
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-medium"
                      value={formData.facing || ""}
                      onChange={(e) => setFormData({ ...formData, facing: e.target.value })}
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
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Floor (0=Ground)
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-medium"
                      placeholder="e.g. 0, 1, 2"
                      value={formData.floor !== undefined ? formData.floor : ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          floor: e.target.value === "" ? "" : Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Total Floors
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-medium"
                      placeholder="e.g. 10"
                      value={formData.totalFloors !== undefined ? formData.totalFloors : ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          totalFloors: e.target.value === "" ? "" : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Rental Specifications */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                4. Rental Specifications & Dates
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Monthly Rent (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.rentAmount || ""}
                    onChange={(e) => setFormData({ ...formData, rentAmount: Number(e.target.value) || 0 })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Security Deposit (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.securityDeposit || ""}
                    onChange={(e) => setFormData({ ...formData, securityDeposit: Number(e.target.value) || 0 })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Available From
                  </label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.availableFrom ? formData.availableFrom.split("T")[0] : ""}
                    onChange={(e) => setFormData({ ...formData, availableFrom: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Maintenance Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.maintenanceAmount || ""}
                    onChange={(e) => setFormData({ ...formData, maintenanceAmount: Number(e.target.value) || 0 })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Maintenance Frequency
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.maintenanceFrequency}
                    onChange={(e) => setFormData({ ...formData, maintenanceFrequency: e.target.value as any })}
                  >
                    <option value="included">Included in Rent</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="one_time">One Time</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Tenant Preference
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.tenantPreference}
                    onChange={(e) => setFormData({ ...formData, tenantPreference: e.target.value as any })}
                  >
                    <option value="anyone">Anyone</option>
                    <option value="bachelors">Bachelors Only</option>
                    <option value="family">Family Only</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 5. Amenities */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  5. Amenities & Features Selection
                </h4>
                <span className="text-xs font-semibold text-slate-500">
                  {formData.amenities.length} selected
                </span>
              </div>

              {amenityOptions.length === 0 ? (
                <p className="text-xs text-slate-400">Loading amenities…</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {amenityOptions.map((amenity) => {
                    const isSelected = formData.amenities.includes(amenity._id);
                    return (
                      <div
                        key={amenity._id}
                        onClick={() => toggleAmenity(amenity._id)}
                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer border text-xs font-semibold transition-all select-none ${
                          isSelected
                            ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => { }}
                          className="rounded accent-amber-600 pointer-events-none"
                        />
                        <span className="truncate">{amenity.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 6. Media Assets */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                6. Media Assets (Photos & Videos)
              </h4>

              {/* Photo Uploads */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Property Photos ({imageItems.length})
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
                        <img
                          src={img.previewUrl}
                          alt="preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow transition-opacity"
                          onClick={() => handleRemoveImageItem(img)}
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
                      No photos attached. Click &quot;Add Images&quot; above to upload photos.
                    </p>
                  </div>
                )}
              </div>

              {/* Video Uploads */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Property Videos ({videoItems.length})
                  </label>
                  <label className="cursor-pointer text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1">
                    <Icon name="upload" size={13} />
                    <span>Add Videos</span>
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
                          onClick={() => handleRemoveVideoItem(vid)}
                        >
                          <Icon name="x" size={11} />
                        </button>
                        {vid.isExisting && (
                          <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded font-mono">
                            Existing
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 border-2 border-dashed border-slate-200 rounded-xl text-center bg-slate-50/50">
                    <p className="text-xs text-slate-400">
                      Optional: Add walkthrough videos of the property.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 7. Moderation Status */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                7. Listing Management & Moderation
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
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
                    className="w-full px-3.5 py-2 bg-rose-50 border border-rose-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-rose-500 transition-all"
                    rows={2}
                    placeholder="Provide explicit reasons for rejecting this listing…"
                    value={formData.rejectionReason}
                    onChange={(e) => setFormData({ ...formData, rejectionReason: e.target.value })}
                    required
                  />
                </div>
              )}
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
              <Link href={`${basePath}/${propertyId}`} className="btn btn-ghost sm">
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn-brand sm"
                disabled={submitting || imageItems.some((img) => img.uploading) || videoItems.some((vid) => vid.uploading)}
              >
                {submitting ? "Saving Changes…" : "Save Changes"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
