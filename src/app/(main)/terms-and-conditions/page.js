import LegalDocumentPage from "@/modules/legal/LegalDocumentPage";
import { termsAndConditionsContent } from "@/modules/legal/legalContent";
import { getServerTranslator } from "@/i18n/serverLanguage";

export async function generateMetadata() {
  const st = await getServerTranslator();
  return { title: st("Terms & Conditions | GulfInCart") };
}

export default function TermsAndConditionsPage() {
  return <LegalDocumentPage document={termsAndConditionsContent} />;
}
