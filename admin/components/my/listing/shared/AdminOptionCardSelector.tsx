"use client";

import { memo, useState } from "react";
import { Check, Sparkles } from "lucide-react";

export interface SelectableOptionItem {
  _id: string;
  name: string;
  image?: { url?: string } | string;
}

interface AdminOptionCardSelectorProps {
  options: SelectableOptionItem[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  loading?: boolean;
  loadingLabel?: string;
  emptyLabel?: string;
}

export function OptionIcon({ item }: { item: SelectableOptionItem }) {
  const [imgError, setImgError] = useState(false);
  const imgUrl =
    typeof item.image === "object"
      ? item.image?.url
      : typeof item.image === "string"
        ? item.image
        : undefined;

  if (imgUrl && !imgError) {
    return (
      <div className="relative w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 flex-shrink-0 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgUrl}
          alt={item.name}
          className="w-full h-full object-contain"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return <Sparkles className="w-7 h-7 sm:w-8 sm:h-8 text-[#0066F9] flex-shrink-0" />;
}

/**
 * Reusable icon/image card selector for Admin listing forms matching frontend UI.
 */
function AdminOptionCardSelector({
  options,
  selectedIds,
  onToggle,
  loading = false,
  loadingLabel = "Loading options…",
  emptyLabel = "No options available",
}: AdminOptionCardSelectorProps) {
  if (loading) {
    return <p className="text-xs text-slate-400">{loadingLabel}</p>;
  }

  if (options.length === 0) {
    return (
      <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-400 text-center">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 sm:gap-3 justify-items-center">
      {options.map((item) => {
        const isSelected = selectedIds.includes(item._id);

        return (
          <button
            key={item._id}
            type="button"
            onClick={() => onToggle(item._id)}
            aria-label={`Select ${item.name}`}
            aria-pressed={isSelected}
            title={item.name}
            style={{
              backgroundColor: isSelected ? "#F0F7FF" : "#FFFFFF",
              borderWidth: "1px",
              borderStyle: "solid",
              borderColor: isSelected ? "#0066F9" : "#CBD5E1",
              boxShadow: isSelected
                ? "0 2px 6px rgba(0, 102, 249, 0.14)"
                : "0 1px 2px rgba(15, 23, 42, 0.06)",
            }}
            className="group relative flex aspect-square w-full flex-col items-center justify-center p-2 sm:p-2.5 md:p-3 rounded-xl sm:rounded-2xl transition-all duration-200 cursor-pointer select-none active:scale-95 hover:brightness-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0066F9]/40"
          >
            {isSelected && (
              <span className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-[#0066F9] text-white shadow-xs">
                <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3 stroke-[3]" />
              </span>
            )}

            <div className="flex items-center justify-center">
              <OptionIcon item={item} />
            </div>

            <span
              className={`mt-1 sm:mt-1.5 w-full text-center text-[10px] sm:text-xs font-medium leading-tight tracking-tight line-clamp-1 whitespace-nowrap break-words transition-colors ${
                isSelected ? "text-slate-900" : "text-slate-700"
              }`}
            >
              {item.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default memo(AdminOptionCardSelector);
