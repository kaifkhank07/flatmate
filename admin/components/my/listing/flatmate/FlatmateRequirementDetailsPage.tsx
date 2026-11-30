"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import {
  fetchFlatmateRequirementById,
  FlatmateRequirementItem,
  FlatmateRequirementMediaItem,
} from "@/lib/api";
import { Card, Chip, PageHead } from "@/components/ui";
import Icon from "@/components/icons";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Clock,
  Home,
  MapPin,
  Pencil,
  RotateCw,
  Trash2,
  User,
  Video,
  Image as ImageIcon,
} from "lucide-react";

import FlatmateRequirementStatusChangeDialog from "./FlatmateRequirementStatusChangeDialog";
import DeleteFlatmateRequirementDialog from "./DeleteFlatmateRequirementDialog";

export default function FlatmateRequirementDetailsPage({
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
  const [requirement, setRequirement] = useState<FlatmateRequirementItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Status Change Dialog
  const [statusTarget, setStatusTarget] = useState<FlatmateRequirementItem | null>(null);
  const [targetNewStatus, setTargetNewStatus] = useState<string>("approved");

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<FlatmateRequirementItem | null>(null);

  const loadRequirement = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchFlatmateRequirementById(requirementId);
      if (res.success && res.data) {
        setRequirement(res.data);
      } else {
        setErrorMsg(res.message || "Flatmate requirement not found");
      }
    } catch {
      setErrorMsg("Failed to load flatmate requirement specifications");
    } finally {
      setLoading(false);
    }
  }, [requirementId]);

  useEffect(() => {
    if (requirementId) {
      loadRequirement();
    }
  }, [requirementId, loadRequirement]);

  const getLocationName = (loc: any): string => {
    if (!loc) return "Location Not Set";
    if (typeof loc === "object") {
      return loc.name || loc.formattedAddress || loc.city || loc.state || "Location";
    }
    return String(loc);
  };

  const getOwnerLabel = (owner: any): string => {
    if (!owner) return "Unknown Owner";
    if (typeof owner === "object") {
      return owner.name || owner.email || owner.mobile || owner._id || "User";
    }
    return String(owner);
  };

  const getStatusTone = (status: string) => {
    switch (status) {
      case "approved":
        return "mint";
      case "pending":
      case "draft":
        return "sand";
      case "rejected":
      case "blocked":
      case "closed":
        return "rose";
      case "expired":
        return "sand";
      default:
        return "glass";
    }
  };

  const getCoverImageUrl = (item: FlatmateRequirementItem): string | null => {
    if (item.images && item.images.length > 0) {
      const img = item.images[0];
      if (typeof img === "string") return img;
      if (typeof img === "object" && img?.url) return img.url;
    }
    return null;
  };

  if (loading) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow}
          title="Requirement Details"
          sub="Loading flatmate requirement specifications…"
        />
        <div className="stream" style={{ width: "100%" }}>
          <Card className="p-16 text-center">
            <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
              <RotateCw className="animate-spin text-amber-500" size={24} />
              <p className="text-sm">Retrieving requirement details…</p>
            </div>
          </Card>
        </div>
      </>
    );
  }

  if (errorMsg || !requirement) {
    return (
      <>
        <PageHead eyebrow={eyebrow} title="Requirement Details" />
        <div className="stream" style={{ width: "100%" }}>
          <Card className="p-12 text-center space-y-4">
            <h3 className="text-base font-semibold text-rose-600">
              {errorMsg || "Flatmate requirement not found"}
            </h3>
            <Link href={basePath} className="btn btn-brand sm inline-flex items-center gap-2">
              <ArrowLeft size={13} /> Back to Requirements
            </Link>
          </Card>
        </div>
      </>
    );
  }

  const coverImage = getCoverImageUrl(requirement);

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={requirement.title}
        sub={`${getLocationName(requirement.location)} • ₹${(
          typeof requirement.rent === "number"
            ? requirement.rent
            : (requirement as any).budget || 0
        ).toLocaleString("en-IN")}/mo`}
        actions={
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <Link href={basePath} className="btn btn-ghost sm">
              <ArrowLeft size={13} /> Back
            </Link>

            <Link href={`${basePath}/${requirementId}/edit`} className="btn btn-brand sm">
              <Pencil size={13} /> Edit Requirement
            </Link>

            {requirement.status !== "approved" && (
              <button
                type="button"
                className="btn btn-ghost sm text-emerald-600"
                onClick={() => {
                  setStatusTarget(requirement);
                  setTargetNewStatus("approved");
                }}
              >
                Approve
              </button>
            )}

            {requirement.status !== "rejected" && (
              <button
                type="button"
                className="btn btn-ghost sm text-rose-600"
                onClick={() => {
                  setStatusTarget(requirement);
                  setTargetNewStatus("rejected");
                }}
              >
                Reject
              </button>
            )}

            {requirement.status === "approved" && (
              <>
                <button
                  type="button"
                  className="btn btn-ghost sm text-amber-600"
                  onClick={() => {
                    setStatusTarget(requirement);
                    setTargetNewStatus("blocked");
                  }}
                >
                  Block
                </button>
                <button
                  type="button"
                  className="btn btn-ghost sm text-slate-600"
                  onClick={() => {
                    setStatusTarget(requirement);
                    setTargetNewStatus("closed");
                  }}
                >
                  Close
                </button>
              </>
            )}

            <button
              type="button"
              className="btn btn-ghost sm text-rose-600"
              onClick={() => setDeleteTarget(requirement)}
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        {/* Rejection Alert If Rejected */}
        {requirement.status === "rejected" && requirement.rejectionReason && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl mb-4 flex items-start gap-3">
            <AlertTriangle size={18} className="text-rose-600 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-rose-800">Rejection Reason</h4>
              <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                {requirement.rejectionReason}
              </p>
            </div>
          </div>
        )}

        {/* Hero Card */}
        <Card className="p-6 md:p-8 mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Visual Cover */}
            <div className="w-full aspect-video rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center relative">
              {coverImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={coverImage}
                  alt={requirement.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <Home size={32} />
                  <span className="text-xs">No media preview available</span>
                </div>
              )}
              <div className="absolute top-2 left-2">
                <Chip tone={getStatusTone(requirement.status)}>
                  {requirement.status.toUpperCase()}
                </Chip>
              </div>
            </div>

            {/* Quick Meta */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone="sand">
                  {requirement.postType === "property"
                    ? "NEED ROOM/FLAT (Property)"
                    : "HAVE ROOM/FLAT (Partner)"}
                </Chip>
                <Chip tone="sand">
                  {requirement.postType === "property"
                    ? (requirement.propertyType || "flat").toUpperCase()
                    : (requirement.partnerType || "flatmate").toUpperCase()}
                </Chip>
                {requirement.postedBy && (
                  <Chip tone="glass">
                    POSTED BY: {requirement.postedBy.toUpperCase()}
                  </Chip>
                )}
                <Chip tone="glass">
                  {requirement.brokerage ? "Brokerage Applicable" : "Zero Brokerage"}
                </Chip>
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">{requirement.title}</h2>
                <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                  <MapPin size={14} className="text-amber-500 shrink-0" />
                  {getLocationName(requirement.location)}
                </p>
              </div>

              {/* Quick Stat Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Monthly Rent / Budget
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    ₹
                    {(
                      typeof requirement.rent === "number"
                        ? requirement.rent
                        : (requirement as any).budget || 0
                    ).toLocaleString("en-IN")}
                  </span>
                </div>

                {requirement.postType === "partner" && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Security Deposit
                    </span>
                    <span className="text-base font-bold text-slate-900">
                      ₹{(requirement.securityDeposit || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                {requirement.postType === "partner" && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Area Size
                    </span>
                    <span className="text-base font-bold text-slate-900">
                      {requirement.area || 0} sqft
                    </span>
                  </div>
                )}

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Available From
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {requirement.availableFrom || (requirement as any).moveInDate
                      ? new Date(
                          requirement.availableFrom || (requirement as any).moveInDate
                        ).toLocaleDateString("en-IN")
                      : "Immediate"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Section: Specifications */}
          <Card className="p-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Home size={16} className="text-amber-500" /> Space Specifications
            </h3>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Post Type</span>
                <span className="font-semibold text-slate-900">
                  {requirement.postType === "property" ? "Need Room / Flat" : "Have Room / Flat"}
                </span>
              </div>

              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">
                  {requirement.postType === "property" ? "Property Type" : "Partner Type"}
                </span>
                <span className="font-semibold text-slate-900">
                  {(requirement.postType === "property"
                    ? requirement.propertyType || "flat"
                    : requirement.partnerType || "flatmate"
                  )
                    .replace(/_/g, " ")
                    .toUpperCase()}
                </span>
              </div>

              {requirement.postType === "partner" && (
                <>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Furnishing</span>
                    <span className="font-semibold text-slate-900">
                      {(requirement.furnishing || "Unspecified").replace(/_/g, " ").toUpperCase()}
                    </span>
                  </div>

                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Parking Facility</span>
                    <span className="font-semibold text-slate-900">
                      {requirement.parking ? "Available" : "Not Available"}
                    </span>
                  </div>

                  {requirement.propertyDetails?.bedrooms && (
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500">Bedrooms / BHK</span>
                      <span className="font-semibold text-slate-900">
                        {requirement.propertyDetails.bedrooms.toUpperCase()}
                      </span>
                    </div>
                  )}

                  {requirement.propertyDetails?.facing && (
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500">Facing Direction</span>
                      <span className="font-semibold text-slate-900">
                        {requirement.propertyDetails.facing}
                      </span>
                    </div>
                  )}

                  {requirement.propertyDetails?.floor !== undefined && (
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500">Floor</span>
                      <span className="font-semibold text-slate-900">
                        {requirement.propertyDetails.floor === 0
                          ? "Ground Floor"
                          : `Floor ${requirement.propertyDetails.floor}`}
                        {requirement.propertyDetails.totalFloors !== undefined
                          ? ` of ${requirement.propertyDetails.totalFloors}`
                          : ""}
                      </span>
                    </div>
                  )}

                  {Boolean(requirement.maintenanceCharges?.amount) && (
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500">Maintenance</span>
                      <span className="font-semibold text-slate-900">
                        ₹{requirement.maintenanceCharges!.amount.toLocaleString("en-IN")} (
                        {requirement.maintenanceCharges?.frequency || "monthly"})
                      </span>
                    </div>
                  )}
                </>
              )}

              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Brokerage</span>
                <span className="font-semibold text-slate-900">
                  {requirement.brokerage ? "Applicable" : "Zero / Not Applicable"}
                </span>
              </div>
            </div>
          </Card>

          {/* Section: Preferences */}
          <Card className="p-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <User size={16} className="text-amber-500" /> Preferences & Match Criteria
            </h3>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Gender Preference</span>
                <span className="font-semibold text-slate-900">
                  {(requirement.genderPreference || "Any").toUpperCase()}
                </span>
              </div>

              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Occupancy Preference</span>
                <span className="font-semibold text-slate-900">
                  {(requirement.occupancyPreference || "Any").toUpperCase()}
                </span>
              </div>

              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Occupation Preference</span>
                <span className="font-semibold text-slate-900">
                  {(requirement.occupationPreference || "Any").replace(/_/g, " ").toUpperCase()}
                </span>
              </div>

              {requirement.postedBy && (
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500">Posted By Role</span>
                  <span className="font-semibold text-slate-900">
                    {requirement.postedBy.toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Lifestyle preferences chips */}
            {((Array.isArray(requirement.userPreferences) && requirement.userPreferences.length > 0) ||
              (Array.isArray((requirement as any).lifestylePreferences) &&
                (requirement as any).lifestylePreferences.length > 0)) && (
              <div className="mt-4 pt-3 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Lifestyle Preferences (
                  {(requirement.userPreferences || (requirement as any).lifestylePreferences).length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(requirement.userPreferences || (requirement as any).lifestylePreferences || []).map(
                    (pref: any, i: number) => (
                      <Chip key={i} tone="mint">
                        {typeof pref === "object" ? pref.name || pref._id : `Pref ID: ${String(pref).slice(-6)}`}
                      </Chip>
                    )
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Section: Amenities (if partner) */}
        {requirement.amenities && requirement.amenities.length > 0 && (
          <Card className="p-6 mb-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
              Property Amenities ({requirement.amenities.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {requirement.amenities.map((amenity: any, idx) => (
                <Chip key={idx} tone="mint">
                  {typeof amenity === "object" ? amenity.name || amenity._id : `Amenity: ${amenity}`}
                </Chip>
              ))}
            </div>
          </Card>
        )}

        {/* Section: Description */}
        {requirement.description && (
          <Card className="p-6 mb-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">
              Description
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {requirement.description}
            </p>
          </Card>
        )}

        {/* Section: Media Gallery */}
        <Card className="p-6 mb-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <ImageIcon size={16} className="text-amber-500" /> Media Gallery
          </h3>

          {/* Photos */}
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                Photos ({requirement.images ? requirement.images.length : 0})
              </span>
              {requirement.images && requirement.images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {requirement.images.map((img: FlatmateRequirementMediaItem | string, i: number) => {
                    const src = typeof img === "string" ? img : img.url;
                    if (!src) return null;
                    return (
                      <a
                        key={i}
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className="aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50 block group relative hover:opacity-95 transition-opacity"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Requirement Photo ${i + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </a>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                  No photos uploaded for this requirement.
                </div>
              )}
            </div>

            {/* Walkthrough Videos */}
            {requirement.videos && requirement.videos.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                  <Video size={14} className="text-amber-500" /> Walkthrough Videos ({requirement.videos.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {requirement.videos.map((vid: FlatmateRequirementMediaItem | string, i: number) => {
                    const src = typeof vid === "string" ? vid : vid.url;
                    if (!src) return null;
                    return (
                      <div
                        key={i}
                        className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center"
                      >
                        <video src={src} controls className="w-full h-full object-cover" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Section: Administrative & Owner Information */}
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">
            Administrative & Audit Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block mb-1">Assigned Owner / User</span>
              <span className="font-semibold text-slate-900">{getOwnerLabel(requirement.userId)}</span>
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Requirement ID</span>
              <span className="font-mono text-slate-900">{requirement._id}</span>
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Listing Status</span>
              <Chip tone={getStatusTone(requirement.status)}>{requirement.status.toUpperCase()}</Chip>
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Slug URL Identifier</span>
              <span className="font-mono text-slate-900">{requirement.slug || "—"}</span>
            </div>

            {requirement.createdAt && (
              <div>
                <span className="text-slate-400 block mb-1 flex items-center gap-1">
                  <Calendar size={12} /> Created At
                </span>
                <span className="text-slate-900">
                  {new Date(requirement.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            )}

            {requirement.updatedAt && (
              <div>
                <span className="text-slate-400 block mb-1 flex items-center gap-1">
                  <Clock size={12} /> Last Updated
                </span>
                <span className="text-slate-900">
                  {new Date(requirement.updatedAt).toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Action Dialogs */}
      {statusTarget && (
        <FlatmateRequirementStatusChangeDialog
          requirement={statusTarget}
          newStatus={targetNewStatus}
          onClose={() => setStatusTarget(null)}
          onSuccess={() => {
            setStatusTarget(null);
            loadRequirement();
          }}
        />
      )}

      {deleteTarget && (
        <DeleteFlatmateRequirementDialog
          requirement={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onSuccess={() => {
            setDeleteTarget(null);
            toast("Flatmate requirement deleted successfully.");
            router.push(basePath);
          }}
        />
      )}
    </>
  );
}
