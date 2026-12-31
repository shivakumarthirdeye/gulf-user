import { connection } from "next/server";
import { getSitemapUrls } from "@/services/sitemap.server";

export default async function robots() {
  await connection();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private pages carry server-rendered noindex metadata. Allow crawling
        // so search engines can read it; authentication still protects data.
      },
    ],
    sitemap: await getSitemapUrls(),
  };
}
