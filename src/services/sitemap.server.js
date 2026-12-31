import { API_BASE_URL, SITE_URL } from "@/config/env";
import { COUNTRY_ROUTES, COUNTRY_CATEGORIES, countryAlternates } from "@/utils/countryRouting";

export const revalidate = 3600;

const SITEMAP_SIZE = 49000;

const staticRoutes = [
  ...COUNTRY_ROUTES.flatMap(({ code }) => ["/", "/search", ...COUNTRY_CATEGORIES.map((category) => `/search/${category}`)].flatMap((path) => ["en", "ar"].map((language) => ({
    path: `/${code}${path === "/" ? "" : path}${language === "ar" ? "?lang=ar" : ""}`,
    changeFrequency: "daily", priority: path === "/" ? 1 : 0.8,
    alternates: { languages: countryAlternates(SITE_URL, path, language, code).languages },
  })))),
  { path: "/about-us", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact-us", changeFrequency: "monthly", priority: 0.5 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.5 },
  { path: "/career", changeFrequency: "weekly", priority: 0.5 },
  { path: "/pricing-plans", changeFrequency: "weekly", priority: 0.6 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  { path: "/become-a-dealer", changeFrequency: "monthly", priority: 0.6 },
];

const toAbsoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

const mapUrl = (item) => ({
  url: toAbsoluteUrl(item.path),
  ...(item.lastModified && Number.isFinite(Date.parse(item.lastModified))
    ? { lastModified: new Date(item.lastModified) } : {}),
  changeFrequency: item.changeFrequency,
  priority: item.priority,
  ...(item.alternates ? { alternates: item.alternates } : {}),
});

const getDynamicRoutes = async () => {
  const response = await fetch(`${API_BASE_URL}/sitemap/urls`, {
    next: { revalidate },
  });

  if (!response.ok) throw new Error(`Sitemap API failed: ${response.status}`);

  const payload = await response.json();
  const data = payload?.data;

  if (!Array.isArray(data?.listings) || !Array.isArray(data?.sellers)) {
    throw new Error("Invalid sitemap API response");
  }

  return [...data.listings, ...data.sellers];
};

const getRoutes = async () => {
  const dynamicRoutes = await getDynamicRoutes();
  const routes = [...staticRoutes, ...dynamicRoutes];
  return [...new Map(routes.map((item) => [toAbsoluteUrl(item.path), item])).values()];
};

export async function getSitemapUrls() {
  const routes = await getRoutes();
  return Array.from({ length: Math.ceil(routes.length / SITEMAP_SIZE) }, (_, id) =>
    `${SITE_URL}/sitemap${id === 0 ? "" : id + 1}.xml`,
  );
}

export default async function sitemap({ id }) {
  const page = Number(await id);
  if (!Number.isSafeInteger(page) || page < 0) return [];
  const routes = await getRoutes();
  return routes.slice(page * SITEMAP_SIZE, (page + 1) * SITEMAP_SIZE).map(mapUrl);
}

const xml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
})[character]);

export async function sitemapResponse(id) {
  const entries = await sitemap({ id });
  if (!entries.length) return new Response("Not found", { status: 404 });
  const body = entries.map((entry) => {
    const fields = [
      `    <loc>${xml(entry.url)}</loc>`,
      ...(entry.lastModified ? [`    <lastmod>${xml(entry.lastModified.toISOString())}</lastmod>`] : []),
      ...(entry.changeFrequency ? [`    <changefreq>${xml(entry.changeFrequency)}</changefreq>`] : []),
      ...(entry.priority !== undefined ? [`    <priority>${entry.priority}</priority>`] : []),
    ];
    return `  <url>\n${fields.join("\n")}\n  </url>`;
  }).join("\n");
  // XHTML elements disable Chrome's native XML tree viewer. Language alternates
  // are already provided by the pages' SEO metadata; keep this XML sitemap-only.
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
