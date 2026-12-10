"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/lib/toast";
import { UserItem, updateUserStatus } from "@/lib/api";
import { X } from "lucide-react";

export type EditUserDialogProps = {
  user: UserItem | null;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[0-9+\s-]{8,15}$/;

export default function EditUserDialog({
  user,
  onClose,
  onSuccess,
}: EditUserDialogProps) {
  const toast = useToast();

  const [editForm, setEditForm] = useState<{
    userType: "owner" | "flatmate" | "agent" | "tenant";
    email: string;
    mobile: string;
    mobileVerified: boolean;
    accountStatus: "active" | "inactive";
  }>({
    userType: "flatmate",
    email: "",
    mobile: "",
    mobileVerified: false,
    accountStatus: "active",
  });
  const [editSubmitting, setEditSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setEditForm({
        userType: (user.userType as "owner" | "flatmate" | "agent" | "tenant") || "flatmate",
        email: user.email || "",
        mobile: user.mobile || "",
        mobileVerified: Boolean(user.mobileVerified),
        accountStatus: user.accountStatus || "active",
      });
      setEditSubmitting(false);
    }
  }, [user]);

  if (!user) return null;

  const handleSaveEdit = async () => {
    if (!user) return;

    const trimmedEmail = editForm.email.trim();
    const trimmedMobile = editForm.mobile.trim();

    if (!trimmedEmail && !trimmedMobile) {
      toast("Either email or mobile number is required");
      return;
    }

    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      toast("Please enter a valid email address");
      return;
    }

    if (trimmedMobile && !MOBILE_REGEX.test(trimmedMobile)) {
      toast("Please enter a valid mobile number");
      return;
    }

    setEditSubmitting(true);
    const res = await updateUserStatus(user._id, {
      userType: editForm.userType,
      email: trimmedEmail || null,
      mobile: trimmedMobile || null,
      mobileVerified: editForm.mobileVerified,
      accountStatus: editForm.accountStatus,
    });

    if (res.success) {
      toast("User updated successfully");
      onClose();
      await onSuccess();
    } else {
      toast(res.message || "Failed to update user");
    }
    setEditSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-[440px] bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-4 text-slate-900">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">Edit User Account</h3>
          <button
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              User Type
            </label>
            <select
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
              value={editForm.userType}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  userType: e.target.value as "owner" | "flatmate" | "agent" | "tenant",
                })
              }
              disabled={editSubmitting}
            >
              <option value="flatmate" className="text-slate-900 bg-white">Flatmate</option>
              <option value="owner" className="text-slate-900 bg-white">Owner</option>
              <option value="agent" className="text-slate-900 bg-white">Agent</option>
              <option value="tenant" className="text-slate-900 bg-white">Tenant</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Email
            </label>
            <input
              type="email"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
              placeholder="e.g. user@example.com"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              disabled={editSubmitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Mobile
            </label>
            <input
              type="text"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
              placeholder="e.g. +919876543210"
              value={editForm.mobile}
              onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
              disabled={editSubmitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Account Status
            </label>
            <select
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
              value={editForm.accountStatus}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  accountStatus: e.target.value as "active" | "inactive",
                })
              }
              disabled={editSubmitting}
            >
              <option value="active" className="text-slate-900 bg-white">Active</option>
              <option value="inactive" className="text-slate-900 bg-white">Inactive</option>
            </select>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="mobileVerifiedCheckAdmin"
              className="w-4 h-4 rounded border-slate-300 text-amber-500 accent-amber-500 cursor-pointer"
              checked={editForm.mobileVerified}
              onChange={(e) =>
                setEditForm({ ...editForm, mobileVerified: e.target.checked })
              }
              disabled={editSubmitting}
            />
            <label htmlFor="mobileVerifiedCheckAdmin" className="text-sm font-medium text-slate-700 cursor-pointer select-none">
              Mobile Verified
            </label>
          </div>

          {/* Hidden schema fields (logic preserved in backend validation & controller):
              emailVerified, verificationStatus, profileVerified */}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              className="px-4 py-2 text-xs font-semibold rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-all disabled:opacity-50"
              onClick={onClose}
              disabled={editSubmitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="px-5 py-2 text-xs font-semibold rounded-full bg-amber-500 hover:bg-amber-600 text-white shadow-md transition-all active:scale-95 disabled:opacity-50"
              onClick={handleSaveEdit}
              disabled={editSubmitting}
            >
              {editSubmitting ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
