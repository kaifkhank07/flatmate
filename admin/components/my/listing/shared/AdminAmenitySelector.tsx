"use client";

import { PropertyAmenityItem } from "@/lib/api";
import AdminOptionCardSelector from "./AdminOptionCardSelector";

interface AdminAmenitySelectorProps {
  amenityOptions: PropertyAmenityItem[];
  selectedAmenities: string[];
  onToggleAmenity: (amenityId: string) => void;
  loading?: boolean;
}

/**
 * Displays property amenities as selectable icon/image cards matching the frontend UI.
 */
export default function AdminAmenitySelector({
  amenityOptions,
  selectedAmenities,
  onToggleAmenity,
  loading = false,
}: AdminAmenitySelectorProps) {
  return (
    <AdminOptionCardSelector
      options={amenityOptions}
      selectedIds={selectedAmenities}
      onToggle={onToggleAmenity}
      loading={loading}
      loadingLabel="Loading amenities…"
      emptyLabel="No property amenities available"
    />
  );
}
