"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headset,
  Loader2,
  Mail,
} from "lucide-react";
import ViewReveal from "@/components/animation/ViewReveal";
import { createEnquiryApi, EnquiryCategory } from "@/lib/apiServices";
import CountryCodeSelect, {
  CountryOption,
  INDIA_COUNTRY,
} from "./CountryCodeSelect";

const ENQUIRY_CATEGORIES = [
  "Account & Login",
  "Listing Related",
  "Property Enquiry",
  "Report a Listing",
  "Technical Support",
  "Business & Partnerships",
  "Other",
] as const;

const CONTACT_CHANNELS = [
  {
    key: "general",
    title: "General Enquiries",
    description:
      "For general questions, feedback, business collaborations and partnership opportunities",
    email: "info@flatandflatmate.in",
    icon: Mail,
  },
  {
    key: "support",
    title: "Customer Support",
    description: "For help with your account, listings or any technical issue",
    email: "support@flatandflatmate.in",
    icon: Headset,
  },
] as const;

const INPUT_FIELD_CLASS =
  "w-full rounded-xl bg-[#EDF6FD] px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 border border-transparent focus:border-brand-blue/30 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all";

export default function SupportContactSection() {
  const [name, setName] = useState("");
  const [selectedCountry, setSelectedCountry] =
    useState<CountryOption>(INDIA_COUNTRY);
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<EnquiryCategory | "">("");
  const [message, setMessage] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isIndia = selectedCountry.iso2 === "in";
  const maxMobileDigits = isIndia ? 10 : 15;

  const clearFeedback = () => {
    if (formError) setFormError(null);
    if (submitted) setSubmitted(false);
  };

  const handleCountryChange = (country: CountryOption) => {
    setSelectedCountry(country);
    if (country.iso2 === "in" && mobile.length > 10) {
      setMobile((prev) => prev.slice(0, 10));
    }
    clearFeedback();
  };

  const handleMobileChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, maxMobileDigits);
    setMobile(digitsOnly);
    clearFeedback();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setFormError("Please enter your name.");
      return;
    }
    if (isIndia ? mobile.length !== 10 : mobile.length < 6 || mobile.length > 15) {
      setFormError(
        isIndia
          ? "Please enter a valid 10-digit mobile number."
          : "Please enter a valid mobile number (6 to 15 digits)."
      );
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!category) {
      setFormError("Please select an enquiry category.");
      return;
    }
    if (!trimmedMessage) {
      setFormError("Please enter your message.");
      return;
    }
    if (!agreed) {
      setFormError("Please agree to be contacted regarding this enquiry.");
      return;
    }

    setFormError(null);
    setSubmitted(false);
    setIsSubmitting(true);

    try {
      const res = await createEnquiryApi({
        name: trimmedName,
        countryCode: `+${selectedCountry.dialCode}`,
        countryIso2: selectedCountry.iso2,
        mobile,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        category,
        message: trimmedMessage,
        agreedToContact: true,
      });

      if (!res?.success) {
        setFormError(res?.message || "Failed to submit callback request.");
        return;
      }

      setSubmitted(true);
      setName("");
      setSelectedCountry(INDIA_COUNTRY);
      setMobile("");
      setEmail("");
      setCategory("");
      setMessage("");
      setAgreed(false);
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.errors?.[0]?.message ||
        err?.response?.data?.message ||
        err?.message ||
        "Failed to submit callback request. Please try again.";
      setFormError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ViewReveal duration={900} startDelay={150}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
        {/* Left Card: Request a callback */}
        <div className="lg:col-span-6 xl:col-span-6 bg-white rounded-3xl sm:rounded-[32px] p-6 sm:p-8 lg:p-10 border border-gray-100 border-b-3 border-b-gray-200">
          <div className="space-y-2">
            <h3 className="font-roboto-serif text-brand-blue text-2xl sm:text-3xl font-medium tracking-tight">
              Request a callback
            </h3>
            <p className="text-gray-800 text-sm sm:text-base leading-relaxed">
              Need assistance? Leave your details and we&apos;ll get back to
              you.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="support-name"
                className="block text-xs sm:text-sm font-medium text-gray-800"
              >
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                id="support-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFeedback();
                }}
                placeholder="Enter your name"
                className={INPUT_FIELD_CLASS}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="support-mobile"
                className="block text-xs sm:text-sm font-medium text-gray-800"
              >
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center rounded-xl bg-[#EDF6FD] border border-transparent focus-within:border-brand-blue/30 focus-within:ring-2 focus-within:ring-brand-blue/20 transition-all">
                <CountryCodeSelect
                  value={selectedCountry}
                  onChange={handleCountryChange}
                />
                <input
                  id="support-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={mobile}
                  onChange={(e) => handleMobileChange(e.target.value)}
                  placeholder={
                    isIndia
                      ? "Enter 10-digit mobile number"
                      : "Enter mobile number"
                  }
                  maxLength={maxMobileDigits}
                  className="w-full bg-transparent px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="support-email"
                className="block text-xs sm:text-sm font-medium text-gray-800"
              >
                Email (optional)
              </label>
              <input
                id="support-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFeedback();
                }}
                placeholder="Enter your email address"
                className={INPUT_FIELD_CLASS}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="support-category"
                className="block text-xs sm:text-sm font-medium text-gray-800"
              >
                Enquiry Category <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  id="support-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as EnquiryCategory | "");
                    clearFeedback();
                  }}
                  className={`${INPUT_FIELD_CLASS} appearance-none pr-10 cursor-pointer ${category ? "text-gray-900" : "text-gray-400"
                    }`}
                  required
                >
                  <option value="" disabled>
                    Select a category
                  </option>
                  {ENQUIRY_CATEGORIES.map((opt) => (
                    <option key={opt} value={opt} className="text-gray-900">
                      {opt}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-brand-blue pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="support-message"
                className="block text-xs sm:text-sm font-medium text-gray-800"
              >
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                id="support-message"
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  clearFeedback();
                }}
                placeholder="Tell us how we can help..."
                className={`${INPUT_FIELD_CLASS} resize-none`}
                required
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  clearFeedback();
                }}
                className="mt-0.5 w-4 h-4 rounded border-brand-blue text-brand-blue accent-brand-blue cursor-pointer shrink-0"
              />
              <span className="text-xs sm:text-sm text-gray-800 leading-snug">
                I agree to be contacted regarding this enquiry.{" "}
                <span className="text-red-500">*</span>
              </span>
            </label>

            {formError && (
              <p className="text-xs sm:text-sm text-red-600 font-medium">
                {formError}
              </p>
            )}

            {submitted && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Callback request received. Our team will reach out shortly.
                </span>
              </div>
            )}

            <div className="pt-1 space-y-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-full bg-brand-blue hover:bg-[#0052C7] text-white text-sm sm:text-base font-medium px-6 py-3 shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <span>Request a Callback</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center gap-2 text-xs text-gray-600">
                <Clock
                  className="w-3.5 h-3.5 text-brand-blue shrink-0"
                  aria-hidden="true"
                />
                <span>Our team aims to respond within 24 hours.</span>
              </div>
            </div>
          </form>
        </div>

        {/* Right Column: General Enquiries & Customer Support */}
        <div className="lg:col-span-6 xl:col-span-6 space-y-6 sm:space-y-8 lg:space-y-12 lg:pl-4">
          {CONTACT_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <div
                key={channel.key}
                className="rounded-3xl bg-[#F2FAFD] p-6 sm:p-8 lg:p-9 border border-[#E2EFF9]/70"
              >
                <div className="w-12 h-12 rounded-full bg-brand-blue text-white flex items-center justify-center mb-5 shadow-xs">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>

                <h4 className="font-roboto-serif text-brand-blue text-2xl sm:text-[28px] font-medium leading-tight">
                  {channel.title}
                </h4>

                <p className="text-gray-800 text-sm sm:text-base leading-relaxed mt-2.5 max-w-md">
                  {channel.description}
                </p>

                <hr className="border-t border-brand-blue/40 my-5" />

                <a
                  href={`mailto:${channel.email}`}
                  className="inline-flex items-center gap-2 text-sm sm:text-base text-gray-900 hover:text-brand-blue transition-colors group break-all"
                >
                  <Mail
                    className="w-4 h-4 text-brand-blue shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold">Email:</strong>{" "}
                    {channel.email}
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-brand-blue shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </ViewReveal>
  );
}
