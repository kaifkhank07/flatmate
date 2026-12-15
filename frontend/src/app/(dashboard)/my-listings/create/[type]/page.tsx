import React from "react";
import { Metadata } from "next";
import AddListingManager from "@/components/listing/personal/AddListingManager";

import { NOINDEX_ROBOTS } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Create Listing",
  description: "Create your listing details on Flat and Flatmate.",
  robots: NOINDEX_ROBOTS,
};

export default function CreateListingTypePage() {
  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <AddListingManager />
    </main>
  );
}
