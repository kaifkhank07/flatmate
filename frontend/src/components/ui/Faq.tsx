"use client";

import React, { useState, useEffect } from "react";
import SectionHeading from "@/components/utils/SectionHeading";
import { FAQPage, PublicFAQItem, getFaqsByPageApi } from "@/lib/apiServices";
import { ChevronDown } from "lucide-react";
import { ViewReveal } from "../animation";

interface FaqProps {
  page?: FAQPage;
  initialFaqs?: PublicFAQItem[];
}

export default function Faq({ page = "general", initialFaqs }: FaqProps) {
  const hasInitialData = initialFaqs !== undefined;
  const [faqList, setFaqList] = useState<PublicFAQItem[]>(initialFaqs ?? []);
  const [loading, setLoading] = useState(!hasInitialData);
  const [openId, setOpenId] = useState<string | null>(
    initialFaqs && initialFaqs.length > 0 ? initialFaqs[0]._id : null
  );

  useEffect(() => {
    if (hasInitialData) {
      return;
    }

    let isMounted = true;

    const loadFaqs = async () => {
      setLoading(true);
      try {
        const res = await getFaqsByPageApi(page);
        if (isMounted && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setFaqList(res.data);
          setOpenId(res.data[0]._id);
          return;
        }
      } catch {
        // Fall back to general FAQs when page-specific fetch fails
      }

      if (page !== "general") {
        try {
          const fallbackRes = await getFaqsByPageApi("general");
          if (
            isMounted &&
            fallbackRes.success &&
            Array.isArray(fallbackRes.data) &&
            fallbackRes.data.length > 0
          ) {
            setFaqList(fallbackRes.data);
            setOpenId(fallbackRes.data[0]._id);
            return;
          }
        } catch {
          // Ignore fallback errors and hide FAQ section
        }
      }

      if (isMounted) {
        setFaqList([]);
        setOpenId(null);
      }
    };

    loadFaqs().finally(() => {
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [page, hasInitialData]);

  const toggleFaq = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  if (loading || faqList.length === 0) {
    return null;
  }

  return (
    <section className="w-full py-16 md:py-20 px-4 sm:px-6 lg:px-16 bg-background overflow-hidden">
      <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto space-y-6 sm:space-y-10 md:space-y-12">
        <ViewReveal duration={800}>
          <SectionHeading
            title="Frequently Asked Questions"
            description="Quick Answers To Common Queries."
            align="left"
          />
        </ViewReveal>

        <ViewReveal duration={900} startDelay={150}>
          <div className="w-full space-y-4">
            {faqList.map((item, index) => {
              const isOpen = openId === item._id;
              return (
                <div
                  key={item._id}
                  className="border-b border-[#82C3F5]/50 pb-4 transition-all duration-200"
                >
                  <button
                    onClick={() => toggleFaq(item._id)}
                    className="w-full flex items-center justify-between py-3 text-left focus:outline-none group cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span className="text-base sm:text-lg md:text-xl font-regular text-black/90 group-hover:text-brand-blue transition-colors">
                      {index + 1}. {item.question}
                    </span>
                    <div
                      className={`p-1 transition-transform duration-300 ${isOpen ? "rotate-180 text-brand-blue" : "text-black/60"
                        }`}
                    >
                      <ChevronDown className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${isOpen
                      ? "grid-rows-[1fr] opacity-100 mt-2 mb-2"
                      : "grid-rows-[0fr] opacity-0"
                      }`}
                  >
                    <div className="overflow-hidden">
                      <p className="text-sm sm:text-base font-regular text-black/65 leading-relaxed pl-6 sm:pl-7">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ViewReveal>
      </div>
    </section>
  );
}
