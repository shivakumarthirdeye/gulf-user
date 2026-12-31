const isPastDate = (value) => {
  if (!value) return false;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  return date <= new Date();
};

const toNumberOrNull = (value) => {
  if (value === null || value === undefined) return null;

  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
};

const formatCount = (value) => (value === null ? "Unlimited" : value);

export const getActiveBulkListingBalances = (subscriptions = []) => {
  if (!Array.isArray(subscriptions)) return [];

  return subscriptions
    .filter((subscription) => {
      const quota = subscription?.bulkQuota || {};
      const expiresAt = quota.expiresAt || subscription?.expiresAt;
      const remaining = toNumberOrNull(
        quota.remainingListings ?? subscription?.activeListingCountSnapshot,
      );

      return (
        subscription &&
        !subscription.isAddOn &&
        String(subscription.status || "").toUpperCase() === "ACTIVE" &&
        !isPastDate(expiresAt) &&
        (remaining === null || remaining > 0)
      );
    })
    .map((subscription) => {
      const quota = subscription.bulkQuota || {};
      const maxListings = toNumberOrNull(
        quota.maxListings ?? subscription.activeListingCountSnapshot,
      );
      const remainingListings = toNumberOrNull(
        quota.remainingListings ?? subscription.activeListingCountSnapshot,
      );
      const usedListings = toNumberOrNull(
        quota.usedListings ?? subscription.listingsUsed,
      ) ?? 0;
      const reservedListings = toNumberOrNull(
        quota.reservedListings ??
          (toNumberOrNull(quota.draftCount) ?? 0) +
            (toNumberOrNull(quota.pendingReviewCount) ?? 0),
      ) ?? 0;

      return {
        id: subscription._id,
        planName: subscription.planNameSnapshot || "Bulk Listing Plan",
        maxListings,
        remainingListings,
        usedListings,
        reservedListings,
        expiresAt: quota.expiresAt || subscription.expiresAt || null,
      };
    });
};

export const getPrimaryBulkListingBalance = (subscriptions = []) =>
  getActiveBulkListingBalances(subscriptions)[0] || null;

export const getBulkListingBalanceLabel = (balance) => {
  if (!balance) return "";

  return `${formatCount(balance.remainingListings)} left`;
};

export const getBulkListingBalanceHref = (balance) =>
  balance?.id
    ? `/bulk-listing/all-listings?subscriptionId=${balance.id}`
    : "/profile/my-listings";

export const formatBulkListingCount = formatCount;
