import { UserItem, UserProfileItem } from "@/lib/api";

export const getUserTypeTone = (type?: string) => {
  switch (type) {
    case "owner":
      return "iris";
    case "flatmate":
      return "mint";
    case "agent":
      return "amber";
    case "tenant":
    default:
      return "sand";
  }
};

export const formatUserType = (type?: string) => {
  if (!type) return "Flatmate";
  return type.charAt(0).toUpperCase() + type.slice(1);
};

export const getStatusTone = (status?: string) => {
  switch (status) {
    case "active":
      return "mint";
    case "inactive":
    case "deleted":
      return "rose";
    default:
      return "sand";
  }
};

export const getVerificationTone = (status?: string) => {
  switch (status) {
    case "pending":
      return "amber";
    case "approved":
      return "mint";
    case "rejected":
      return "rose";
    case "not_submitted":
    default:
      return "sand";
  }
};

export const resolveUserAvatarSrc = (
  user?: Partial<UserItem> | null,
  profile?: Partial<UserProfileItem> | null
): string | undefined => {
  const profileAvatarUrl =
    profile?.avatar && typeof profile.avatar === "object" && "image" in profile.avatar
      ? (profile.avatar as { image?: { url?: string } }).image?.url
      : undefined;

  const userAvatarUrl =
    user?.avatar && typeof user.avatar === "object" && "image" in user.avatar
      ? (user.avatar as { image?: { url?: string } }).image?.url
      : typeof user?.avatar === "string"
      ? user.avatar
      : undefined;

  const userImageUrl =
    typeof user?.image === "string" ? user.image : user?.image?.url;

  const userProfileAvatarUrl =
    user?.profile?.avatar && typeof user.profile.avatar === "object" && "image" in user.profile.avatar
      ? (user.profile.avatar as { image?: { url?: string } }).image?.url
      : undefined;

  return (
    profile?.image?.url ||
    profileAvatarUrl ||
    userImageUrl ||
    userAvatarUrl ||
    user?.photoUrl ||
    user?.profile?.image?.url ||
    userProfileAvatarUrl ||
    undefined
  );
};
