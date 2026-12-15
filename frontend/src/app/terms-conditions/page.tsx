import React from "react";
import { Metadata } from "next";
import SectionHeading from "@/components/utils/SectionHeading";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Terms & Conditions",
  description: "Read the terms and conditions for using the Flat and Flatmate platform.",
  path: "/terms-conditions",
});

interface TermsSection {
  title: string;
  body: string;
}

const TERMS_SECTIONS: TermsSection[] = [
  {
    title: "1. Acceptance of Terms",
    body: 'By accessing or using https://flatandflatmate.in and its features, listings, requirement posts, chat or community access ("Platform"), you agree to be bound by these Terms & Conditions ("Terms") and our Privacy Policy. If you do not agree, please do not use the Platform. The Platform is operated under the business name Flat and Flatmate, a sole proprietorship owned by Yogendra Raj Pachouri ("Flat & Flatmate", "we", "us" or "our"), based in Mumbai, Maharashtra, India.',
  },
  {
    title: "2. Eligibility",
    body: "You must be at least 18 years of age and legally competent to enter into binding contracts under applicable Indian law to register an account or use the Platform.",
  },
  {
    title: "3. Accounts and Channel Verification",
    body: "You agree to provide accurate, complete and up-to-date registration details and keep your login credentials and one-time passwords (OTPs) confidential. Verification of your mobile number or email address confirms access to that communication channel only—it does not verify a user's legal identity, background, property ownership or authority to lease or share accommodation. Notify us promptly if you suspect unauthorised access to your account.",
  },
  {
    title: "4. Intermediary Role of the Platform",
    body: "Flat & Flatmate provides an online discovery and connection space where users can publish and browse rental property listings, flatmate openings and accommodation requirements, and connect with other users. We act strictly as an online intermediary and facilitator—not a property owner, landlord, tenant, real estate broker or agent, accommodation provider, payment processor, escrow agent or party to any rental, flatmate, leave-and-license or financial arrangement between users.",
  },
  {
    title: "5. Platform Access and Features",
    body: "Users may access standard Platform features, including publishing and browsing listings or requirements and connecting with other users through contact details or chat after registration, subject to these Terms. We may modify, suspend or discontinue any feature or introduce new terms or charges where applicable, with prior notice where required by law.",
  },
  {
    title: "6. User Content and Prohibited Conduct",
    body: 'You are solely responsible for all listings, accommodation requirements, photographs, messages and other material you submit ("User Content") and confirm that you have the right to post them and keep them accurate and current. You must not post fake, misleading, duplicate or unavailable listings or requirements, misrepresent rent, security deposits, house rules, occupancy terms or property conditions, upload photos or details that misrepresent the space or infringe third-party rights, or publish sensitive personal data (such as passwords, OTPs, government IDs, bank details or financial credentials). You must also not engage in fraud, advance-fee scams, impersonation, harassment, threats, stalking, unlawful discrimination or abusive conduct, send unsolicited bulk messages or spam, scrape or harvest user data, introduce malware, interfere with Platform security or operation, or violate applicable law.',
  },
  {
    title: "7. Moderation, Removal and Account Action",
    body: "We may review, edit formatting, hide, reject or remove User Content, and restrict, suspend or terminate accounts or access, where we reasonably believe content or conduct is misleading, unlawful, unsafe, abusive, deceptive or in breach of these Terms or applicable law. Moderation does not mean we certify or guarantee the accuracy, legality or safety of any listing or user.",
  },
  {
    title: "8. Independent Verification by Users",
    body: "Any flat visit, flatmate arrangement, rental agreement, leave-and-license or other understanding is strictly between the users involved. Before entering into any commitment or parting with money, you must independently verify the identity and bona fides of the other person, property ownership, title or legal authority to rent or share, actual physical condition, amenities, availability, building or society rules, flatmate or house expectations, and exact written agreement terms before signing.",
  },
  {
    title: "9. Financial Transactions and Payments",
    body: "All financial terms—including rent, security deposits, token amounts, utility or maintenance shares and any brokerage—are negotiated and settled directly between users. Flat & Flatmate does not collect, hold, safeguard, transfer, guarantee, refund or resolve disputes over payments made between users.",
  },
  {
    title: "10. Intellectual Property",
    body: "All rights, title and interest in the Platform's brand name, logos, design, software, layout and original materials belong to Flat & Flatmate or its licensors and may not be copied, modified, distributed or exploited without prior written consent. You retain ownership of your User Content and grant Flat & Flatmate a non-exclusive, royalty-free licence to host, format, display and make that content available on the Platform as needed to provide the service until removed or account closure (subject to routine backups and legal retention).",
  },
  {
    title: "11. Third-Party Services and External Links",
    body: "The Platform may integrate or link to third-party services (such as hosting, OTP or email providers, maps or external messaging or community platforms). Those services operate independently under their own terms and privacy policies, and Flat & Flatmate is not responsible for their availability, actions or policies.",
  },
  {
    title: "12. Privacy and Record Retention",
    body: "Our collection and handling of personal data are governed by our Privacy Policy, which forms part of these Terms. Even if you delete a post or close your account, we may retain relevant account, activity, moderation or communication records where required by applicable law (including statutory retention periods under Indian intermediary rules) or for security, fraud prevention, legal compliance or dispute resolution.",
  },
  {
    title: "13. Non-Responsibility and Limitation of Liability",
    body: "To the fullest extent permitted by Indian law, Flat & Flatmate is not responsible or liable for any loss, damage, claim, dispute, delay or harm arising out of or connected to user-submitted information, listings, requirements or representations; identity, property ownership, tenancy rights, flatmate compatibility or physical premises; negotiations, meetings, rental or flatmate agreements, or money and property dealings between users; or third-party platforms, external communications and temporary service or technical interruptions. Nothing in these Terms limits or excludes liability that cannot lawfully be excluded under applicable Indian law.",
  },
  {
    title: "14. Indemnity",
    body: "To the extent permitted by applicable law, you agree to indemnify and hold harmless Flat & Flatmate and its proprietor from claims, damages, liabilities, penalties and reasonable legal costs arising from your User Content, breach of these Terms, violation of law or infringement of third-party rights, except to the extent caused by our own unlawful conduct or non-excludable statutory liability.",
  },
  {
    title: "15. Grievance Redressal",
    body: "If you wish to report a violation, fake or misleading post, abusive behaviour or Platform issue, you can reach us through our reporting or grievance channel or Grievance Redressal details provided on the Platform. Complaints are acknowledged within 24 hours and addressed within the timelines prescribed under applicable Indian law (including the Information Technology Rules, as amended).",
  },
  {
    title: "16. Changes, Severability and Governing Law",
    body: "We may revise these Terms from time to time and update the effective date; continuing to use the Platform after changes take effect means you accept the updated Terms to the extent permitted by law. If any provision is found unenforceable, the rest remains valid. These Terms are governed by the laws of India, and courts in Mumbai, Maharashtra, India shall have jurisdiction over disputes, subject to nonexcludable statutory rights.",
  },
];

export default function TermsConditionsPage() {
  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <section className="w-full py-12 sm:py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto space-y-8 sm:space-y-12">
          {/* Header */}
          <div className="border-b border-gray-200 pb-8 sm:pb-12">
            <SectionHeading
              as="h1"
              title="Terms & Conditions"
              description="Welcome to Flat & Flatmate. Please read these terms and conditions carefully before using our platform, website, and services."
              className="text-black max-w-2xl"
            />
          </div>

          {/* Content Sections */}
          <div className="space-y-8 sm:space-y-10 text-gray-800 text-sm sm:text-base leading-relaxed">
            {TERMS_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-semibold text-black tracking-tight">
                  {section.title}
                </h2>
                <p>{section.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
