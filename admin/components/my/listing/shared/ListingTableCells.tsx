"use client";

export interface ListingOwnerDetails {
  name: string;
  email?: string;
  mobile?: string;
}

/**
 * Extracts structured owner details (name, email, mobile) from a populated or raw user reference.
 */
export function getListingOwnerDetails(owner: unknown): ListingOwnerDetails {
  if (!owner) return { name: "Unknown Owner" };
  if (typeof owner === "object" && owner !== null) {
    const o = owner as Record<string, unknown>;
    const profile = (o.profile && typeof o.profile === "object" ? o.profile : null) as Record<string, unknown> | null;
    const email = typeof o.email === "string" && o.email.trim() ? o.email.trim() : undefined;
    const mobileRaw = o.mobile || o.contact || o.phone;
    const mobile = typeof mobileRaw === "string" && mobileRaw.trim() ? mobileRaw.trim() : undefined;
    const firstLast = [o.firstName || profile?.firstName, o.lastName || profile?.lastName]
      .filter((v): v is string => typeof v === "string" && v.trim() !== "")
      .join(" ")
      .trim();
    const rawName = typeof o.name === "string" ? o.name.trim() : "";
    const name =
      firstLast ||
      (rawName && rawName !== email ? rawName : "") ||
      (o._id ? `User (${String(o._id).slice(-6)})` : "Unknown Owner");

    return { name, email, mobile };
  }
  return { name: String(owner) };
}

/**
 * Resolves a human-readable address string from a populated or raw location reference.
 */
export function getListingLocationText(loc: unknown): string {
  if (!loc) return "Unknown Location";
  if (typeof loc === "object" && loc !== null) {
    const l = loc as Record<string, unknown>;
    const text = l.formattedAddress || l.name || l.city || l.state;
    return text ? String(text) : "Location";
  }
  return String(loc);
}

/**
 * Renders owner name, email, and mobile stacked cleanly inside an admin table cell.
 */
export function ListingOwnerCell({ owner }: { owner: unknown }) {
  const details = getListingOwnerDetails(owner);
  return (
    <div className="flex flex-col gap-0.5 min-w-[160px] max-w-[220px]">
      <strong className="text-[13px] font-semibold text-[var(--ink)] truncate" title={details.name}>
        {details.name}
      </strong>
      {details.email && (
        <span className="text-[11.5px] text-[var(--ink-3)] truncate" title={details.email}>
          {details.email}
        </span>
      )}
      {details.mobile && (
        <span className="text-[11.5px] text-[var(--ink-3)] truncate" title={details.mobile}>
          {details.mobile}
        </span>
      )}
    </div>
  );
}

/**
 * Renders a listing location clamped to two lines with ellipsis truncation and a full-text tooltip.
 */
export function ListingLocationCell({ location }: { location: unknown }) {
  const locationText = getListingLocationText(location);
  return (
    <div
      className="line-clamp-2 max-w-[220px] min-w-[150px] break-words leading-snug"
      title={locationText}
    >
      {locationText}
    </div>
  );
}
