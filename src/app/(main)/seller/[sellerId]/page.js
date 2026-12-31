import { getServerTranslator, getServerLanguage } from "@/i18n/serverLanguage";
import { sellerMetadata, sellerSchema, serializeSchema } from "@/modules/seo/metadata";
import SellerDetailPage from "./SellerDetailPage";
import { SITE_URL } from "@/config/env";
import { getPublicSeoSettingServer } from "@/modules/seo/api/seoApi.server";
import { getInitialPublicSeller } from "@/modules/vehicleListing/api/publicSeller.server";
import { notFound, permanentRedirect } from "next/navigation";
import { buildSellerPath } from "@/utils/seoSlug";
import { cleanCanonicalUrl } from "@/utils/countryRouting";

const FALLBACK_TITLE = "Dealer Profile – GulfInCart";
const FALLBACK_DESCRIPTION =
  "Browse verified dealer and seller profiles on GulfInCart, the Gulf region's trusted vehicle marketplace.";

async function getSellerProfile(sellerId, language) {
  const { status, ok, data } = await getInitialPublicSeller(sellerId, language);
  if (status === 404 || status === 400) notFound();
  if (!ok) throw new Error(`Seller lookup failed (${status})`);
  if (!data?.seller) throw new Error("Seller lookup returned no profile");
  return data;
}

export async function generateMetadata({ params }) {
  const [st, language, { sellerId }] = await Promise.all([getServerTranslator(), getServerLanguage(), params]);
  const [{ seller }, seo] = await Promise.all([
    getSellerProfile(sellerId, language),
    getPublicSeoSettingServer("dealerProfile"),
  ]);

  const sellerName = seller?.name;
  const metadata = sellerMetadata(seller, language);
  const sellerDescription = metadata.description;
  const title = sellerName
    ? metadata.title
    : seo?.metaTitle || st(FALLBACK_TITLE);
  const description =
    sellerDescription || seo?.metaDescription || st(FALLBACK_DESCRIPTION);
  const canonicalPath = seller?.canonicalPath || buildSellerPath(seller);

  return {
    title,
    description,
    keywords: seo?.keywords || undefined,
    alternates: { canonical: cleanCanonicalUrl(SITE_URL, canonicalPath || `/seller/${sellerId}`) },
  };
}

export default async function SellerProfileServerPage({ params }) {
  const [{ sellerId }, language] = await Promise.all([params, getServerLanguage()]);
  const profile = await getSellerProfile(sellerId, language);
  const { seller } = profile;

  const canonicalPath = seller?.canonicalPath || buildSellerPath(seller);

  if (canonicalPath && canonicalPath !== `/seller/${sellerId}`) {
    permanentRedirect(canonicalPath);
  }

  const jsonLd = sellerSchema(seller, SITE_URL, canonicalPath || `/seller/${sellerId}`, language);

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }}
        />
      ) : null}
      <SellerDetailPage initialData={profile} initialLanguage={language} />
    </>
  );
}
