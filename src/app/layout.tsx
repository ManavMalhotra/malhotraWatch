import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getSettings } from "@/lib/data";
import { siteUrl } from "@/lib/pricing";
import "./globals.css";
import "./motion.css";

// Anek Latin by Ek Type (SIL Open Font License, see fonts/OFL.txt). Our own small files, because they hold the ₹ sign.
const text = localFont({ src: "./fonts/anek-latin-text.woff2", weight: "400 600", variable: "--font-text", display: "swap" });
const head = localFont({ src: "./fonts/anek-latin-head.woff2", weight: "500", variable: "--font-head", display: "swap" });

// "cover" lets the bars at the bottom keep clear of an iPhone's home line.
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover", colorScheme: "only light" };

// The codes from Google Search Console and Bing Webmaster Tools. They prove that the site is ours and are public. See SETUP.md.
const GOOGLE_CODE: string = "";
const BING_CODE: string = "";

export async function generateMetadata(): Promise<Metadata> {
  const { shopName } = await getSettings();
  const description = `New watches from ${shopName} in Bhajanpura, Delhi. See them online, then ask on WhatsApp.`;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${shopName}, Bhajanpura, Delhi: new watches with prices`, template: `%s | ${shopName}` },
    description,
    openGraph: { siteName: shopName, type: "website", locale: "en_IN", description, images: [{ url: "/share.jpg", width: 1200, height: 630 }] },
    verification: { google: GOOGLE_CODE || undefined, other: BING_CODE ? { "msvalidate.01": BING_CODE } : undefined },
    // An iPhone would turn model numbers into phone links.
    formatDetection: { telephone: false, address: false, email: false, date: false },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${text.variable} ${head.variable}`}>
      <body>{children}</body>
    </html>
  );
}
