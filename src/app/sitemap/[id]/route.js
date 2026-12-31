import { connection } from "next/server";
import { sitemapResponse } from "@/services/sitemap.server";

export const revalidate = 3600;

export async function GET(request, { params }) {
  const { id } = await params;
  const match = /^sitemap([1-9]\d*)\.xml$/.exec(id);
  const number = match ? Number(match[1]) : NaN;
  if (!Number.isSafeInteger(number) || number < 2) {
    return new Response("Not found", { status: 404 });
  }
  await connection();
  return sitemapResponse(number - 1);
}
