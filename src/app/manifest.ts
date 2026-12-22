import type { MetadataRoute } from "next";

import { getSite } from "@/lib/content";

export const revalidate = 60;

// Names and description come from Studio > My info and the logo text. Empty fields are left out.
// Icons are drawn from the globe config. start_url, display, and colors are fixed app/design settings.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const site = await getSite();
  return {
    ...(site.name ? { name: site.name } : {}),
    ...(site.bigTitle ? { short_name: site.bigTitle } : {}),
    ...(site.shortBio ? { description: site.shortBio } : {}),
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ec",
    theme_color: "#f6f3ec",
    icons: [
      { src: "/favicon.ico", sizes: "32x32", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
