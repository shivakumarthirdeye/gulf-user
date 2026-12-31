"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/common/CountryLink";
import { getPublicBlogsApi } from "@/modules/blog/api/blogApi";
import {
  DEFAULT_BLOG_COUNTRY,
  getBlogCountryName,
} from "@/modules/blog/blogCountry";
import { useLocation } from "@/context/LocationContext";
import { translateStaticText } from "@/i18n/staticTranslations";
import { isRtlLanguage, normalizeLanguage } from "@/i18n/language";

const BlogSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="aspect-[16/9] bg-slate-200" />
    <div className="space-y-3 p-5">
      <div className="h-3 w-24 rounded bg-slate-200" />
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="h-4 w-full rounded bg-slate-200" />
    </div>
  </div>
);

const getBlogDate = (blog) => {
  const dateValue = blog.publishedAt || blog.createdAt || blog.updatedAt;

  if (!dateValue) return 0;

  const timestamp = new Date(dateValue).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
};

export default function LatestBlogsSection({ language = "en" }) {
  const currentLanguage = normalizeLanguage(language);
  const isArabic = isRtlLanguage(currentLanguage);
  const st = (text) => translateStaticText(currentLanguage, text);

  const { selectedCountry, isDetectingLocation } = useLocation();
  const countryName = getBlogCountryName(selectedCountry);

  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Wait until the visitor's country is known so we don't load the wrong blogs first.
    if (!countryName && isDetectingLocation) return undefined;

    let isActive = true;

    const fetchBlogs = async () => {
      setLoading(true);
      setBlogs([]);

      try {
        const items = await getPublicBlogsApi({
          country: countryName || DEFAULT_BLOG_COUNTRY,
        });

        if (!isActive) return;

        const latestBlogs = (Array.isArray(items) ? items : [])
          .filter((blog) => blog && blog.slug)
          .sort((a, b) => getBlogDate(b) - getBlogDate(a))
          .slice(0, 4);

        setBlogs(latestBlogs);
      } catch (error) {
        console.error("[LatestBlogsSection]", error);

        if (isActive) {
          setBlogs([]);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchBlogs();

    return () => {
      isActive = false;
    };
  }, [countryName, isDetectingLocation]);

  const cards = useMemo(() => blogs.slice(0, 4), [blogs]);

  if (!loading && cards.length === 0) {
    return null;
  }

  return (
    <section
      className="site-container mt-12"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            {st("Latest Updates")}
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            {st("Latest Blogs")}
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            {st(
              "Explore the latest automotive insights, buying guides and vehicle market updates across the GCC."
            )}
          </p>
        </div>

        <Link
          href="/blogs"
          className="inline-flex items-center gap-2 rounded-lg border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-700 hover:text-white"
        >
          {st("View All Blogs")}
          <span aria-hidden="true">{isArabic ? "←" : "→"}</span>
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {loading &&
          Array.from({ length: 4 }).map((_, index) => (
            <BlogSkeleton key={index} />
          ))}

        {!loading &&
          cards.map((blog) => (
            <article
              key={blog._id || blog.id || blog.slug}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:shadow-lg"
            >
              <Link
                href={`/blogs/${blog.slug}`}
                className="block aspect-[16/9] overflow-hidden bg-slate-100"
              >
                {blog.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={blog.coverImage}
                    alt={blog.imageAlt || blog.title || ""}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    {st("No image available")}
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-5">
                {blog.category && (
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                    {blog.category}
                  </p>
                )}

                <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                  <Link
                    href={`/blogs/${blog.slug}`}
                    className="transition hover:text-blue-700"
                  >
                    {blog.title}
                  </Link>
                </h3>

                {blog.summary && (
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                    {blog.summary}
                  </p>
                )}

                <Link
                  href={`/blogs/${blog.slug}`}
                  className="mt-auto inline-block pt-5 text-sm font-bold text-blue-700 hover:underline"
                >
                  {st("Read Article")} →
                </Link>
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}