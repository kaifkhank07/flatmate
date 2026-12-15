import React from "react";
import { Metadata } from "next";
import DetailsListingManager from "@/components/listing/personal/DetailsListingManager";

import { NOINDEX_ROBOTS } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "My Listing Details",
  description: "View and manage your listing details on Flat and Flatmate.",
  robots: NOINDEX_ROBOTS,
};

export default function DetailsMyListingPage() {
  return (
    <main className="w-full min-h-screen pt-20 sm:pt-20">
      <DetailsListingManager />
    </main>
  );
}