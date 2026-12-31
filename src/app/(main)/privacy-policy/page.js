import LegalDocumentPage from "@/modules/legal/LegalDocumentPage";
import { privacyPolicyContent } from "@/modules/legal/legalContent";
import { getServerTranslator } from "@/i18n/serverLanguage";

export async function generateMetadata() {
  const st = await getServerTranslator();
  return { title: st("Privacy Policy | GulfInCart") };
}

export default function PrivacyPolicyPage() {
  return <LegalDocumentPage document={privacyPolicyContent} />;
}
