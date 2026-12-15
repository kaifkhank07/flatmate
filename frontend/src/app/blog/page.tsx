import React from "react";
import type { Metadata } from "next";
import BlogManager from "@/components/blog/BlogManager";
import Faq from "@/components/ui/Faq";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import {
  fetchFaqsByPageServer,
  fetchPublicBlogsServer,
} from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildFaqPageSchema,
} from "@/lib/seo/jsonLd";

export const revalidate = 120;

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Blog - Flatsharing Guides, Rental Tips & City Living Insights",
  description:
    "Read the latest articles, rental checklists, flatsharing guides, and city living advice from Flat and Flatmate.",
  path: "/blog",
  keywords: [
    "flatmate blog",
    "rental tips india",
    "shared living guide",
    "roommate advice",
  ],
});

export default async function BlogPage() {
  const [blogsResult, blogFaqs] = await Promise.all([
    fetchPublicBlogsServer({ page: 1, limit: 12 }, 120),
    fetchFaqsByPageServer("blogs"),
  ]);

  const faqSchema = buildFaqPageSchema(blogFaqs);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
  ]);

  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <JsonLd data={breadcrumbSchema} />
      {faqSchema && <JsonLd data={faqSchema} />}
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto px-4 sm:px-6 lg:px-16 pt-12 md:pt-16">
        <h1 className="font-roboto-serif font-medium tracking-tight leading-tight text-4xl md:text-5xl text-black">
          Flat &amp; Flatmate Blog
        </h1>
        <p className="mt-2 text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl">
          Practical rental guides, flatmate tips, and insights for better shared living across India.
        </p>
      </div>
      <BlogManager initialBlogs={blogsResult?.items ?? null} />
      <Faq page="blogs" initialFaqs={blogFaqs} />
    </main>
  );
}
