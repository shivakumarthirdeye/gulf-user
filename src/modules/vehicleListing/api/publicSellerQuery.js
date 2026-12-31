export const PUBLIC_SELLER_PAGE_SIZE = 20;

export function isInitialPublicSellerQuery({ page, q, categoryGroup, condition, sort }) {
  return page === 1 && !q.trim() && categoryGroup === "all" &&
    condition === "all" && sort === "newest";
}
