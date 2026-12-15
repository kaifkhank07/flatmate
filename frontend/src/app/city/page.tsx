import type { Metadata } from "next";
import CityList from "@/components/city/CityList";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { fetchPublicCitiesServer } from "@/lib/seo/serverApi";
import { JsonLd, buildBreadcrumbSchema } from "@/lib/seo/jsonLd";

export const revalidate = 300;

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Cities - Find Rooms, Shared Flats & Flatmates Across India",
  description:
    "Browse active Indian cities on Flat and Flatmate including Mumbai, Pune, Bangalore, Hyderabad, Delhi NCR, and more.",
  path: "/city",
});

export default async function CityPage() {
  const cities = await fetchPublicCitiesServer({ limit: 50 }, 300);

  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Cities", path: "/city" },
        ])}
      />
      <CityList initialCities={cities} />
    </main>
  );
}
