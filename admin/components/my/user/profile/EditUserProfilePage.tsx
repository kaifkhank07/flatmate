"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  AvatarItem,
  fetchAvatars,
  fetchUserDetails,
  fetchUserPreferences,
  updateUserProfileByAdmin,
  UserItem,
  UserPreferenceItem,
  UserProfileImage,
  UserProfileItem,
} from "@/lib/api";
import { Avatar, Card } from "@/components/ui";
import PageHead from "../../ui/PageHead";
import ImageCropModal from "../../ui/ImageCropModal";
import AdminPreferenceSelector from "../../listing/shared/AdminPreferenceSelector";
import { formatUserType, resolveUserAvatarSrc } from "./userHelpers";
import { ArrowLeft, Camera, CheckCircle2, RotateCw, Save, Upload, User as UserIcon, X } from "lucide-react";

export default function EditUserProfilePage({
  userId,
  eyebrow,
}: {
  userId: string;
  eyebrow?: string;
}) {
  usePageMotion();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const basePath = pathname.startsWith("/super-admin")
    ? "/super-admin/users"
    : "/admin/users";

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [user, setUser] = useState<UserItem | null>(null);
  const [profile, setProfile] = useState<UserProfileItem | null>(null);

  const [masterPreferences, setMasterPreferences] = useState<UserPreferenceItem[]>([]);
  const [loadingMasterPrefs, setLoadingMasterPrefs] = useState(false);

  const [profileImage, setProfileImage] = useState<UserProfileImage | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedAvatarId, setSelectedAvatarId] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const blobUrlRef = useRef<string | null>(null);

  // Image Crop Modal State
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState<string>("profile-image.jpg");
  const [cropMimeType, setCropMimeType] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  // Avatar Replacement Modal State (triggered on Remove Image)
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [avatars, setAvatars] = useState<AvatarItem[]>([]);
  const [loadingAvatars, setLoadingAvatars] = useState(false);

  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "any",
    occupation: "other",
    languagesKnown: "",
    aboutMe: "",
    selectedPreferences: [] as string[],
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      if (cropSourceUrl && cropSourceUrl.startsWith("blob:")) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  useEffect(() => {
    if (showAvatarModal && avatars.length === 0) {
      setLoadingAvatars(true);
      fetchAvatars({ status: "active", limit: 100 })
        .then((res) => {
          if (res.success && res.data?.items) {
            setAvatars(res.data.items);
          } else {
            toast(res.message || "Failed to load avatars");
          }
        })
        .finally(() => setLoadingAvatars(false));
    }
  }, [showAvatarModal, avatars.length, toast]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadingMasterPrefs(true);
    setErrorMsg(null);

    const [detailsRes, prefsRes] = await Promise.all([
      fetchUserDetails(userId),
      fetchUserPreferences({ limit: 100 }),
    ]);

    if (prefsRes.success && prefsRes.data) {
      setMasterPreferences(prefsRes.data.items.filter((item) => item.isActive));
    } else {
      toast(prefsRes.message || "Failed to load master preferences");
    }
    setLoadingMasterPrefs(false);

    if (detailsRes.success && detailsRes.data) {
      const { user: fetchedUser, profile: fetchedProfile } = detailsRes.data;
      const initialAvatarId =
        fetchedProfile?.avatar &&
        typeof fetchedProfile.avatar === "object" &&
        "_id" in fetchedProfile.avatar
          ? fetchedProfile.avatar._id
          : typeof fetchedProfile?.avatar === "string"
          ? fetchedProfile.avatar
          : null;

      setUser(fetchedUser);
      setProfile(fetchedProfile);
      setProfileImage(fetchedProfile?.image || null);
      setSelectedAvatarId(fetchedProfile?.image?.url ? null : initialAvatarId);
      setImagePreview(resolveUserAvatarSrc(fetchedUser, fetchedProfile) || null);
      setSelectedFile(null);

      const initialPrefIds: string[] = (fetchedProfile?.preferences || []).map((p) =>
        typeof p === "object" && p !== null ? p._id : (p as string)
      );

      setProfileForm({
        firstName: fetchedProfile?.firstName || "",
        lastName: fetchedProfile?.lastName || "",
        dateOfBirth: fetchedProfile?.dateOfBirth
          ? new Date(fetchedProfile.dateOfBirth).toISOString().split("T")[0]
          : "",
        gender: fetchedProfile?.gender || "any",
        occupation: fetchedProfile?.occupation || "other",
        languagesKnown: fetchedProfile?.languagesKnown
          ? fetchedProfile.languagesKnown.join(", ")
          : "",
        aboutMe: fetchedProfile?.aboutMe || "",
        selectedPreferences: initialPrefIds,
      });
    } else {
      const msg = detailsRes.message || "User not found";
      setErrorMsg(msg);
      toast(msg);
    }

    setLoading(false);
  }, [userId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast("Please upload a valid image file (jpg, png, or webp).");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Image size must be less than 5MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (cropSourceUrl && cropSourceUrl.startsWith("blob:")) {
      URL.revokeObjectURL(cropSourceUrl);
    }

    const mimeType: "image/jpeg" | "image/png" | "image/webp" =
      file.type === "image/png"
        ? "image/png"
        : file.type === "image/webp"
        ? "image/webp"
        : "image/jpeg";

    setCropSourceUrl(URL.createObjectURL(file));
    setCropFileName(file.name || "profile-image.jpg");
    setCropMimeType(mimeType);
    setShowAvatarModal(false);
    setIsCropModalOpen(true);
  };

  const handleCropCancel = () => {
    setIsCropModalOpen(false);
    if (cropSourceUrl && cropSourceUrl.startsWith("blob:")) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropSourceUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCropConfirm = (croppedFile: File) => {
    setIsCropModalOpen(false);
    if (cropSourceUrl && cropSourceUrl.startsWith("blob:")) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropSourceUrl(null);

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(croppedFile);
    blobUrlRef.current = nextUrl;

    setSelectedFile(croppedFile);
    setSelectedAvatarId(null);
    setProfileImage(null);
    setImagePreview(nextUrl);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = () => {
    if (!selectedFile && !profileImage?.url) return;
    setShowAvatarModal(true);
  };

  const handleAvatarSelect = (avatarItem: AvatarItem) => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setSelectedFile(null);
    setProfileImage(null);
    setSelectedAvatarId(avatarItem._id);
    setImagePreview(avatarItem.image?.url || null);
    setShowAvatarModal(false);
    toast("Avatar selected. Click Save to apply.");
  };

  const handleTogglePref = (prefId: string) => {
    setProfileForm((prev) => {
      const exists = prev.selectedPreferences.includes(prefId);
      return {
        ...prev,
        selectedPreferences: exists
          ? prev.selectedPreferences.filter((id) => id !== prefId)
          : [...prev.selectedPreferences, prefId],
      };
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSubmitting(true);

    const languagesArray = profileForm.languagesKnown
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean);

    let payload: FormData | Record<string, unknown>;

    if (selectedFile) {
      const body = new FormData();
      body.append("firstName", profileForm.firstName.trim());
      body.append("lastName", profileForm.lastName.trim());
      if (profileForm.dateOfBirth) {
        body.append("dateOfBirth", new Date(profileForm.dateOfBirth).toISOString());
      }
      body.append("gender", profileForm.gender);
      body.append("occupation", profileForm.occupation);
      body.append("languagesKnown", JSON.stringify(languagesArray));
      body.append("aboutMe", profileForm.aboutMe.trim());
      body.append("preferences", JSON.stringify(profileForm.selectedPreferences));
      body.append("file", selectedFile);
      payload = body;
    } else {
      payload = {
        firstName: profileForm.firstName.trim() || undefined,
        lastName: profileForm.lastName.trim() || undefined,
        dateOfBirth: profileForm.dateOfBirth
          ? new Date(profileForm.dateOfBirth).toISOString()
          : null,
        gender: profileForm.gender,
        occupation: profileForm.occupation,
        languagesKnown: languagesArray,
        aboutMe: profileForm.aboutMe.trim() || undefined,
        preferences: profileForm.selectedPreferences,
        ...(selectedAvatarId
          ? { avatar: selectedAvatarId }
          : profileImage
          ? { image: profileImage }
          : {}),
      };
    }

    const res = await updateUserProfileByAdmin(user._id, payload);

    if (res.success) {
      toast("User profile and preferences updated successfully!");
      router.push(`${basePath}/${user._id}`);
    } else {
      toast(res.message || "Failed to update user profile");
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow || "User Management"}
          title="Edit User Profile"
          sub="Update user profile details, image, and lifestyle preferences."
        />
        <div className="stream mt-4" style={{ width: "100%" }}>
          <Card>
            <div className="flex flex-col items-center justify-center py-16 text-[var(--ink-3)] gap-3">
              <RotateCw className="animate-spin text-[var(--ember)]" size={24} />
              <p className="text-sm font-medium">Loading user profile…</p>
            </div>
          </Card>
        </div>
      </>
    );
  }

  if (errorMsg || !user) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow || "User Management"}
          title="Edit User Profile"
        />
        <div className="stream mt-4" style={{ width: "100%" }}>
          <Card>
            <div className="text-center py-12 space-y-4">
              <h3 className="text-base font-semibold text-rose-600">
                {errorMsg || "User not found"}
              </h3>
              <button
                type="button"
                className="btn btn-brand sm"
                onClick={() => router.push(basePath)}
              >
                <ArrowLeft size={13} /> Back to User List
              </button>
            </div>
          </Card>
        </div>
      </>
    );
  }

  const displayName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    user.email ||
    user.mobile ||
    "Marketplace User";

  return (
    <>
      <PageHead
        eyebrow={eyebrow || "User Management"}
        title="Edit User Profile & Preferences"
        sub={`${user.email || user.mobile || displayName} (ID: ${user._id.slice(-6)}) • Type: ${formatUserType(user.userType)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Link
              href={`${basePath}/${user._id}`}
              className="btn btn-ghost sm whitespace-nowrap justify-center w-full sm:w-auto sm:!flex-none"
            >
              <ArrowLeft size={13} className="shrink-0" /> Back to Details
            </Link>
          </div>
        }
      />

      <div className="stream mt-4" style={{ width: "100%" }}>
        <Card className="p-5 sm:p-6">
          <form onSubmit={handleSaveProfile} className="space-y-6">
            {/* Profile Image / Avatar */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-[var(--hair)]">
              <Avatar
                src={imagePreview || ""}
                name={displayName}
                size={68}
                ring
                className="shrink-0"
              />
              <div className="space-y-2 flex-1 min-w-0">
                <span className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider">
                  Profile Image / Avatar
                </span>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--hair-2)] bg-[var(--card-2)] text-[var(--ink)] hover:border-[var(--ember)] cursor-pointer transition-all">
                    <Upload size={13} />
                    <span>{selectedFile ? "Change Photo" : "Upload Photo"}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      className="hidden"
                      onChange={handleImageSelect}
                      disabled={submitting}
                    />
                  </label>
                  {(selectedFile || profileImage?.url) && (
                    <button
                      type="button"
                      className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all disabled:opacity-50"
                      onClick={handleRemoveImage}
                      disabled={submitting}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                  First Name
                </label>
                <input
                  className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none focus:border-[var(--ember)] transition-all"
                  type="text"
                  placeholder="First Name"
                  value={profileForm.firstName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, firstName: e.target.value })
                  }
                  disabled={submitting}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                  Last Name
                </label>
                <input
                  className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none focus:border-[var(--ember)] transition-all"
                  type="text"
                  placeholder="Last Name"
                  value={profileForm.lastName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, lastName: e.target.value })
                  }
                  disabled={submitting}
                />
              </div>
            </div>

            {/* DOB & Gender */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                  Date of Birth
                </label>
                <input
                  className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ember)] transition-all"
                  type="date"
                  value={profileForm.dateOfBirth}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, dateOfBirth: e.target.value })
                  }
                  disabled={submitting}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                  Gender
                </label>
                <select
                  className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ember)] transition-all"
                  value={profileForm.gender}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, gender: e.target.value })
                  }
                  disabled={submitting}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="any">Any</option>
                </select>
              </div>
            </div>

            {/* Occupation & Languages */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                  Occupation
                </label>
                <select
                  className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ember)] transition-all"
                  value={profileForm.occupation}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, occupation: e.target.value })
                  }
                  disabled={submitting}
                >
                  <option value="student">Student</option>
                  <option value="working_professional">Working Professional</option>
                  <option value="self_employed">Self Employed</option>
                  <option value="business_owner">Business Owner</option>
                  <option value="freelancer">Freelancer</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                  Languages Known (comma separated)
                </label>
                <input
                  className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none focus:border-[var(--ember)] transition-all"
                  type="text"
                  placeholder="e.g. English, Hindi, Marathi, Other"
                  value={profileForm.languagesKnown}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, languagesKnown: e.target.value })
                  }
                  disabled={submitting}
                />
              </div>
            </div>

            {/* About Me */}
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
                About Me
              </label>
              <textarea
                className="w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none focus:border-[var(--ember)] transition-all"
                rows={4}
                placeholder="Tell us about yourself…"
                value={profileForm.aboutMe}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, aboutMe: e.target.value })
                }
                disabled={submitting}
              />
            </div>

            {/* Select User Preferences */}
            <div className="pt-4 border-t border-[var(--hair)]">
              <label className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-3">
                Select User Preferences
              </label>

              <AdminPreferenceSelector
                preferenceOptions={masterPreferences}
                selectedPreferences={profileForm.selectedPreferences}
                onTogglePreference={handleTogglePref}
                loading={loadingMasterPrefs}
              />
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[var(--hair)]">
              <Link
                href={`${basePath}/${user._id}`}
                className="btn btn-ghost sm"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn-brand sm"
                disabled={submitting}
              >
                <Save size={13} />
                {submitting ? "Saving Profile…" : "Save Profile & Preferences"}
              </button>
            </div>
          </form>
        </Card>
      </div>

      {/* Replace Removed Photo Modal (Choose Avatar or Upload New Photo) */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col text-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Replace Profile Photo
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  To remove the custom photo, choose a preset avatar below or upload a new photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="py-5 overflow-y-auto flex-1">
              {loadingAvatars ? (
                <div className="flex flex-col items-center justify-center py-10 text-slate-500 gap-2">
                  <RotateCw className="animate-spin text-[var(--ember)]" size={20} />
                  <p className="text-xs">Loading active avatars…</p>
                </div>
              ) : avatars.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  No active avatars available right now. Please upload a new photo.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {avatars.map((avatarItem) => {
                    const isSelected = selectedAvatarId === avatarItem._id;
                    return (
                      <button
                        key={avatarItem._id}
                        type="button"
                        onClick={() => handleAvatarSelect(avatarItem)}
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer group ${
                          isSelected
                            ? "border-[#0066F9] bg-[#F0F7FF] ring-2 ring-[#0066F9]/20"
                            : "border-slate-200 bg-slate-50 hover:border-[#0066F9]/40 hover:bg-white"
                        }`}
                      >
                        <div className="relative w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                          {avatarItem.image?.url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={avatarItem.image.url}
                              alt={avatarItem.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UserIcon className="w-6 h-6 text-[#0066F9]/60" />
                          )}
                          {isSelected && (
                            <div className="absolute inset-0 bg-[#0066F9]/30 flex items-center justify-center">
                              <CheckCircle2 className="w-5 h-5 text-white drop-shadow" />
                            </div>
                          )}
                        </div>
                        <span className="text-xs font-medium text-slate-700 group-hover:text-[#0066F9] truncate w-full text-center">
                          {avatarItem.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-[#0066F9] hover:bg-[#0055D4] text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Camera size={13} />
                <span>Upload New Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <ImageCropModal
        open={isCropModalOpen}
        imageSrc={cropSourceUrl}
        fileName={cropFileName}
        mimeType={cropMimeType}
        cropShape="round"
        onCancel={handleCropCancel}
        onCropComplete={handleCropConfirm}
      />
    </>
  );
}
