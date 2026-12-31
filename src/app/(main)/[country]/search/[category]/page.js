import { notFound } from "next/navigation";
import SearchPage, { generateMetadata as searchMetadata } from "../../../search/page";
import { COUNTRY_CATEGORIES } from "@/utils/countryRouting";

async function validate(props) {
  const { category } = await props.params;
  if (!COUNTRY_CATEGORIES.includes(category)) notFound();
}

export async function generateMetadata(props) {
  await validate(props);
  return searchMetadata(props);
}

export default async function CountryCategoryPage(props) {
  await validate(props);
  return SearchPage(props);
}
