import { notFound } from "next/navigation";
import { COUNTRY_ROUTES } from "@/utils/countryRouting";

export default async function CountryLayout({ children, params }) {
  const { country } = await params;
  if (!COUNTRY_ROUTES.some(({ code }) => code === country)) notFound();
  return children;
}
