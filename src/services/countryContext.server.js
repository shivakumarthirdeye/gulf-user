import { headers } from "next/headers";
import { COUNTRY_ROUTES } from "@/utils/countryRouting";

export async function getServerCountry() {
  const code = (await headers()).get("x-gic-country");
  return COUNTRY_ROUTES.find((country) => country.code === code) || null;
}
