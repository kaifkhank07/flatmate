"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/lib/toast";
import { usePageMotion } from "@/lib/motion";
import { fetchPropertyById, PropertyItem } from "@/lib/api";
import { Card, Chip, PageHead } from "@/components/ui";
import Icon from "@/components/icons";
import {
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

import PropertyStatusChangeDialog from "./PropertyStatusChangeDialog";
import DeletePropertyDialog from "./DeletePropertyDialog";

export default function PropertyDetailsPage({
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

  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState<PropertyItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Status Change Dialog
  const [statusTarget, setStatusTarget] = useState<PropertyItem | null>(null);
  const [targetNewStatus, setTargetNewStatus] = useState<string>("approved");

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<PropertyItem | null>(null);

  const loadProperty = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchPropertyById(propertyId);
      if (res.success && res.data) {
        setProperty(res.data);
      } else {
        setErrorMsg(res.message || "Property listing not found");
      }
    } catch {
      setErrorMsg("Failed to load property listing");
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    if (propertyId) {
      loadProperty();
    }
  }, [propertyId, loadProperty]);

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

  if (loading) {
    return (
      <>
        <PageHead
          eyebrow={eyebrow}
          title="Property Details"
          sub="Loading property listing specifications…"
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

  if (errorMsg || !property) {
    return (
      <>
        <PageHead eyebrow={eyebrow} title="Property Details" />
        <div className="stream" style={{ width: "100%" }}>
          <Card className="p-12 text-center space-y-4">
            <h3 className="text-base font-semibold text-rose-600">
              {errorMsg || "Property listing not found"}
            </h3>
            <Link href={basePath} className="btn btn-brand sm inline-flex items-center gap-2">
              <ArrowLeft size={13} /> Back to Property List
            </Link>
          </Card>
        </div>
      </>
    );
  }

  const coverImage = property.images && property.images.length > 0 ? property.images[0].url : null;

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={property.title}
        sub={`${getLocationName(property.location)} • ₹${(typeof property.rent === "number" ? property.rent : 0).toLocaleString("en-IN")}/mo`}
        actions={
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <Link href={basePath} className="btn btn-ghost sm">
              <ArrowLeft size={13} /> Back
            </Link>

            <Link href={`${basePath}/${propertyId}/edit`} className="btn btn-brand sm">
              <Pencil size={13} /> Edit Property
            </Link>

            {property.status !== "approved" && (
              <button
                type="button"
                className="btn btn-ghost sm text-emerald-600"
                onClick={() => {
                  setStatusTarget(property);
                  setTargetNewStatus("approved");
                }}
              >
                Approve
              </button>
            )}

            {property.status !== "rejected" && (
              <button
                type="button"
                className="btn btn-ghost sm text-rose-600"
                onClick={() => {
                  setStatusTarget(property);
                  setTargetNewStatus("rejected");
                }}
              >
                Reject
              </button>
            )}

            {property.status === "approved" && (
              <>
                <button
                  type="button"
                  className="btn btn-ghost sm text-amber-600"
                  onClick={() => {
                    setStatusTarget(property);
                    setTargetNewStatus("blocked");
                  }}
                >
                  Block
                </button>
                <button
                  type="button"
                  className="btn btn-ghost sm text-slate-600"
                  onClick={() => {
                    setStatusTarget(property);
                    setTargetNewStatus("closed");
                  }}
                >
                  Close
                </button>
              </>
            )}

            <button
              type="button"
              className="btn btn-ghost sm"
              style={{ color: "var(--rose-ink)" }}
              onClick={() => setDeleteTarget(property)}
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <div className="space-y-6">
          {/* Main Info Card */}
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <Chip tone={getStatusTone(property.status)} dot>
                    {property.status.toUpperCase()}
                  </Chip>

                  <Chip tone="iris">
                    {String(property.propertyType || "flat_apartment").replace(/_/g, " ").toUpperCase()}
                  </Chip>

                  {property.furnishing && (
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                      {property.furnishing.replace(/_/g, " ").toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar size={13} />
                    Created: {new Date(property.createdAt).toLocaleDateString("en-IN")}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={13} />
                    Updated: {new Date(property.updatedAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Cover Banner */}
              {coverImage && (
                <div className="w-full max-h-80 rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImage}
                    alt={property.title}
                    className="w-full h-full object-cover max-h-80"
                  />
                </div>
              )}

              {/* Rejection Alert */}
              {property.status === "rejected" && property.rejectionReason && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
                  <strong className="text-xs font-bold text-rose-700 uppercase tracking-wider block">
                    Rejection Reason
                  </strong>
                  <p className="text-sm text-rose-900 font-medium">{property.rejectionReason}</p>
                </div>
              )}

              {/* Quick Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Monthly Rent
                  </span>
                  <span className="text-base font-extrabold text-slate-900 mt-0.5 block">
                    ₹{(typeof property.rent === "number" ? property.rent : 0).toLocaleString("en-IN")}/mo
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Security Deposit
                  </span>
                  <span className="text-base font-extrabold text-slate-900 mt-0.5 block">
                    ₹{(property.securityDeposit || 0).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Area
                  </span>
                  <span className="text-base font-extrabold text-slate-900 mt-0.5 block">
                    {property.area ? `${property.area} sqft` : "N/A"}
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Parking
                  </span>
                  <span className="text-base font-extrabold text-slate-900 mt-0.5 block">
                    {property.parking ? "Available" : "Not Available"}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Details Specifications Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Property & Location Details */}
            <div className="space-y-6">
              <Card className="p-6 space-y-4">
                <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <Home size={14} /> Property Configuration
                </h3>

                <div className="space-y-2.5 text-sm divide-y divide-slate-100">
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Property Type</span>
                    <strong className="text-slate-900 uppercase">
                      {String(property.propertyType || "flat_apartment").replace(/_/g, " ")}
                    </strong>
                  </div>

                  {property.propertyDetails?.bedrooms && (
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-500">Bedrooms / BHK</span>
                      <strong className="text-slate-900 uppercase">
                        {property.propertyDetails.bedrooms.replace(/_/g, " ")}
                      </strong>
                    </div>
                  )}

                  {property.propertyDetails?.facing && (
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-500">Facing</span>
                      <strong className="text-slate-900 capitalize">
                        {property.propertyDetails.facing.replace(/_/g, "-")}
                      </strong>
                    </div>
                  )}

                  {property.propertyDetails?.floor !== undefined && (
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-500">Floor</span>
                      <strong className="text-slate-900">
                        {property.propertyDetails.floor === 0
                          ? "Ground Floor"
                          : `Floor ${property.propertyDetails.floor}`}
                        {property.propertyDetails.totalFloors !== undefined
                          ? ` of ${property.propertyDetails.totalFloors}`
                          : ""}
                      </strong>
                    </div>
                  )}

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Furnishing</span>
                    <strong className="text-slate-900 capitalize">
                      {property.furnishing?.replace(/_/g, " ") || "N/A"}
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Available From</span>
                    <strong className="text-slate-900">
                      {property.availableFrom
                        ? new Date(property.availableFrom).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                        : "Immediate"}
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Tenant Preference</span>
                    <strong className="text-slate-900 capitalize">
                      {property.tenantPreference || "Anyone"}
                    </strong>
                  </div>
                </div>
              </Card>

              {/* Location Card */}
              <Card className="p-6 space-y-3">
                <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <MapPin size={14} /> Location Information
                </h3>

                <div className="space-y-1.5 text-sm">
                  <strong className="text-slate-900 block">{getLocationName(property.location)}</strong>
                  {typeof property.location === "object" && property.location && (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {property.location.formattedAddress ||
                        `${property.location.city || ""}, ${property.location.state || ""}`}
                    </p>
                  )}
                </div>
              </Card>

              {/* Administrative & Owner Info */}
              <Card className="p-6 space-y-3">
                <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <User size={14} /> Owner & Administration
                </h3>

                <div className="space-y-2 text-sm divide-y divide-slate-100">
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Owner / User</span>
                    <strong className="text-slate-900">{getOwnerLabel(property.userId || property.ownerId)}</strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Posted By</span>
                    <strong className="text-slate-900 capitalize">{property.postedBy || "owner"}</strong>
                  </div>

                  {property.slug && (
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-500">Slug</span>
                      <span className="text-xs font-mono text-slate-700 font-semibold">{property.slug}</span>
                    </div>
                  )}

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Property ID</span>
                    <span className="text-xs font-mono text-slate-600">{property._id}</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right Column: Pricing, Amenities, Description, Media */}
            <div className="space-y-6">
              {/* Pricing & Charges */}
              <Card className="p-6 space-y-4">
                <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider border-b border-slate-100 pb-2">
                  Financial Specifications
                </h3>

                <div className="space-y-2.5 text-sm divide-y divide-slate-100">
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Monthly Rent</span>
                    <strong className="text-slate-900">
                      ₹{(typeof property.rent === "number" ? property.rent : 0).toLocaleString("en-IN")}/mo
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Security Deposit</span>
                    <strong className="text-slate-900">
                      ₹{(property.securityDeposit || 0).toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Brokerage</span>
                    <strong className="text-slate-900">
                      {typeof property.brokerage === "boolean"
                        ? property.brokerage
                          ? "Brokerage Applicable"
                          : "Zero Brokerage"
                        : property.brokerageDetails?.applicable
                          ? `${property.brokerageDetails.type === "percentage" ? `${property.brokerageDetails.value}%` : `₹${property.brokerageDetails.value}`}`
                          : "Zero Brokerage"}
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Maintenance Charges</span>
                    <strong className="text-slate-900">
                      {property.maintenanceCharges?.amount
                        ? `₹${property.maintenanceCharges.amount.toLocaleString("en-IN")} (${property.maintenanceCharges.frequency || "monthly"})`
                        : "Included in Rent"}
                    </strong>
                  </div>
                </div>
              </Card>

              {/* Description */}
              {property.description && (
                <Card className="p-6 space-y-2">
                  <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider border-b border-slate-100 pb-2">
                    Description
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-1">
                    {property.description}
                  </p>
                </Card>
              )}

              {/* Amenities */}
              {property.amenities && property.amenities.length > 0 && (
                <Card className="p-6 space-y-3">
                  <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider border-b border-slate-100 pb-2">
                    Amenities ({property.amenities.length})
                  </h3>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {property.amenities.map((amenity: any, idx: number) => (
                      <Chip key={idx} tone="mint">
                        {typeof amenity === "object" && amenity?.name
                          ? amenity.name
                          : `Amenity ${idx + 1}`}
                      </Chip>
                    ))}
                  </div>
                </Card>
              )}

              {/* Media Gallery */}
              <Card className="p-6 space-y-4">
                <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <ImageIcon size={14} /> Photos ({property.images?.length || 0})
                </h3>

                {property.images && property.images.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                    {property.images.map((img, idx) => (
                      <a
                        key={img._id || idx}
                        href={img.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={`Photo ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No photos uploaded for this property.</p>
                )}

                {/* Videos */}
                {property.videos && property.videos.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Video size={14} /> Videos ({property.videos.length})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {property.videos.map((vid, idx) => (
                        <div
                          key={vid._id || idx}
                          className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center"
                        >
                          <video src={vid.url} controls className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Status Change Dialog */}
      <PropertyStatusChangeDialog
        property={statusTarget}
        newStatus={targetNewStatus}
        onClose={() => setStatusTarget(null)}
        onSuccess={() => {
          setStatusTarget(null);
          loadProperty();
        }}
      />

      {/* Delete Dialog */}
      <DeletePropertyDialog
        property={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={() => {
          setDeleteTarget(null);
          toast("Property listing deleted successfully.");
          router.push(basePath);
        }}
      />
    </>
  );
}
