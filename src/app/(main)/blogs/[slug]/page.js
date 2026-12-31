
import { notFound } from "next/navigation";

import Link from "@/components/common/CountryLink";
import { getPublicBlogServer } from "@/modules/blog/api/blogApi.server";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { translateStaticText } from "@/i18n/staticTranslations";
import { isRtlLanguage, normalizeLanguage } from "@/i18n/language";

const formatDate = (value, language) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString(
    language === "ar" ? "ar-AE" : "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
};

// SEO is selected strictly from the language-specific admin fields.
// No automatic translation and no cross-language fallback.
const getBlogMeta = (blog, language) => {
  const cleanValue = (value) => {
    const result = String(value || "").trim();
    return result || undefined;
  };

  if (language === "ar") {
    return {
      title: cleanValue(blog.metaTitleAr),
      description: cleanValue(blog.metaDescriptionAr),
    };
  }

  return {
    title: cleanValue(blog.metaTitleEn ?? blog.metaTitle),
    description: cleanValue(
      blog.metaDescriptionEn ?? blog.metaDescription
    ),
  };
};

export async function generateMetadata({ params }) {
  const { slug } = await params;

  const language = normalizeLanguage(await getServerLanguage());

  const blog = await getPublicBlogServer(slug, language);

  const st = (text) => translateStaticText(language, text);

  if (!blog) {
    return {
      title: st("Article not found") + " | GulfInCart",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const { title, description } = getBlogMeta(blog, language);

  const index = blog.robots === "index,follow";

  return {
    // If the selected language's admin SEO field is empty,
    // Next.js will not receive an English fallback.
    title: title ? `${title} | GulfInCart` : undefined,

    description,

    alternates: blog.canonicalUrl
      ? {
          canonical: blog.canonicalUrl,
        }
      : undefined,

    robots: {
      index,
      follow: true,
    },

    openGraph: {
      type: "article",
      title,
      description,
      locale: language === "ar" ? "ar_AR" : "en_US",

      url: blog.canonicalUrl || undefined,

      images: blog.coverImage
        ? [
            {
              url: blog.coverImage,
              alt: blog.imageAlt || blog.title,
            },
          ]
        : undefined,

      publishedTime: blog.publishedAt || undefined,
      modifiedTime: blog.updatedAt || undefined,
      authors: blog.author ? [blog.author] : undefined,
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: blog.coverImage ? [blog.coverImage] : undefined,
    },
  };
}

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;

  const language = normalizeLanguage(await getServerLanguage());
  const isArabic = isRtlLanguage(language);

  const st = (text) => translateStaticText(language, text);

  const blog = await getPublicBlogServer(slug, language);

  if (!blog) {
    notFound();
  }

  const { title: metaTitle, description: metaDescription } =
    getBlogMeta(blog, language);

  const structuredData = blog.structuredData
    ? {
        ...blog.structuredData,
        ...(metaTitle ? { headline: metaTitle } : {}),
        ...(metaDescription ? { description: metaDescription } : {}),
        inLanguage: language,
      }
    : null;

  return (
    <main
      className="site-container py-6 sm:py-8"
      dir={isArabic ? "rtl" : "ltr"}
      lang={language}
    >
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(
              /</g,
              "\\u003c"
            ),
          }}
        />
      )}

      <nav
        aria-label={st("Breadcrumb")}
        className="text-sm text-slate-600"
      >
        <Link href="/" className="hover:text-slate-900">
          {st("Home")}
        </Link>

        <span className="mx-1.5">›</span>

        <Link href="/blogs" className="hover:text-slate-900">
          {st("Blogs")}
        </Link>

        <span className="mx-1.5">›</span>

        <span>{blog.title}</span>
      </nav>

      <article className="mx-auto mt-6 max-w-4xl">
        {blog.coverImage && (
          <img
            src={blog.coverImage}
            alt={blog.imageAlt || blog.title}
            className="mb-6 w-full rounded-xl object-cover"
          />
        )}

        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
          {blog.category && (
            <span>{blog.category}</span>
          )}

          {blog.publishedAt && (
            <time dateTime={blog.publishedAt}>
              {formatDate(blog.publishedAt, language)}
            </time>
          )}

          {blog.author && (
            <span>{blog.author}</span>
          )}
        </div>

        <h1 className="mb-6 text-3xl font-bold text-slate-900">
          {blog.title}
        </h1>

        {blog.summary && (
          <p className="mb-8 text-lg leading-8 text-slate-600">
            {blog.summary}
          </p>
        )}

        <div
          className="blog-content"
          dangerouslySetInnerHTML={{
            __html: blog.content || "",
          }}
        />
      </article>
    </main>
  );
}
