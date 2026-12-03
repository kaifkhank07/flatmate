"use client";

import React from "react";

export interface DetailSpecItem {
  key: string;
  label: string;
  value: React.ReactNode;
  iconSrc: string;
  valueClassName?: string;
  highlighted?: boolean;
}

const GRID_ROW_LAYOUTS: Record<number, string> = {
  1: "w-1/2 lg:w-1/4 grid-cols-1",
  2: "w-full lg:w-1/2 grid-cols-2",
  3: "w-full lg:w-3/4 grid-cols-2 lg:grid-cols-3",
  4: "w-full grid-cols-2 lg:grid-cols-4",
};

function getDetailCellBorderClass(idx: number, count: number): string {
  if (count === 4) {
    const mobileBottom = idx < 2 ? "border-b" : "";
    const mobileRight = idx % 2 === 0 ? "border-r" : "";
    const desktopRight = idx < 3 ? "lg:border-r" : "lg:border-r-0";
    return `${mobileBottom} ${mobileRight} lg:border-b-0 ${desktopRight} border-gray-200`;
  }
  if (count === 3) {
    const mobileBottom = idx < 2 ? "border-b" : "";
    const mobileRight = idx === 0 ? "border-r" : "";
    const mobileSpan = idx === 2 ? "col-span-2 lg:col-span-1" : "";
    const desktopRight = idx < 2 ? "lg:border-r" : "lg:border-r-0";
    return `${mobileBottom} ${mobileRight} ${mobileSpan} lg:border-b-0 ${desktopRight} border-gray-200`;
  }
  if (count === 2) {
    return idx === 0 ? "border-r border-gray-200" : "";
  }
  return "";
}

/**
 * Renders property/rental specification items in responsive 4-column boxed rows with shared borders.
 */
export default function DetailSpecGrid({ items }: { items: DetailSpecItem[] }) {
  const rows: DetailSpecItem[][] = [];
  for (let i = 0; i < items.length; i += 4) {
    rows.push(items.slice(i, i + 4));
  }

  return (
    <div className="space-y-4 sm:space-y-5 pt-1 min-w-0">
      {rows.map((rowItems, rowIndex) => {
        const count = rowItems.length;
        return (
          <div
            key={rowIndex}
            className={`rounded-2xl border border-gray-200 overflow-hidden bg-white grid ${GRID_ROW_LAYOUTS[count] || GRID_ROW_LAYOUTS[4]}`}
          >
            {rowItems.map((item, idx) => (
              <div
                key={item.key}
                className={`flex flex-col items-center justify-center text-center px-3 py-5 sm:px-4 sm:py-6 min-h-[120px] sm:min-h-[135px] ${getDetailCellBorderClass(idx, count)} ${item.highlighted ? "bg-brand-blue text-white" : "bg-white"}`}
              >
                <img
                  src={item.iconSrc}
                  alt={item.label}
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
                />
                <span
                  className={`block text-xs sm:text-sm font-normal mt-2.5 ${item.highlighted ? "text-white/90" : "text-gray-500"}`}
                >
                  {item.label}
                </span>
                <p
                  className={`text-sm sm:text-base font-medium mt-0.5 break-words ${item.highlighted ? "text-white" : "text-black"} ${item.valueClassName || ""}`}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
