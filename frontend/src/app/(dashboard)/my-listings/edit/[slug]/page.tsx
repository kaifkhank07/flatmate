import React from "react";
import { Metadata } from "next";
import EditListingManager from "@/components/listing/personal/EditListingManager";

import { NOINDEX_ROBOTS } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Edit Listing",
  description: "Edit your listing details on Flat and Flatmate.",
  robots: NOINDEX_ROBOTS,
};

export default function EditListingPage() {
  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <EditListingManager />
    </main>
  );
}
