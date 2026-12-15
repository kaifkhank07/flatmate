"use client";

import React from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";

export interface DetailSpecItem {
  key: string;
  label: string;
  value: React.ReactNode;
  iconSrc: string;
  valueClassName?: string;
  highlighted?: boolean;
}

const DESKTOP_ROW_LAYOUTS: Record<number, string> = {
  1: "lg:w-1/4 lg:grid-cols-1",
  2: "lg:w-1/2 lg:grid-cols-2",
  3: "lg:w-3/4 lg:grid-cols-3",
  4: "lg:w-full lg:grid-cols-4",
};

const MOBILE_CELL_SPANS: Record<number, string> = {
  1: "col-span-6",
  2: "col-span-3",
  3: "col-span-2",
};

function chunkItems<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

function getRowCellClass(idx: number, count: number, extraClass = ""): string {
  const rightBorder = idx < count - 1 ? "border-r border-gray-200" : "";
  return `${extraClass} ${rightBorder}`.trim();
}

function DetailSpecCell({
  item,
  cellClassName,
}: {
  item: DetailSpecItem;
  cellClassName: string;
}) {
  return (
    <div
      className={`min-w-0 flex flex-col items-center justify-center text-center px-2 py-4 sm:px-4 sm:py-6 min-h-[115px] sm:min-h-[135px] ${cellClassName} ${item.highlighted ? "bg-brand-blue text-white" : "bg-white"}`}
    >
      <Image
        src={item.iconSrc}
        alt={item.label}
        width={32}
        height={32}
        className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
      />
      <span
        className={`block w-full text-xs sm:text-sm font-normal mt-2.5 ${item.highlighted ? "text-white/90" : "text-gray-500"}`}
      >
        {item.label}
      </span>
      <p
        className={`w-full text-sm sm:text-base font-medium mt-0.5 break-words ${item.highlighted ? "text-white" : "text-black"} ${item.valueClassName || ""}`}
      >
        {item.value}
      </p>
    </div>
  );
}

interface DetailSpecGridProps {
  items: DetailSpecItem[];
  mobileExpanded?: boolean;
}

export function SpecSectionHeading({
  title,
  itemCount,
  isExpanded,
  onToggle,
  ariaLabelPrefix,
}: {
  title: string;
  itemCount: number;
  isExpanded: boolean;
  onToggle: () => void;
  ariaLabelPrefix: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-brand-blue font-semibold text-sm sm:text-base md:text-lg lg:text-xl tracking-wide uppercase">
        {title}
      </h2>
      {itemCount > 3 && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${ariaLabelPrefix}`}
          className="lg:hidden inline-flex items-center justify-center w-7 h-7 -my-1 rounded-full text-brand-blue hover:bg-blue-50 active:scale-95 transition-colors cursor-pointer shrink-0"
        >
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" />
          ) : (
            <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </button>
      )}
    </div>
  );
}

/**
 * Renders property/rental specification items as a continuous 3-column grid on mobile/tablet
 * (optionally collapsible after the first row) and 4-column boxed rows on desktop.
 */
export default function DetailSpecGrid({ items, mobileExpanded }: DetailSpecGridProps) {
  if (items.length === 0) return null;

  const mobileRows = chunkItems(items, 3);
  const firstMobileRow = mobileRows[0] || [];
  const extraMobileRows = mobileRows.slice(1);
  const showExtraMobileRows = mobileExpanded ?? true;

  const desktopRows = chunkItems(items, 4);

  return (
    <div className="min-w-0">
      {/* Mobile / Tablet: continuous 3-column grid with balanced partial last rows */}
      <div className="lg:hidden rounded-2xl border border-gray-200 overflow-hidden bg-white">
        <div className="grid grid-cols-6">
          {firstMobileRow.map((item, idx) => (
            <DetailSpecCell
              key={item.key}
              item={item}
              cellClassName={getRowCellClass(
                idx,
                firstMobileRow.length,
                MOBILE_CELL_SPANS[firstMobileRow.length] || MOBILE_CELL_SPANS[3]
              )}
            />
          ))}
        </div>

        {extraMobileRows.length > 0 && (
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${showExtraMobileRows ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            aria-hidden={!showExtraMobileRows}
          >
            <div className="overflow-hidden">
              {extraMobileRows.map((rowItems, rowIndex) => (
                <div
                  key={rowIndex}
                  className="grid grid-cols-6 border-t border-gray-200"
                >
                  {rowItems.map((item, idx) => (
                    <DetailSpecCell
                      key={item.key}
                      item={item}
                      cellClassName={getRowCellClass(
                        idx,
                        rowItems.length,
                        MOBILE_CELL_SPANS[rowItems.length] || MOBILE_CELL_SPANS[3]
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Desktop: chunked into 4-column rows */}
      <div className="hidden lg:block space-y-5">
        {desktopRows.map((rowItems, rowIndex) => {
          const count = rowItems.length;
          return (
            <div
              key={rowIndex}
              className={`rounded-2xl border border-gray-200 overflow-hidden bg-white grid ${DESKTOP_ROW_LAYOUTS[count] || DESKTOP_ROW_LAYOUTS[4]}`}
            >
              {rowItems.map((item, idx) => (
                <DetailSpecCell
                  key={item.key}
                  item={item}
                  cellClassName={getRowCellClass(idx, count)}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
