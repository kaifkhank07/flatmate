import React from "react";
import { Metadata } from "next";
import SectionHeading from "@/components/utils/SectionHeading";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Privacy Policy",
  description: "Read the Privacy Policy for the Flat and Flatmate platform.",
  path: "/privacy-policy",
});

interface PrivacySectionItem {
  label?: string;
  text: string;
}

interface PrivacySection {
  title: string;
  body?: string;
  items?: PrivacySectionItem[];
}

const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    title: "1. Data Covered Under This Policy",
    body: 'This Privacy Policy governs personal data handled on https://flatandflatmate.in ("Platform"). It applies strictly to how personal data is collected, processed, disclosed, retained, deleted, and safeguarded, and should be read alongside the Terms & Conditions.',
  },
  {
    title: "2. Personal Data Collected",
    body: "Depending on how personal data is entered or generated during use of the Platform, the following categories may be collected:",
    items: [
      {
        label: "Account and Profile Data:",
        text: "Name, mobile number, email address, verification status, and profile details submitted when creating or updating an account.",
      },
      {
        label: "Listings, Requirements, and Messages:",
        text: "Property details, flatmate or accommodation requirements, photographs, locality details, and messages sent or received through Platform features.",
      },
      {
        label: "Technical and Log Data:",
        text: "IP address, browser or device type, operating system, session timestamps, referring URLs, and technical or access logs.",
      },
      {
        label: "Support and Grievance Records:",
        text: "Messages, requests, and complaints sent to Support@flatandflatmate.in or through Platform support channels, along with records needed to handle them.",
      },
    ],
  },
  {
    title: "3. Purposes of Data Processing",
    body: "Personal data is processed for specific data-related purposes:",
    items: [
      {
        text: "Creating and maintaining user accounts and enabling profile, listing, requirement, and messaging features.",
      },
      {
        text: "Keeping systems operational, diagnosing technical issues, and maintaining data integrity.",
      },
      {
        text: "Addressing user support requests, data inquiries, and grievance complaints.",
      },
      {
        text: "Meeting legal, regulatory, and compliance obligations under applicable Indian law.",
      },
    ],
  },
  {
    title: "4. Sharing and Disclosure of Personal Data",
    body: "Personal data is not sold. It may be shared only in these circumstances:",
    items: [
      {
        label: "Other Platform Users:",
        text: "Profile information, listing or requirement posts, and messages shared on the Platform become visible to relevant users involved in those interactions.",
      },
      {
        label: "Service Providers:",
        text: "Third-party service providers supporting hosting, cloud storage, messaging or OTP delivery, analytics, or technical operations may process personal data under confidentiality and dataprotection commitments.",
      },
      {
        label: "Legal and Regulatory Requirements:",
        text: "Where disclosure is required under applicable Indian law, court orders, or lawful government or regulatory directives.",
      },
      {
        label: "Business Transfers:",
        text: "In connection with a merger, reorganisation, transfer of operations, or asset transaction, subject to applicable law and this Policy.",
      },
    ],
  },
  {
    title: "5. Retention and Deletion",
    items: [
      {
        label: "Profile and Post Removal:",
        text: "When an account is deleted or a post is removed, associated profile details and active posts are removed from active display on the Platform.",
      },
      {
        label: "Statutory and Log Retention:",
        text: "Specific records—such as technical or access logs, grievance records, and data required under applicable Indian laws—may be retained for required statutory or compliance periods, after which they are deleted or anonymised.",
      },
    ],
  },
  {
    title: "6. Information Security",
    body: "Reasonable technical and organisational safeguards—including access controls and security measures suited to the data handled—are used to protect personal data against unauthorised access, loss, alteration, or disclosure. Because no internet transmission or electronic storage system is completely secure, absolute security cannot be guaranteed. Avoid sharing passwords, OTPs, payment details, or identity documents in public posts or messages.",
  },
  {
    title: "7. Your Rights and Choices",
    body: "Subject to applicable law and reasonable identity verification, you may:",
    items: [
      {
        text: "Review and update account or profile details through available settings.",
      },
      {
        text: "Delete posts or request account deletion.",
      },
      {
        text: "Withdraw consent for future processing where processing relies on consent (without affecting prior lawful processing or mandatory retention).",
      },
      {
        text: "Send access, correction, deletion, or privacy inquiries to Support@flatandflatmate.in.",
      },
    ],
  },
  {
    title: "8. Policy Updates",
    body: "We may update this Privacy Policy from time to time, with the Effective Date revised at the top. Continued use of the Platform after updates take effect reflects acceptance of the revised Policy to the extent permitted by law.",
  },
  {
    title: "9. Grievance Redressal and Contact",
    body: "For questions, data requests, or grievances regarding this Privacy Policy or your personal data, contact Support@flatandflatmate.in. Complaints are acknowledged within 24 hours and addressed within the timelines prescribed under applicable Indian law.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="w-full min-h-screen pt-8 sm:pt-20">
      <section className="w-full py-12 sm:py-16 md:py-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="w-full max-w-8xl 3xl:max-w-[1450px] mx-auto space-y-8 sm:space-y-12">
          {/* Header */}
          <div className="border-b border-gray-200 pb-8 sm:pb-12">
            <SectionHeading
              as="h1"
              title="Privacy Policy"
              description="At Flat & Flatmate, we take your privacy seriously. This policy describes how we collect, use, and protect your personal information when you use our services."
              className="text-black max-w-2xl"
            />
          </div>

          {/* Content Sections */}
          <div className="space-y-8 sm:space-y-10 text-gray-800 text-sm sm:text-base leading-relaxed">
            {PRIVACY_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-semibold text-black tracking-tight">
                  {section.title}
                </h2>
                {section.body && <p>{section.body}</p>}
                {section.items && (
                  <ul className="list-disc pl-5 space-y-1.5 text-gray-700">
                    {section.items.map((item, idx) => (
                      <li key={idx}>
                        {item.label && (
                          <span className="font-medium text-gray-900">
                            {item.label}{" "}
                          </span>
                        )}
                        {item.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
