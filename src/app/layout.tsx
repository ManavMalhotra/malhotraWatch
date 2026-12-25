import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import { getSettings } from "@/lib/data";
import { siteUrl } from "@/lib/pricing";
import "./globals.css";

const jost = Jost({ subsets: ["latin", "latin-ext"], weight: ["400", "500"], variable: "--font" });

// "cover" lets the bars at the bottom keep clear of an iPhone's home line.
export const viewport: Viewport = { themeColor: "#4b0d16", viewportFit: "cover" };

export async function generateMetadata(): Promise<Metadata> {
  const { shopName } = await getSettings();
  const description = `New watches from ${shopName} in Bhajanpura, Delhi. Choose online, then buy on WhatsApp.`;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${shopName}, Bhajanpura, Delhi`, template: `%s | ${shopName}` },
    description,
    openGraph: { siteName: shopName, type: "website", locale: "en_IN", description },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
