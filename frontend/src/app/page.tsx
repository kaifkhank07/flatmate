import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import LookingFor from "@/components/home/LookingFor";
import Community from "@/components/home/Community";
import ExploreListings from "@/components/home/ExploreListings";
import Cta from "@/components/home/Cta";
import ExploreCities from "@/components/home/ExploreCities";
import Testimonials from "@/components/home/Testimonials";
import Faq from "@/components/ui/Faq";
import JoinCommunityBanner from "@/components/ui/JoinCommunityBanner";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import {
  fetchFaqsByPageServer,
  fetchLatestPropertiesServer,
  fetchPublicCitiesServer,
} from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildFaqPageSchema,
  buildOrganizationSchema,
  buildWebsiteSchema,
} from "@/lib/seo/jsonLd";

export const revalidate = 120;

export const metadata: Metadata = {
  ...buildPublicPageMetadata({
    title: "Find Rooms, Shared Flats & Compatible Flatmates in India",
    description:
      "Find verified rooms, shared flats, entire rental properties, and compatible flatmates across Mumbai, Pune, Bangalore, Hyderabad, Delhi NCR, and more.",
    path: "/",
    keywords: [
      "flat and flatmate",
      "find flatmate india",
      "rooms for rent",
      "shared apartments",
      "flat on rent",
    ],
  }),
  title: {
    absolute:
      "Flat and Flatmate | Find Rooms, Shared Flats & Compatible Flatmates in India",
  },
};

export default async function Home() {
  const [latestListings, popularCities, homeFaqs] = await Promise.all([
    fetchLatestPropertiesServer(12),
    fetchPublicCitiesServer({ isPopular: true, limit: 20 }, 300),
    fetchFaqsByPageServer("home"),
  ]);

  const faqSchema = buildFaqPageSchema(homeFaqs);

  return (
    <main className="w-full min-h-screen">
      <JsonLd data={buildOrganizationSchema()} />
      <JsonLd data={buildWebsiteSchema()} />
      {faqSchema && <JsonLd data={faqSchema} />}
      <Hero />
      <LookingFor />
      <Community />
      <WhyChooseUs />
      <ExploreListings initialListings={latestListings} />
      <Cta />
      <ExploreCities initialCities={popularCities} />
      <Testimonials />
      <Faq page="home" initialFaqs={homeFaqs} />
      <JoinCommunityBanner />
    </main>
  );
}
