import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ClientLayoutWrapper from "@/components/layout/ClientLayoutWrapper";

const poppins = localFont({
  src: [
    {
      path: "../../public/assets/Fonts/Poppins-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Poppins-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Poppins-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Poppins-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Poppins-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-poppins",
});

const robotoSerif = localFont({
  src: [
    {
      path: "../../public/assets/Fonts/RobotoSerif-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/RobotoSerif-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/RobotoSerif-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/RobotoSerif-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/RobotoSerif-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-robotoSerif",
});

const inter = localFont({
  src: [
    {
      path: "../../public/assets/Fonts/Inter_24pt-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Inter_24pt-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Inter_24pt-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Inter_24pt-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/assets/Fonts/Inter_24pt-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-inter",
});

import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  resolveAbsoluteUrl,
} from "@/lib/seo/metadata";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Flat and Flatmate | Find Rooms, Flats & Compatible Flatmates in India",
    template: "%s | Flat and Flatmate",
  },
  description:
    "Discover verified rooms, shared flats, entire rental properties, and compatible flatmates across major cities in India.",
  keywords: [
    "Flat and Flatmate",
    "Flat",
    "Flatmate",
    "Roommate Finder India",
    "Shared Apartments",
    "Rental Flats India",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Flat and Flatmate | Find Rooms, Flats & Compatible Flatmates in India",
    description:
      "Discover verified rooms, shared flats, entire rental properties, and compatible flatmates across major cities in India.",
    url: `${SITE_URL}/`,
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: resolveAbsoluteUrl(DEFAULT_OG_IMAGE),
        alt: "Flat and Flatmate",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Flat and Flatmate | Find Rooms, Flats & Compatible Flatmates in India",
    description:
      "Discover verified rooms, shared flats, entire rental properties, and compatible flatmates across major cities in India.",
    images: [resolveAbsoluteUrl(DEFAULT_OG_IMAGE)],
  },
  icons: {
    icon: "/assets/Images/favicon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${robotoSerif.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClientLayoutWrapper>
          {children}
        </ClientLayoutWrapper>
      </body>
    </html>
  );
}
