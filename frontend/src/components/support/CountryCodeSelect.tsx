"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { allCountries, CountryTelephoneEntry } from "country-telephone-data";
import * as FlagIcons from "country-flag-icons/react/3x2";
import { Check, ChevronDown, Search } from "lucide-react";

export type CountryOption = CountryTelephoneEntry;

const DEFAULT_COUNTRY =
  allCountries.find((c) => c.iso2 === "in") ||
  ({
    name: "India (भारत)",
    iso2: "in",
    dialCode: "91",
    priority: 0,
  } satisfies CountryOption);

export const INDIA_COUNTRY: CountryOption = DEFAULT_COUNTRY;

type FlagComponent = React.ComponentType<React.SVGAttributes<SVGElement>>;
const FLAG_MAP = FlagIcons as unknown as Record<string, FlagComponent | undefined>;

function CountryFlag({ iso2 }: { iso2: string }) {
  const FlagSvg = FLAG_MAP[iso2.toUpperCase()];
  if (!FlagSvg) {
    return (
      <span className="inline-flex items-center justify-center w-5 h-3.5 rounded-[2px] bg-white/20 text-[9px] font-bold uppercase shrink-0">
        {iso2}
      </span>
    );
  }
  return <FlagSvg className="w-5 h-3.5 rounded-[2px] shrink-0" aria-hidden="true" />;
}

interface CountryCodeSelectProps {
  value: CountryOption;
  onChange: (country: CountryOption) => void;
}

export default function CountryCodeSelect({
  value,
  onChange,
}: CountryCodeSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allCountries;
    const cleanDial = q.replace(/^\+/, "");
    return allCountries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso2.toLowerCase().includes(q) ||
        c.dialCode.includes(cleanDial) ||
        `+${c.dialCode}`.includes(q)
    );
  }, [searchQuery]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (!next) setSearchQuery("");
      return next;
    });
  };

  const handleSelect = (country: CountryOption) => {
    onChange(country);
    setOpen(false);
    setSearchQuery("");
  };

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country code ${value.name} +${value.dialCode}`}
        className="inline-flex items-center gap-1.5 bg-brand-blue hover:bg-[#0052C7] text-white px-3 py-3 text-sm font-medium rounded-xl transition-colors cursor-pointer shrink-0"
      >
        <CountryFlag iso2={value.iso2} />
        <span>+{value.dialCode}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-64 sm:w-80 bg-white rounded-2xl shadow-xl border border-gray-200 z-50 overflow-hidden">
          <div className="p-2.5 border-b border-gray-100">
            <div className="flex items-center gap-2 rounded-xl bg-[#EDF6FD] px-3 py-2">
              <Search className="w-4 h-4 text-brand-blue shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country or code (e.g. +91)"
                className="w-full bg-transparent text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
            </div>
          </div>

          <ul
            role="listbox"
            aria-label="Country codes"
            className="max-h-60 overflow-y-auto py-1 divide-y divide-gray-50"
          >
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country) => {
                const isSelected = country.iso2 === value.iso2;
                return (
                  <li key={country.iso2}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(country)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-blue-50 text-brand-blue font-semibold"
                          : "text-gray-800 hover:bg-gray-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <CountryFlag iso2={country.iso2} />
                        <span className="truncate">{country.name}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="text-gray-500 font-medium">
                          +{country.dialCode}
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-brand-blue" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-4 py-4 text-center text-xs sm:text-sm text-gray-500">
                No matching country found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
