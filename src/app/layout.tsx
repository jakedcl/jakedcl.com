import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { getSite } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import { metadataBaseUrl } from "@/lib/safeWeb";
import LinkHoverCycle from "@/app/components/LinkHoverCycle";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f3ec",
};

// Every piece of text below comes from Studio (Homepage > Search & sharing for this page,
// and the Search & sharing page). Empty fields are left out.
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const page = pageMetadata(site, site.homeSeo, "/");
  const googleBot = {
    index: true,
    follow: true,
    "max-image-preview": "large" as const,
    "max-snippet": -1,
    "max-video-preview": -1,
  };

  const metadataBase = metadataBaseUrl(site.siteUrl)

  return {
    ...(metadataBase ? { metadataBase } : {}),
    ...page,
    ...(site.keywords.length > 0 ? { keywords: site.keywords } : {}),
    ...(site.author ? { authors: [{ name: site.author }], creator: site.author } : {}),
    ...(site.category ? { category: site.category } : {}),
    icons: {
      icon: [
        { url: "/favicon-16.png", type: "image/png", sizes: "16x16" },
        { url: "/favicon.ico", type: "image/png", sizes: "32x32" },
      ],
      apple: [{ url: "/apple-icon", type: "image/png" }],
      shortcut: ["/favicon.ico"],
    },
    robots: site.allowIndexing
      ? { index: true, follow: true, googleBot }
      : { index: false, follow: false },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="font-sans antialiased text-ink bg-background">
        <LinkHoverCycle />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}