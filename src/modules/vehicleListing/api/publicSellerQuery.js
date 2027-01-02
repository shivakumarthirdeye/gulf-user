export const PUBLIC_SELLER_PAGE_SIZE = 20;

// The server-rendered payload has no country, so a page with a selected country
// always refetches to get that country's office and cars.
export function isInitialPublicSellerQuery({ page, q, categoryGroup, condition, sort, country }) {
  return page === 1 && !q.trim() && categoryGroup === "all" &&
    condition === "all" && sort === "newest" && !country;
}
