import { connection } from "next/server";
import { sitemapResponse } from "@/services/sitemap.server";

export const revalidate = 3600;

export async function GET() {
  // Generate on request; deploying the frontend must not require a live API.
  await connection();
  return sitemapResponse(0);
}
