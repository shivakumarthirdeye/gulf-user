import { cookies, headers } from "next/headers";
import { LANGUAGE_COOKIE_NAME, normalizeLanguage } from "./language.js";
import { translateStaticText } from "./staticTranslations.js";

export async function getServerLanguage() {
  const routeLanguage = (await headers()).get("x-gic-language");
  if (routeLanguage) return normalizeLanguage(routeLanguage);
  const cookieStore = await cookies();
  return normalizeLanguage(cookieStore.get(LANGUAGE_COOKIE_NAME)?.value);
}

export async function getServerTranslator() {
  const language = await getServerLanguage();
  return (text) => translateStaticText(language, text);
}
