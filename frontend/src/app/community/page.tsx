import type { Metadata } from "next";
import CityCommunityList from "@/components/community/CityCommunityList";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { fetchPublicCitiesServer } from "@/lib/seo/serverApi";
import { JsonLd, buildBreadcrumbSchema } from "@/lib/seo/jsonLd";

export const revalidate = 300;

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Community - City-Wise Flatmate & Rental Groups in India",
  description:
    "Join city-wise WhatsApp flatmate and shared living communities on Flat and Flatmate to connect faster across India.",
  path: "/community",
});

export default async function CommunityPage() {
  const cities = await fetchPublicCitiesServer({ limit: 50 }, 300);

  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Community", path: "/community" },
        ])}
      />
      <CityCommunityList initialCities={cities} />
    </main>
  );
}
