import type { Metadata } from "next";
import AboutHero from "@/components/about/AboutHero";
import Founder from "@/components/about/Founder";
import OurStory from "@/components/about/OurStory";
import Stats from "@/components/about/Stats";
import Faq from "@/components/ui/Faq";
import JoinCommunityBanner from "@/components/ui/JoinCommunityBanner";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { fetchFaqsByPageServer } from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildFaqPageSchema,
} from "@/lib/seo/jsonLd";

export const revalidate = 300;

export const metadata: Metadata = buildPublicPageMetadata({
  title: "About Us - Our Story & Mission",
  description:
    "Learn about Flat and Flatmate - a community-driven accommodation platform connecting people looking for rooms, entire flats, and compatible flatmates across India.",
  path: "/about",
  image: "/assets/Images/image-03.jpg",
});

export default async function AboutPage() {
  const aboutFaqs = await fetchFaqsByPageServer("about");
  const faqSchema = buildFaqPageSchema(aboutFaqs);

  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ])}
      />
      {faqSchema && <JsonLd data={faqSchema} />}
      <AboutHero />
      <OurStory />
      <Stats />
      <Founder />
      <JoinCommunityBanner />
      <Faq page="about" initialFaqs={aboutFaqs} />
    </main>
  );
}
