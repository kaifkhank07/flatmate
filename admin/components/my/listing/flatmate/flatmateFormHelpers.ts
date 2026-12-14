import { uploadImageApi, PropertyMediaItem, ListingStatus, FlatmatePostedBy } from "@/lib/api";
import { getDescriptionPlainTextLength, validateDescriptionContact } from "@/lib/contactFilter";
import { isRichTextEmpty } from "../shared/ListingRichTextEditor";

export const SUPPORTED_FLATMATE_POSTED_BY: readonly FlatmatePostedBy[] = [
  "owner",
  "flatmate",
  "agent",
  "tenant",
] as const;

/**
 * Normalizes a userType / postedBy value into a supported FlatmatePostedBy enum value.
 */
export function normalizeFlatmatePostedBy(
  userType?: string,
  fallback: FlatmatePostedBy = "flatmate"
): FlatmatePostedBy {
  const normalized = userType?.trim().toLowerCase();
  if (
    normalized &&
    (SUPPORTED_FLATMATE_POSTED_BY as readonly string[]).includes(normalized)
  ) {
    return normalized as FlatmatePostedBy;
  }
  return fallback;
}

export interface FlatmateMediaItemState {
  id: string;
  isExisting?: boolean;
  file?: File;
  previewUrl: string;
  mediaObject?: PropertyMediaItem;
  uploading: boolean;
  error?: string;
}

const LEGACY_BEDROOM_MAP: Record<string, string> = {
  "1rk": "1_rk",
  "1bhk": "1_bhk",
  "2bhk": "2_bhk",
  "3bhk": "3_bhk",
  "4bhk": "4_bhk",
  "5bhk": "5_bhk",
  "4plus_bhk": "5_plus_bhk",
};

export const normalizeBedrooms = (val?: string): string => {
  if (!val) return "";
  return LEGACY_BEDROOM_MAP[val.toLowerCase()] || val;
};

export const normalizeFacing = (val?: string): string => {
  if (!val) return "";
  return val.toLowerCase().replace(/-/g, "_");
};

export const revokeBlobUrls = (items: FlatmateMediaItemState[]) => {
  items.forEach((item) => {
    if (item.previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(item.previewUrl);
    }
  });
};

export interface FlatmateValidationInput {
  userId: string;
  locationValid: boolean;
  locationErrorMessage: string;
  title: string;
  rent: number;
  availableFrom: string;
  description: string;
  preferenceOptionsCount: number;
  userPreferencesCount: number;
  postType: "property" | "partner";
  amenityOptionsCount: number;
  amenitiesCount: number;
  imageCount: number;
  floor?: number | "";
  totalFloors?: number | "";
  status: ListingStatus;
  rejectionReason?: string;
}

/**
 * Validates flatmate requirement form values and returns the first error message or null.
 */
export function validateFlatmateForm(input: FlatmateValidationInput): string | null {
  if (!input.userId) {
    return "Please select a valid user from the search results.";
  }

  if (!input.locationValid) {
    return input.locationErrorMessage;
  }

  if (!input.title.trim()) {
    return "Title is required.";
  }

  if (input.rent <= 0) {
    return "Approx rent amount must be greater than zero.";
  }

  if (!input.availableFrom) {
    return "Please select an available from date.";
  }

  if (isRichTextEmpty(input.description)) {
    return "Please enter a requirement description.";
  }

  if (getDescriptionPlainTextLength(input.description) > 300) {
    return "Description cannot exceed 300 characters.";
  }

  const contactCheck = validateDescriptionContact(input.description);
  if (contactCheck.hasContact) {
    return (
      contactCheck.message || "Contact details are not allowed in the listing description."
    );
  }

  if (input.postType === "partner") {
    if (input.imageCount === 0) {
      return "At least one requirement photo is required for partner requirements.";
    }

    if (
      input.floor !== "" &&
      input.floor !== undefined &&
      input.totalFloors !== "" &&
      input.totalFloors !== undefined &&
      Number(input.floor) > Number(input.totalFloors)
    ) {
      return "Floor cannot exceed total floors.";
    }
  }

  if (input.status === "rejected" && !input.rejectionReason?.trim()) {
    return "Rejection reason is required when status is set to rejected.";
  }

  return null;
}

/**
 * Resolves existing image IDs and concurrently uploads new image files, tracking newly created IDs.
 */
export async function resolveAndUploadFlatmateImages(
  imageItems: FlatmateMediaItemState[],
  newlyUploadedIds: string[]
): Promise<{ imageIds: string[]; error?: string }> {
  const results = await Promise.all(
    imageItems.map(async (item) => {
      if (item.isExisting && item.mediaObject?._id) {
        return { id: item.mediaObject._id };
      }
      if (item.file) {
        const res = await uploadImageApi(item.file, "flatmate", "image");
        if (!res.success || !res.data?._id) {
          return {
            error: `Failed to upload image "${item.file.name}": ${res.message || "Upload error"}`,
          };
        }
        newlyUploadedIds.push(res.data._id);
        return { id: res.data._id };
      }
      if (item.mediaObject?._id) {
        return { id: item.mediaObject._id };
      }
      return {};
    })
  );

  const firstFailure = results.find((r) => r.error);
  if (firstFailure?.error) {
    return { imageIds: [], error: firstFailure.error };
  }

  return {
    imageIds: results.map((r) => r.id).filter((id): id is string => Boolean(id)),
  };
}

export interface BuildFlatmatePayloadInput {
  userId: string;
  selectedUserType: string;
  postedBy?: FlatmatePostedBy;
  title: string;
  description: string;
  postType: "property" | "partner";
  propertyType: "room" | "flat" | "pg" | "shared_apartment";
  partnerType: "roommate" | "flatmate";
  locationId: string;
  rent: number;
  availableFrom: string;
  genderPreference: string;
  occupancyPreference: string;
  brokerage: boolean;
  occupationPreference: string;
  userPreferences: string[];
  status: ListingStatus;
  rejectionReason?: string;
  floor?: number | "";
  totalFloors?: number | "";
  facing?: string;
  bedrooms?: string;
  area: number;
  securityDeposit: number;
  maintenanceCharges: {
    amount: number;
    frequency: string;
  };
  furnishing: string;
  parking: boolean;
  amenities: string[];
  imageIds: string[];
  videoIds: string[];
}

/**
 * Constructs the create/update API payload for flatmate requirements.
 */
export function buildFlatmateRequirementPayload(input: BuildFlatmatePayloadInput): any {
  const isProperty = input.postType === "property";
  const resolvedBrokerage = input.selectedUserType === "owner" ? false : input.brokerage;

  const payload: any = {
    userId: input.userId,
    title: input.title.trim(),
    description: input.description.trim(),
    postType: input.postType,
    location: input.locationId,
    rent: Number(input.rent),
    availableFrom: input.availableFrom,
    genderPreference: input.genderPreference,
    occupancyPreference: input.occupancyPreference,
    brokerage: resolvedBrokerage,
    postedBy: input.postedBy || "flatmate",
    occupationPreference: input.occupationPreference,
    userPreferences: input.userPreferences,
    status: input.status,
    rejectionReason: input.status === "rejected" ? input.rejectionReason : undefined,
  };

  if (isProperty) {
    payload.propertyType = input.propertyType || "room";
    payload.area = 0;
    payload.securityDeposit = 0;
    payload.maintenanceCharges = { amount: 0, frequency: "yearly" };
    payload.furnishing = "semi_furnished";
    payload.parking = false;
    payload.amenities = [];
    payload.images = input.imageIds;
    payload.videos = input.videoIds;
  } else {
    payload.partnerType = input.partnerType || "flatmate";
    if (
      input.floor !== "" ||
      input.totalFloors !== "" ||
      input.facing ||
      input.bedrooms
    ) {
      payload.propertyDetails = {
        ...(input.floor !== "" && { floor: Number(input.floor) }),
        ...(input.totalFloors !== "" && {
          totalFloors: Number(input.totalFloors),
        }),
        ...(input.facing && { facing: input.facing }),
        ...(input.bedrooms && { bedrooms: input.bedrooms }),
      };
    }
    payload.area = Number(input.area) || 0;
    payload.securityDeposit = Number(input.securityDeposit) || 0;
    payload.maintenanceCharges =
      Number(input.maintenanceCharges.amount) > 0
        ? {
            amount: Number(input.maintenanceCharges.amount),
            frequency: input.maintenanceCharges.frequency || "yearly",
          }
        : { amount: 0, frequency: "yearly" };
    payload.furnishing = input.furnishing;
    payload.parking = input.parking;
    payload.amenities = input.amenities;
    payload.images = input.imageIds;
    payload.videos = input.videoIds;
  }

  return payload;
}
