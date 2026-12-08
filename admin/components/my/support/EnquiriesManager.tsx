"use client";

import { useCallback, useEffect, useState } from "react";
import { usePageMotion } from "@/lib/motion";
import { useToast } from "@/lib/toast";
import {
  deleteEnquiryApi,
  EnquiryCategory,
  EnquiryItem,
  EnquiryStatus,
  EnquiryStatusCounts,
  fetchEnquiries,
  PaginationMeta,
  updateEnquiryStatusApi,
} from "@/lib/api";
import Icon from "@/components/icons";
import { Card, Chip, Tone } from "@/components/ui";
import PageHead from "../ui/PageHead";
import Pagination from "../ui/Pagination";
import SearchInput from "../ui/SearchInput";
import SelectFilter from "../ui/SelectFilter";
import ResetFilterButton from "../ui/ResetFilterButton";

const LIMIT = 10;

const STATUS_OPTIONS: { value: EnquiryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Statuses" },
  ...STATUS_OPTIONS,
];

const CATEGORY_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All Categories" },
  { value: "Account & Login", label: "Account & Login" },
  { value: "Listing Related", label: "Listing Related" },
  { value: "Property Enquiry", label: "Property Enquiry" },
  { value: "Report a Listing", label: "Report a Listing" },
  { value: "Technical Support", label: "Technical Support" },
  { value: "Business & Partnerships", label: "Business & Partnerships" },
  { value: "Other", label: "Other" },
];

const getStatusTone = (status: EnquiryStatus): Tone => {
  switch (status) {
    case "new":
      return "amber";
    case "read":
      return "sea";
    case "in_progress":
      return "iris";
    case "resolved":
      return "mint";
    case "closed":
    default:
      return "sand";
  }
};

const getStatusLabel = (status: EnquiryStatus): string => {
  const match = STATUS_OPTIONS.find((opt) => opt.value === status);
  return match ? match.label : status;
};

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return (
    d.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) +
    ", " +
    d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};

export default function EnquiriesManager({
  eyebrow = "Support Management",
  title = "Callback Enquiries",
  sub = "Review callback requests submitted from the Support page, track status, and record admin notes.",
}: {
  eyebrow?: string;
  title?: string;
  sub?: string;
}) {
  usePageMotion();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [statusCounts, setStatusCounts] = useState<EnquiryStatusCounts>({
    all: 0,
    new: 0,
    read: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
  });
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  // Detail modal state
  const [selectedEnquiry, setSelectedEnquiry] = useState<EnquiryItem | null>(null);
  const [modalStatus, setModalStatus] = useState<EnquiryStatus>("read");
  const [modalNotes, setModalNotes] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<EnquiryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEnquiries = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchEnquiries({
        page,
        limit: LIMIT,
        status: selectedStatus,
        category: selectedCategory,
        search: searchQuery.trim() || undefined,
      });

      if (res.success && res.data) {
        setEnquiries(res.data.enquiries || []);
        if (res.data.statusCounts) {
          setStatusCounts(res.data.statusCounts);
        }
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      } else {
        toast(res.message || "Failed to load enquiries");
      }
    } catch (error) {
      console.error("[EnquiriesManager] Failed to load enquiries:", error);
      toast("Failed to load enquiries");
    } finally {
      setLoading(false);
    }
  }, [page, selectedStatus, selectedCategory, searchQuery, toast]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const handleOpenEnquiry = async (item: EnquiryItem) => {
    setSelectedEnquiry(item);
    setModalNotes(item.adminNotes || "");

    if (item.status === "new") {
      setModalStatus("read");
      try {
        const res = await updateEnquiryStatusApi(item._id, {
          status: "read",
          adminNotes: item.adminNotes,
        });
        if (res.success && res.data) {
          setSelectedEnquiry(res.data);
          setEnquiries((prev) =>
            prev.map((row) => (row._id === item._id ? res.data! : row))
          );
          setStatusCounts((prev) => ({
            ...prev,
            new: Math.max(0, prev.new - 1),
            read: prev.read + 1,
          }));
        }
      } catch (err) {
        console.error("[EnquiriesManager] Auto-mark read error:", err);
      }
    } else {
      setModalStatus(item.status);
    }
  };

  const handleCloseDetails = () => {
    setSelectedEnquiry(null);
    setModalNotes("");
  };

  const handleSaveStatus = async () => {
    if (!selectedEnquiry) return;

    try {
      setSavingStatus(true);
      const res = await updateEnquiryStatusApi(selectedEnquiry._id, {
        status: modalStatus,
        adminNotes: modalNotes.trim(),
      });

      if (res.success && res.data) {
        toast(`Enquiry marked as ${getStatusLabel(modalStatus)}`);
        handleCloseDetails();
        await loadEnquiries();
      } else {
        toast(res.message || "Failed to update enquiry status");
      }
    } catch (error) {
      console.error("[EnquiriesManager] Status update error:", error);
      toast("Failed to update enquiry status");
    } finally {
      setSavingStatus(false);
    }
  };

  const handleQuickStatusChange = async (
    item: EnquiryItem,
    nextStatus: EnquiryStatus
  ) => {
    try {
      const res = await updateEnquiryStatusApi(item._id, {
        status: nextStatus,
        adminNotes: item.adminNotes,
      });
      if (res.success) {
        toast(`Status updated to ${getStatusLabel(nextStatus)}`);
        await loadEnquiries();
      } else {
        toast(res.message || "Failed to update status");
      }
    } catch (error) {
      console.error("[EnquiriesManager] Quick status update error:", error);
      toast("Failed to update status");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setDeleting(true);
      const res = await deleteEnquiryApi(deleteTarget._id);
      if (res.success) {
        toast("Enquiry deleted successfully");
        if (selectedEnquiry?._id === deleteTarget._id) {
          handleCloseDetails();
        }
        setDeleteTarget(null);
        await loadEnquiries();
      } else {
        toast(res.message || "Failed to delete enquiry");
      }
    } catch (error) {
      console.error("[EnquiriesManager] Delete error:", error);
      toast("Failed to delete enquiry");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    selectedStatus !== "all" ||
    selectedCategory !== "all" ||
    searchQuery.trim() !== "";

  const handleResetFilters = () => {
    setSelectedStatus("all");
    setSelectedCategory("all");
    setSearchQuery("");
    setPage(1);
  };

  return (
    <>
      <PageHead
        eyebrow={eyebrow}
        title={title}
        sub={sub}
        actions={
          <button
            type="button"
            className="btn btn-ghost sm"
            onClick={loadEnquiries}
            disabled={loading}
          >
            <Icon name="refresh" size={13} />
            {loading ? "Loading..." : "Refresh"}
          </button>
        }
      />

      <div className="stream" style={{ width: "100%" }}>
        <Card>
          {/* Search & Filters */}
          <div className="table-tools">
            <SearchInput
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                setPage(1);
              }}
              placeholder="Search name, mobile, email, message..."
              className="flex-1 min-w-[220px]"
            />

            <SelectFilter
              value={selectedStatus}
              options={STATUS_FILTER_OPTIONS}
              placeholder=""
              onChange={(val) => {
                setSelectedStatus(val);
                setPage(1);
              }}
            />

            <SelectFilter
              value={selectedCategory}
              options={CATEGORY_FILTER_OPTIONS}
              placeholder=""
              onChange={(val) => {
                setSelectedCategory(val);
                setPage(1);
              }}
            />

            <ResetFilterButton
              visible={hasActiveFilters}
              onClick={handleResetFilters}
            />
          </div>

          {/* Enquiries Table */}
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Name & Email</th>
                  <th>Mobile</th>
                  <th>Category</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: 34,
                        color: "var(--ink-4)",
                      }}
                    >
                      Loading enquiries...
                    </td>
                  </tr>
                ) : enquiries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: 34,
                        color: "var(--ink-4)",
                      }}
                    >
                      No enquiries found.
                    </td>
                  </tr>
                ) : (
                  enquiries.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-[var(--ink)]">
                            {item.name}
                          </span>
                          <span className="text-[11px] text-[var(--ink-4)]">
                            {item.email || "No email provided"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="text-xs font-semibold text-[var(--ink-2)] whitespace-nowrap">
                          {item.countryCode} {item.mobile}
                        </span>
                      </td>

                      <td>
                        <Chip tone="iris">
                          {item.category as EnquiryCategory}
                        </Chip>
                      </td>

                      <td style={{ maxWidth: 260 }}>
                        <p className="text-xs text-[var(--ink-2)] line-clamp-2">
                          {item.message}
                        </p>
                      </td>

                      <td>
                        <div className="flex items-center gap-2">
                          {/* <Chip
                            tone={getStatusTone(item.status)}
                            dot
                            pulse={item.status === "new"}
                          >
                            {getStatusLabel(item.status)}
                          </Chip> */}
                          <select
                            aria-label={`Change status for ${item.name}`}
                            value={item.status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                item,
                                e.target.value as EnquiryStatus
                              )
                            }
                            className="px-2 py-1 bg-[var(--canvas-2)] border border-[var(--hair-2)] rounded-md text-[11px] font-medium text-[var(--ink-2)] focus:outline-none focus:border-[var(--ember)] cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td>
                        <span className="text-xs text-[var(--ink-3)] whitespace-nowrap">
                          {/* {formatDateTime(item.createdAt)} */}
                          {new Date(item.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </td>

                      <td>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="btn btn-ghost sm"
                            onClick={() => handleOpenEnquiry(item)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost sm"
                            style={{ color: "var(--rose-ink)" }}
                            onClick={() => setDeleteTarget(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            limit={pagination.limit}
            total={pagination.total}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </Card >
      </div >

      {/* Enquiry Details & Status Modal */}
      {
        selectedEnquiry && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-[640px] max-h-[88vh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden text-slate-900">
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-base font-semibold text-slate-900">
                    Enquiry from {selectedEnquiry.name}
                  </h3>
                  <Chip
                    tone={getStatusTone(selectedEnquiry.status)}
                    dot
                    pulse={selectedEnquiry.status === "new"}
                  >
                    {getStatusLabel(selectedEnquiry.status)}
                  </Chip>
                </div>
                <button
                  type="button"
                  onClick={handleCloseDetails}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Icon name="x" size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                      Mobile Number
                    </span>
                    <a
                      href={`tel:${selectedEnquiry.countryCode}${selectedEnquiry.mobile}`}
                      className="font-semibold text-blue-600 hover:underline mt-0.5 inline-block"
                    >
                      {selectedEnquiry.countryCode} {selectedEnquiry.mobile}
                    </a>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                      Email
                    </span>
                    {selectedEnquiry.email ? (
                      <a
                        href={`mailto:${selectedEnquiry.email}`}
                        className="font-semibold text-blue-600 hover:underline mt-0.5 inline-block break-all"
                      >
                        {selectedEnquiry.email}
                      </a>
                    ) : (
                      <span className="text-slate-500 mt-0.5 inline-block">
                        Not provided
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                      Category
                    </span>
                    <span className="font-semibold text-slate-800 mt-0.5 inline-block">
                      {selectedEnquiry.category}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                      Submitted On
                    </span>
                    <span className="font-medium text-slate-800 mt-0.5 inline-block">
                      {formatDateTime(selectedEnquiry.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                    Message
                  </span>
                  <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {selectedEnquiry.message}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                      Update Status
                    </label>
                    <select
                      value={modalStatus}
                      onChange={(e) =>
                        setModalStatus(e.target.value as EnquiryStatus)
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-col justify-end space-y-1">
                    {selectedEnquiry.readAt && (
                      <span>Read: {formatDateTime(selectedEnquiry.readAt)}</span>
                    )}
                    {selectedEnquiry.resolvedAt && (
                      <span>
                        Resolved: {formatDateTime(selectedEnquiry.resolvedAt)}
                      </span>
                    )}
                    {/* {selectedEnquiry.resolvedBy?.name && (
                    <span>Last updated by: {selectedEnquiry.resolvedBy.name}</span>
                  )} */}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                    Admin Notes
                  </label>
                  <textarea
                    rows={3}
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    placeholder="Add callback outcome or follow-up notes..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 p-4 border-t border-slate-100 bg-slate-50/70">
                <button
                  type="button"
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  onClick={() => setDeleteTarget(selectedEnquiry)}
                >
                  Delete Enquiry
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    className="px-4 py-2 text-xs font-semibold rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    onClick={handleCloseDetails}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={handleSaveStatus}
                    className="px-5 py-2 text-xs font-semibold rounded-full bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savingStatus ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Delete Confirmation Modal */}
      {
        deleteTarget && (
          <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-[400px] bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-4 text-slate-900">
              <h3 className="text-base font-semibold text-slate-900">
                Delete Enquiry
              </h3>
              <p className="text-sm text-slate-600">
                Are you sure you want to delete the enquiry from{" "}
                <strong className="text-slate-900">{deleteTarget.name}</strong>?
                This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 text-xs font-semibold rounded-full bg-rose-600 text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )
      }
    </>
  );
}
