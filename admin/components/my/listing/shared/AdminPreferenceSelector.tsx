"use client";

import { UserPreferenceItem } from "@/lib/api";
import AdminOptionCardSelector from "./AdminOptionCardSelector";

interface AdminPreferenceSelectorProps {
  preferenceOptions: UserPreferenceItem[];
  selectedPreferences: string[];
  onTogglePreference: (prefId: string) => void;
  loading?: boolean;
}

/**
 * Displays user/lifestyle preferences as selectable icon/image cards matching the frontend UI.
 */
export default function AdminPreferenceSelector({
  preferenceOptions,
  selectedPreferences,
  onTogglePreference,
  loading = false,
}: AdminPreferenceSelectorProps) {
  return (
    <AdminOptionCardSelector
      options={preferenceOptions}
      selectedIds={selectedPreferences}
      onToggle={onTogglePreference}
      loading={loading}
      loadingLabel="Loading preferences…"
      emptyLabel="No lifestyle preferences available"
    />
  );
}
