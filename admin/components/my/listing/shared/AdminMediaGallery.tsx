"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Maximize2, ChevronLeft, ChevronRight, X, ExternalLink, Video, Images } from "lucide-react";

interface AdminMediaGalleryProps {
  images: string[];
  videos?: string[];
  title?: string;
  className?: string;
}

export default function AdminMediaGallery({
  images = [],
  videos = [],
  title = "Media Assets",
  className = "",
}: AdminMediaGalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0);

  const handlePrev = useCallback(() => {
    if (selectedIdx === null || images.length === 0) return;
    setSelectedIdx((prev) => (prev! > 0 ? prev! - 1 : images.length - 1));
  }, [selectedIdx, images.length]);

  const handleNext = useCallback(() => {
    if (selectedIdx === null || images.length === 0) return;
    setSelectedIdx((prev) => (prev! < images.length - 1 ? prev! + 1 : 0));
  }, [selectedIdx, images.length]);

  useEffect(() => {
    if (selectedIdx === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIdx(null);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [selectedIdx, handlePrev, handleNext]);

  const handleMobileScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollLeft = e.currentTarget.scrollLeft;
    const width = e.currentTarget.offsetWidth;
    if (width > 0) {
      const newIndex = Math.round(scrollLeft / width);
      setMobileActiveIndex(newIndex);
    }
  };

  if ((!images || images.length === 0) && (!videos || videos.length === 0)) {
    return null;
  }

  return (
    <div className={`w-full min-w-0 ${className}`}>
      {/* Photo Gallery Grid */}
      {images.length > 0 && (
        <div className="w-full min-w-0">
          {/* DESKTOP / TABLET: Responsive Grid Layout (sm and up) */}
          <div className="hidden sm:block w-full min-w-0">
            {/* 1 Image: Full width */}
            {images.length === 1 && (
              <div
                onClick={() => setSelectedIdx(0)}
                className="relative h-[300px] md:h-[400px] lg:h-[460px] w-full rounded-[24px] sm:rounded-[32px] overflow-hidden border border-gray-200 shadow-sm bg-gray-100 cursor-pointer group transition-all"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[0]}
                  alt={`${title} 1`}
                  className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-end justify-end p-4">
                  <span className="p-2 rounded-full bg-white/90 text-gray-800 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 size={16} />
                  </span>
                </div>
              </div>
            )}

            {/* 2 Images: Balanced two-column grid */}
            {images.length === 2 && (
              <div className="grid grid-cols-2 gap-2.5 h-[300px] md:h-[400px] lg:h-[460px] w-full rounded-[24px] sm:rounded-[32px] overflow-hidden border border-gray-200 shadow-sm bg-gray-100">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedIdx(idx)}
                    className="relative h-full w-full overflow-hidden cursor-pointer group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`${title} ${idx + 1}`}
                      className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                  </div>
                ))}
              </div>
            )}

            {/* 3 Images: 1 large left (2 rows) + 2 stacked right */}
            {images.length === 3 && (
              <div className="grid grid-cols-2 grid-rows-2 gap-2.5 h-[300px] md:h-[400px] lg:h-[460px] w-full rounded-[24px] sm:rounded-[32px] overflow-hidden border border-gray-200 shadow-sm bg-gray-100">
                <div
                  onClick={() => setSelectedIdx(0)}
                  className="col-span-1 row-span-2 relative h-full w-full overflow-hidden cursor-pointer group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={images[0]}
                    alt={`${title} 1`}
                    className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                </div>
                <div
                  onClick={() => setSelectedIdx(1)}
                  className="col-span-1 row-span-1 relative h-full w-full overflow-hidden cursor-pointer group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={images[1]}
                    alt={`${title} 2`}
                    className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                </div>
                <div
                  onClick={() => setSelectedIdx(2)}
                  className="col-span-1 row-span-1 relative h-full w-full overflow-hidden cursor-pointer group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={images[2]}
                    alt={`${title} 3`}
                    className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                </div>
              </div>
            )}

            {/* 4 Images: Balanced 2x2 grid */}
            {images.length === 4 && (
              <div className="grid grid-cols-2 grid-rows-2 gap-2.5 h-[300px] md:h-[400px] lg:h-[460px] w-full rounded-[24px] sm:rounded-[32px] overflow-hidden border border-gray-200 shadow-sm bg-gray-100">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedIdx(idx)}
                    className="col-span-1 row-span-1 relative h-full w-full overflow-hidden cursor-pointer group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`${title} ${idx + 1}`}
                      className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                  </div>
                ))}
              </div>
            )}

            {/* 5 or More Images: 1 Main (2x2) + 4 Thumbnails on right */}
            {images.length >= 5 && (
              <div className="grid grid-cols-4 grid-rows-2 gap-2.5 h-[300px] md:h-[400px] lg:h-[460px] w-full rounded-[24px] sm:rounded-[32px] overflow-hidden border border-gray-200 shadow-sm bg-gray-100 relative">
                {/* Main Featured Photo (2 cols, 2 rows) */}
                <div
                  onClick={() => setSelectedIdx(0)}
                  className="col-span-2 row-span-2 relative h-full w-full overflow-hidden cursor-pointer group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={images[0]}
                    alt={`${title} 1`}
                    className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                </div>

                {/* Secondary Images (up to 4 thumbnails on the right) */}
                {images.slice(1, 5).map((img, idx) => {
                  const actualIdx = idx + 1;
                  const isFourth = actualIdx === 4;
                  const hasMore = images.length > 5 && isFourth;

                  return (
                    <div
                      key={actualIdx}
                      onClick={() => setSelectedIdx(actualIdx)}
                      className="col-span-1 row-span-1 relative h-full w-full overflow-hidden cursor-pointer group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`${title} ${actualIdx + 1}`}
                        className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />

                      {hasMore && (
                        <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center text-white text-center p-2 group-hover:bg-black/65 transition-colors">
                          <span className="text-xl md:text-2xl font-bold tracking-tight">
                            +{images.length - 4}
                          </span>
                          <span className="text-xs font-medium text-white/90">Photos</span>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Show all photos button */}
                {images.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(0)}
                    className="absolute bottom-4 right-4 bg-white/95 hover:bg-white text-gray-900 text-xs sm:text-sm font-medium px-3.5 py-2 rounded-full shadow-lg border border-gray-200 backdrop-blur-md flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105 active:scale-95 z-10"
                  >
                    <Images className="w-4 h-4 text-gray-700" />
                    <span>Show all {images.length} photos</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* MOBILE: Swipeable slider with snap and counter pill (below sm) */}
          <div className="block sm:hidden">
            <div className="relative h-[250px] w-full rounded-[20px] overflow-hidden border border-gray-200 shadow-sm bg-gray-100">
              <div
                onScroll={handleMobileScroll}
                className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scrollbar-none"
              >
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedIdx(idx)}
                    className="w-full h-full shrink-0 snap-center relative cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`${title} ${idx + 1}`}
                      className="block w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
              {/* Counter pill */}
              <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-full font-medium pointer-events-none">
                {mobileActiveIndex + 1} / {images.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Videos Section (Rendered below photo gallery) */}
      {videos.length > 0 && (
        <div className="mt-4 space-y-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
            <Video size={14} className="text-amber-500" /> Walkthrough Videos ({videos.length})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {videos.map((vid, idx) => (
              <div
                key={idx}
                className="rounded-2xl overflow-hidden border border-gray-200 bg-slate-950 aspect-video flex items-center justify-center"
              >
                <video src={vid} controls className="w-full h-full object-contain" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {selectedIdx !== null && (
        <div className="fixed inset-0 z-[1200] bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200">
          {/* Header */}
          <div className="flex items-center justify-between text-white shrink-0 pb-3 border-b border-white/10">
            <div>
              <h4 className="text-sm sm:text-base font-semibold">{title}</h4>
              <p className="text-xs text-gray-400">
                Photo {selectedIdx + 1} of {images.length}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <a
                href={images[selectedIdx]}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Open in new tab"
              >
                <ExternalLink size={18} />
              </a>
              <button
                type="button"
                onClick={() => setSelectedIdx(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Close gallery"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Main Photo with Nav Buttons */}
          <div className="relative flex-1 flex items-center justify-center p-2 sm:p-6 overflow-hidden">
            {images.length > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-2 sm:left-4 z-10 p-2 sm:p-3 rounded-full bg-black/60 hover:bg-black/90 text-white transition-all active:scale-95 border border-white/10"
                aria-label="Previous photo"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[selectedIdx]}
              alt={`${title} Preview`}
              className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl select-none"
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-2 sm:right-4 z-10 p-2 sm:p-3 rounded-full bg-black/60 hover:bg-black/90 text-white transition-all active:scale-95 border border-white/10"
                aria-label="Next photo"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          {/* Thumbnails Row */}
          {images.length > 1 && (
            <div className="shrink-0 flex items-center justify-center gap-2 overflow-x-auto py-2 max-w-3xl mx-auto">
              {images.map((thumb, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                    selectedIdx === idx ? "border-amber-500 scale-105" : "border-white/20 opacity-50 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb} alt="thumb" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
