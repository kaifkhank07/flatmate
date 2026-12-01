"use client";

import React from "react";
import { Phone, Mail, BriefcaseBusiness, Venus } from "lucide-react";

export interface AdminOwnerCardProps {
  ownerName: string;
  occupation?: string;
  gender?: string;
  userMobile?: string;
  userEmail?: string;
  userImage?: string;
  userId?: string;
  userAccountStatus?: string;
  postedBy?: string;
  role?: string;
  className?: string;
}

export default function AdminOwnerCard({
  ownerName,
  occupation: propOccupation,
  gender: propGender,
  userMobile,
  userEmail,
  userImage,
  userId,
  userAccountStatus,
  postedBy,
  role,
  className = "",
}: AdminOwnerCardProps) {
  // Format occupation: ignore fallback strings, handle snake_case like working_professional -> Working Professional
  const formatOccupation = (occ?: string): string | undefined => {
    if (!occ || typeof occ !== "string") return undefined;
    const trimmed = occ.trim();
    if (!trimmed || trimmed.toLowerCase() === "occupation") return undefined;
    return trimmed
      .split(/[_\s]+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const occupation = formatOccupation(propOccupation);

  const formatGender = (g?: string): string | undefined => {
    if (!g || typeof g !== "string") return undefined;
    const trimmed = g.trim();
    if (!trimmed) return undefined;
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  };

  const gender = formatGender(propGender);

  return (
    <div
      className={`flex flex-row lg:flex-col items-center gap-3 sm:gap-5 lg:gap-4 shrink-0 w-full lg:w-64 pb-5 lg:pb-0 border-b border-gray-100 lg:border-b-0 ${className}`}
    >
      {/* Avatar Circle */}
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 lg:w-56 lg:h-56 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-[#3BB799] shadow-inner">
        {userImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={userImage}
            alt={ownerName}
            className="w-full h-full object-cover"
          />
        ) : (
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            <circle cx="50" cy="50" r="50" fill="#3BB799" />
            <circle cx="50" cy="44" r="19" fill="#F8B195" />
            <path
              d="M18 96C18 76 32 68 50 68C68 68 82 76 82 96V100H18V96Z"
              fill="#EC4899"
            />
          </svg>
        )}
      </div>

      {/* User Information */}
      <div className="flex-1 min-w-0 lg:w-full flex flex-col items-start lg:items-center gap-y-1 sm:gap-3">
        {/* Owner Name */}
        <h2 className="w-full text-base sm:text-xl lg:text-2xl font-medium text-[#1E3A8A] text-left lg:text-center tracking-tight leading-tight break-words">
          {ownerName}
        </h2>

        {/* Mobile View: Compact Occupation / Gender row with quick call/mail buttons */}
        <div className="w-full flex sm:hidden items-center justify-between gap-2">
          <div className="flex items-center flex-wrap gap-1.5 min-w-0 text-xs text-gray-600">
            {occupation && <span className="font-medium text-gray-700">{occupation}</span>}
            {occupation && gender && <span className="text-gray-300">|</span>}
            {gender && <span>{gender}</span>}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {userMobile && (
              <a
                href={`tel:${userMobile}`}
                className="w-8 h-8 rounded-full bg-blue-700 hover:bg-[#0066FF] text-white flex items-center justify-center transition-all cursor-pointer shadow-sm active:scale-95"
                aria-label="Call Owner"
                title={`Call: ${userMobile}`}
              >
                <Phone className="w-3.5 h-3.5" />
              </a>
            )}
            {userEmail && (
              <a
                href={`mailto:${userEmail}`}
                className="w-8 h-8 rounded-full bg-[#0066FF] hover:bg-blue-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-sm active:scale-95"
                aria-label="Email Owner"
                title={`Email: ${userEmail}`}
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Desktop / Tablet View: Pills & Call / Email Actions */}
        <div className="hidden sm:flex flex-wrap items-center justify-start lg:justify-center gap-2">
          {occupation && (
            <div className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-gray-300 bg-white text-xs sm:text-sm font-medium text-gray-700">
              <BriefcaseBusiness className="w-4 h-4 text-gray-400 shrink-0" />
              <span>{occupation}</span>
            </div>
          )}

          {gender && (
            <div className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-gray-300 bg-white text-xs sm:text-sm font-medium text-gray-700">
              <Venus className="w-4 h-4 text-gray-400 shrink-0" />
              <span>{gender}</span>
            </div>
          )}

          {userMobile && (
            <a
              href={`tel:${userMobile}`}
              className="inline-flex items-center justify-center gap-2 min-w-[100px] px-4 py-2 bg-blue-700 hover:bg-[#0066FF] text-white font-medium text-xs sm:text-sm rounded-full transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <Phone className="w-4 h-4" />
              Contact
            </a>
          )}

          {userEmail && (
            <a
              href={`mailto:${userEmail}`}
              className="inline-flex items-center justify-center gap-2 min-w-[100px] px-4 py-2 bg-[#0066FF] hover:bg-blue-700 text-white font-medium text-xs sm:text-sm rounded-full transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <Mail className="w-4 h-4" />
              Email
            </a>
          )}
        </div>

        {/* Administrative & Contact Information Block */}
        {/* <div className="w-full pt-3 mt-1 border-t border-gray-100 text-xs text-gray-600 space-y-2 text-left lg:text-center">
          {userMobile && (
            <div className="flex items-center justify-start lg:justify-center gap-1.5 text-gray-700">
              <Phone size={13} className="text-gray-400 shrink-0" />
              <span className="font-medium">{userMobile}</span>
            </div>
          )}

          {userEmail && (
            <div className="flex items-center justify-start lg:justify-center gap-1.5 text-gray-700 truncate">
              <Mail size={13} className="text-gray-400 shrink-0" />
              <span className="truncate">{userEmail}</span>
            </div>
          )}

          {userId && (
            <div className="text-[11px] text-gray-400 font-mono">
              User ID: {String(userId).slice(-8)}
            </div>
          )}

          {(userAccountStatus || postedBy || role) && (
            <div className="pt-1 flex items-center justify-start lg:justify-center gap-1.5 flex-wrap">
              {userAccountStatus && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                    userAccountStatus === "active"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {userAccountStatus}
                </span>
              )}
              {postedBy && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium capitalize bg-blue-50 text-blue-700 border border-blue-200">
                  Posted by {postedBy}
                </span>
              )}
              {role && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium capitalize bg-slate-100 text-slate-700 border border-slate-200">
                  {role}
                </span>
              )}
            </div>
          )}
        </div> */}
      </div>
    </div>
  );
}
