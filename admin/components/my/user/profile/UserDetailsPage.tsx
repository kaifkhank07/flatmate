"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchUserDetails,
  UserItem,
  UserProfileItem,
} from "@/lib/api";
import { Avatar, Card, Chip } from "@/components/ui";
import PageHead from "../../ui/PageHead";
import EditUserDialog from "./EditUserDialog";
import { OptionIcon } from "../../listing/shared/AdminOptionCardSelector";
import {
  formatUserType,
  getStatusTone,
  getUserTypeTone,
  getVerificationTone,
  resolveUserAvatarSrc,
} from "./userHelpers";
import {
  ArrowLeft,
  Pencil,
  RotateCw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserCog,
} from "lucide-react";

function DetailField({
  label,
  children,
  className = "",
  multiline = false,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  multiline?: boolean;
}) {
  return (
    <div className={className}>
      <div className="block text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wider mb-1.5">
        {label}
      </div>
      <div
        className={`w-full px-3.5 py-2.5 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-xl text-sm text-[var(--ink)] ${multiline
          ? "min-h-[84px] whitespace-pre-wrap break-words leading-relaxed"
          : "min-h-[42px] flex items-center break-all"
          }`}
      >
        {children}
      </div>
    </div>
  );
}

export default function UserDetailsPage({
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
  const [data, setData] = useState<{
    user: UserItem;
    profile: UserProfileItem | null;
    sessionsSummary: { activeSessionsCount: number };
  } | null>(null);
  const [editAccountOpen, setEditAccountOpen] = useState(false);

  const loadUserDetails = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await fetchUserDetails(userId);
    if (res.success && res.data) {
      setData(res.data);
    } else {
      const msg = res.message || "Failed to fetch user details";
      setErrorMsg(msg);
      toast(msg);
    }
    setLoading(false);
  }, [userId, toast]);

  useEffect(() => {
    loadUserDetails();
  }, [loadUserDetails]);

  if (loading) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow || "User Management"}
          title="User Details"
          sub="View account credentials, verification status, profile information, and preferences."
        />
        <div className="stream mt-4" style={{ width: "100%" }}>
          <Card>
            <div className="flex flex-col items-center justify-center py-16 text-[var(--ink-3)] gap-3">
              <RotateCw className="animate-spin text-[var(--ember)]" size={24} />
              <p className="text-sm font-medium">Loading user details…</p>
            </div>
          </Card>
        </div>
      </>
    );
  }

  if (errorMsg || !data) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow || "User Management"}
          title="User Details"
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

  const { user, profile, sessionsSummary } = data;
  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email ||
    user.mobile ||
    "Marketplace User";
  const avatarSrc = resolveUserAvatarSrc(user, profile);

  return (
    <>
      <PageHead
        eyebrow={eyebrow || "User Management"}
        title={fullName}
        sub={`ID: ${user._id.slice(-6)} • Joined ${new Date(user.createdAt).toLocaleDateString()}`}
        actions={
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            <Link
              href={basePath}
              className="btn btn-ghost sm whitespace-nowrap justify-center w-full sm:w-auto sm:!flex-none"
            >
              <ArrowLeft size={13} className="shrink-0" /> Back
            </Link>
            <button
              type="button"
              onClick={loadUserDetails}
              className="btn btn-ghost sm whitespace-nowrap justify-center w-full sm:w-auto sm:!flex-none"
            >
              <RotateCw size={13} className="shrink-0" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setEditAccountOpen(true)}
              className="btn btn-ghost sm whitespace-nowrap justify-center w-full sm:w-auto sm:!flex-none"
            >
              <UserCog size={13} className="shrink-0" /> Edit Account
            </button>
            <Link
              href={`${basePath}/${user._id}/edit`}
              className="btn btn-brand sm whitespace-nowrap justify-center w-full sm:w-auto sm:!flex-none"
            >
              <Pencil size={13} className="shrink-0" /> Edit Profile
            </Link>
          </div>
        }
      />

      <div className="stream mt-4" style={{ width: "100%" }}>
        <Card className="p-5 sm:p-6 divide-y divide-[var(--hair)]">
          {/* Summary Hero Section */}
          <div className="pb-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              <Avatar
                src={avatarSrc}
                name={fullName}
                size={76}
                ring
                className="shrink-0"
              />
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-lg font-bold text-[var(--ink)] break-words">
                    {fullName}
                  </h2>
                  <Chip tone={getUserTypeTone(user.userType)} dot>
                    {formatUserType(user.userType)}
                  </Chip>
                  {user.isDeleted ? (
                    <Chip tone="rose" dot>
                      Deleted
                    </Chip>
                  ) : (
                    <Chip tone={getStatusTone(user.accountStatus)} dot>
                      {user.accountStatus === "active" ? "Active" : "Inactive"}
                    </Chip>
                  )}
                </div>
                <p className="text-xs text-[var(--ink-3)] font-mono break-all">
                  {user.email || "No email"} {user.mobile ? `• ${user.mobile}` : ""}
                </p>
                <p className="text-xs text-[var(--ink-4)]">
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-1 gap-3 w-full md:w-auto">
              <div className="p-3 rounded-xl bg-[var(--canvas-2)] border border-[var(--hair)] text-center">
                <div className="text-[10px] font-bold text-[var(--ink-3)] uppercase tracking-wider">
                  Completion
                </div>
                <div className="text-base font-extrabold text-[var(--ink)] mt-0.5">
                  {profile?.profileCompletion ?? user.profileCompletion ?? 0}%
                </div>
              </div>
              {/* <div className="p-3 rounded-xl bg-[var(--canvas-2)] border border-[var(--hair)] text-center">
                <div className="text-[10px] font-bold text-[var(--ink-3)] uppercase tracking-wider">
                  Verification
                </div>
                <div className="mt-1 flex justify-center">
                  <Chip tone={getVerificationTone(user.verificationStatus)}>
                    {(user.verificationStatus || "not_submitted").replace(/_/g, " ")}
                  </Chip>
                </div>
              </div> */}
              {/* <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-[var(--canvas-2)] border border-[var(--hair)] text-center">
                <div className="text-[10px] font-bold text-[var(--ink-3)] uppercase tracking-wider">
                  Active Sessions
                </div>
                <div className="text-base font-extrabold text-[var(--ink)] mt-0.5">
                  {sessionsSummary?.activeSessionsCount ?? 0}
                </div>
              </div> */}
            </div>
          </div>

          {/* Account Credentials & Verification Section */}
          <div className="py-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[var(--ember)]" />
              <h3 className="text-sm font-bold text-[var(--ink)] uppercase tracking-wider">
                Account Information
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* <DetailField label="User ID">
                <span className="font-mono">{user._id}</span>
              </DetailField>
              <DetailField label="User Type">
                <Chip tone={getUserTypeTone(user.userType)} dot>
                  {formatUserType(user.userType)}
                </Chip>
              </DetailField> */}
              <DetailField label="Email">{user.email || "N/A"}</DetailField>
              <DetailField label="Mobile">{user.mobile || "N/A"}</DetailField>
              {/* <DetailField label="Email Verified">
                <Chip tone={user.emailVerified ? "mint" : "sand"}>
                  {user.emailVerified ? "Yes" : "No"}
                </Chip>
              </DetailField> */}
              <DetailField label="Mobile Verified">
                {user.mobileVerified ? "Yes" : "No"}
              </DetailField>
              {/* <DetailField label="Profile Verified">
                <Chip tone={user.profileVerified ? "mint" : "sand"}>
                  {user.profileVerified ? "Yes" : "No"}
                </Chip>
              </DetailField> */}
              <DetailField label="Last Login">
                {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "N/A"}
              </DetailField>
            </div>
          </div>

          {/* User Profile Information Section */}
          <div className="py-6 space-y-4">
            <div className="flex items-center gap-2">
              <UserIcon size={16} className="text-[var(--ember)]" />
              <h3 className="text-sm font-bold text-[var(--ink)] uppercase tracking-wider">
                User Profile Information
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <DetailField label="First Name">{profile?.firstName || "N/A"}</DetailField>
              <DetailField label="Last Name">{profile?.lastName || "N/A"}</DetailField>
              <DetailField label="Date of Birth">
                {profile?.dateOfBirth
                  ? new Date(profile.dateOfBirth).toLocaleDateString()
                  : "N/A"}
              </DetailField>
              <DetailField label="Gender">
                {profile?.gender ? profile.gender.replace(/_/g, " ").toUpperCase() : "N/A"}
              </DetailField>
              <DetailField label="Occupation">
                {profile?.occupation
                  ? profile.occupation.replace(/_/g, " ").toUpperCase()
                  : "N/A"}
              </DetailField>
              <DetailField label="Languages Known">
                {profile?.languagesKnown && profile.languagesKnown.length > 0
                  ? profile.languagesKnown.join(", ")
                  : "N/A"}
              </DetailField>
              <DetailField label="About Me" className="md:col-span-2" multiline>
                {profile?.aboutMe || "N/A"}
              </DetailField>
            </div>
          </div>

          {/* Selected User Preferences Section */}
          <div className="pt-6 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--ember)]" />
                <h3 className="text-sm font-bold text-[var(--ink)] uppercase tracking-wider">
                  Selected User Preferences
                </h3>
              </div>
            </div>

            {profile?.preferences && profile.preferences.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 sm:gap-3 justify-items-center">
                {profile.preferences.map((p) => {
                  const prefItem =
                    typeof p === "object" && p !== null
                      ? p
                      : { _id: String(p), name: `ID: ${String(p).slice(-6)}` };

                  return (
                    <div
                      key={prefItem._id}
                      title={prefItem.name}
                      style={{
                        backgroundColor: "#F0F7FF",
                        borderWidth: "1px",
                        borderStyle: "solid",
                        borderColor: "#0066F9",
                        boxShadow: "0 2px 6px rgba(0, 102, 249, 0.14)",
                      }}
                      className="flex aspect-square w-full flex-col items-center justify-center p-2 sm:p-2.5 md:p-3 rounded-xl sm:rounded-2xl select-none"
                    >
                      <div className="flex items-center justify-center">
                        <OptionIcon item={prefItem} />
                      </div>
                      <span className="mt-1 sm:mt-1.5 w-full text-center text-[10px] sm:text-xs font-medium leading-tight tracking-tight line-clamp-1 whitespace-nowrap break-words text-slate-900">
                        {prefItem.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[var(--ink-4)]">No preferences selected yet.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Keep Edit Account Status Dialog */}
      <EditUserDialog
        user={editAccountOpen ? user : null}
        onClose={() => setEditAccountOpen(false)}
        onSuccess={loadUserDetails}
      />
    </>
  );
}
