import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogDetails from "@/components/blog/BlogDetails";
import {
  buildPublicPageMetadata,
  resolveAbsoluteUrl,
  stripHtmlToText,
} from "@/lib/seo/metadata";
import { fetchPublicBlogBySlugServer } from "@/lib/seo/serverApi";
import {
  JsonLd,
  buildBlogPostingSchema,
  buildBreadcrumbSchema,
  buildFaqPageSchema,
} from "@/lib/seo/jsonLd";

export const revalidate = 120;

type RouteParams = Promise<{ slug: string }> | { slug: string };

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const blog = await fetchPublicBlogBySlugServer(slug);

  if (!blog) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const seoTitle = blog.seo?.title?.trim() || blog.title;
  const seoDescription =
    blog.seo?.description?.trim() ||
    stripHtmlToText(blog.content, 160) ||
    `Read ${blog.title} on the Flat and Flatmate blog.`;

  return buildPublicPageMetadata({
    title: seoTitle,
    description: seoDescription,
    path: `/blog/${blog.slug || slug}`,
    keywords: blog.seo?.keywords,
    image: blog.image?.url ? resolveAbsoluteUrl(blog.image.url) : undefined,
    type: "article",
  });
}

export default async function BlogDetailsPage({
  params,
}: {
  params: RouteParams;
}) {
  const { slug } = await params;
  const blog = await fetchPublicBlogBySlugServer(slug);

  if (!blog) {
    notFound();
  }

  const canonicalSlug = blog.slug || slug;
  const blogPostingSchema = buildBlogPostingSchema(blog);
  const faqSchema = blog.faqs?.length ? buildFaqPageSchema(blog.faqs) : null;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    { name: blog.title, path: `/blog/${canonicalSlug}` },
  ]);

  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={blogPostingSchema} />
      {faqSchema && <JsonLd data={faqSchema} />}
      <BlogDetails slug={canonicalSlug} initialBlog={blog} />
    </main>
  );
}
