import React from "react";
import { Metadata } from "next";
import AddListingManager from "@/components/listing/personal/AddListingManager";

export const metadata: Metadata = {
  title: "Create Listing | FlatMate",
  description: "Create your listing details on FlatMate",
};

export default function CreateListingTypePage() {
  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <AddListingManager />
    </main>
  );
}
