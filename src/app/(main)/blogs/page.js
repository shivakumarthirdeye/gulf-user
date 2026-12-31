import BlogListClient from "@/modules/blog/components/BlogListClient";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { translateStaticText } from "@/i18n/staticTranslations";

export async function generateMetadata() {
  const language = await getServerLanguage();
  const st = (text) => translateStaticText(language, text);

  return {
    title: st("Blogs | GulfInCart"),
    description: st(
      "Explore automotive insights, buying guides, selling tips and vehicle market updates across the GCC."
    ),
  };
}

export default async function BlogsPage() {
  const language = await getServerLanguage();

  return <BlogListClient language={language} />;
}