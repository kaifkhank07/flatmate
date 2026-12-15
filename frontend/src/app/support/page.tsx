import type { Metadata } from "next";
import SupportHero from "@/components/support/SupportHero";
import Faq from "@/components/ui/Faq";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { fetchFaqsByPageServer } from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildFaqPageSchema,
} from "@/lib/seo/jsonLd";

export const revalidate = 300;

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Customer Support & Contact Us",
  description:
    "Need assistance with your Flat and Flatmate account, listing, or enquiry? Request a callback or contact our customer support team.",
  path: "/support",
});

export default async function SupportPage() {
  const supportFaqs = await fetchFaqsByPageServer("support");
  const faqSchema = buildFaqPageSchema(supportFaqs);

  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Support", path: "/support" },
        ])}
      />
      {faqSchema && <JsonLd data={faqSchema} />}
      <SupportHero />
      <Faq page="support" initialFaqs={supportFaqs} />
    </main>
  );
}
