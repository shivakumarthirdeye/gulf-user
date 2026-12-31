"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Car, Layers3, Loader2, Search } from "lucide-react";

import {
  getMyListingsApi,
  deleteDraftListingApi,
  toggleListingSoldApi,
} from "@/modules/vehicleListing/api/vehicleListingApi";
import { getUsableSubscriptionsApi } from "@/modules/subscription/api/userSubscriptionApi";
import { useToast } from "@/context/ToastContext";
import { LISTING_TABS } from "@/modules/vehicleListing/listings.constants";
import ListingsTabs from "@/modules/vehicleListing/components/ListingsTabs";
import ListingsTable from "@/modules/vehicleListing/components/ListingsTable";
import ListingsPagination from "@/modules/vehicleListing/components/ListingsPagination";
import { getActiveBulkListingBalances } from "@/modules/vehicleListing/utils/bulkListingBalance";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";

const INITIAL_PAGINATION = { page: 1, limit: 10, totalItems: 0, totalPages: 0 };

const formatDate = (value) => {
  if (!value) return "";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const isListingExpired = (listing) => {
  if (String(listing?.status || "").toUpperCase() === "EXPIRED") return true;

  const expiresAt = listing?.expiresAt ? new Date(listing.expiresAt) : null;
  return Boolean(expiresAt && Number.isFinite(expiresAt.getTime()) && expiresAt <= new Date());
};

const canListingBeMarkedSold = (listing) =>
  !listing?.isSold &&
  !isListingExpired(listing) &&
  ["APPROVED", "PUBLISHED"].includes(String(listing?.status || "").toUpperCase());

const getBulkValidityLabel = (subscription) => {
  const quota = subscription.bulkQuota || {};

  if (quota.expiresAt) {
    return `Valid until ${formatDate(quota.expiresAt)}`;
  }

  if (quota.isAwaitingFirstApproval) {
    return "Validity starts after first admin approval";
  }

  return "Active bulk package";
};

const BulkQuotaReminder = ({ subscriptions }) => {
  if (!subscriptions.length) return null;

  return (
    <section className="grid gap-3">
      {subscriptions.map((subscription) => {
        const quota = subscription.bulkQuota || {};
        const remaining =
          quota.remainingListings ?? subscription.activeListingCountSnapshot ?? "Unlimited";
        const maxListings = quota.maxListings ?? subscription.activeListingCountSnapshot ?? "Unlimited";
        const usedListings = quota.usedListings ?? subscription.listingsUsed ?? 0;
        const draftCount = quota.draftCount ?? 0;
        const pendingCount = quota.pendingReviewCount ?? 0;

        return (
          <article
            key={subscription._id}
            className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 shadow-sm sm:p-5"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
                  <Layers3 size={21} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-950">
                    {remaining} bulk listing slot{remaining === 1 ? "" : "s"} available
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-600">
                    {subscription.planNameSnapshot || "Bulk Listing Plan"} lets you add more vehicles
                    before the package expires.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
                    <span className="rounded-full bg-white px-3 py-1">
                      {usedListings}/{maxListings} approved used
                    </span>
                    <span className="rounded-full bg-white px-3 py-1">
                      {pendingCount} pending
                    </span>
                    <span className="rounded-full bg-white px-3 py-1">
                      {draftCount} draft
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1">
                      <CalendarDays size={13} />
                      {getBulkValidityLabel(subscription)}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                href={`/bulk-listing/all-listings?subscriptionId=${subscription._id}`}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-black text-white shadow-sm transition hover:bg-blue-700"
              >
                Continue Bulk Listing
                <ArrowRight size={17} />
              </Link>
            </div>
          </article>
        );
      })}
    </section>
  );
};

const MyListingsContent = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [statusCounts, setStatusCounts] = useState({});
  const [bulkSubscriptions, setBulkSubscriptions] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [soldTarget, setSoldTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMarkingSold, setIsMarkingSold] = useState(false);

  const loadListings = async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const selectedTab = LISTING_TABS.find((tab) => tab.key === activeTab);

      const result = await getMyListingsApi({
        status: selectedTab?.status,
        search: search || undefined,
        page,
        limit: 10,
      });

      setListings(result.items || []);
      setPagination(result.pagination || INITIAL_PAGINATION);
    } catch (error) {
      setLoadError(error.response?.data?.message || "Unable to load your listings");
      setListings([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadStatusCounts = async () => {
    try {
      const results = await Promise.all(
        LISTING_TABS.map((tab) =>
          getMyListingsApi({ status: tab.status, limit: 1 }).then((data) => ({
            key: tab.key,
            count: data.pagination?.totalItems || 0,
          }))
        )
      );

      const counts = {};
      results.forEach((result) => {
        counts[result.key] = result.count;
      });

      setStatusCounts(counts);
    } catch {
      // Non-critical — badges just won't show counts if this fails.
    }
  };

  const loadBulkSubscriptions = async () => {
    try {
      const subscriptions = await getUsableSubscriptionsApi("BULK_LISTING");
      const activeBalanceIds = new Set(
        getActiveBulkListingBalances(subscriptions).map((balance) => balance.id)
      );
      setBulkSubscriptions(
        (subscriptions || []).filter(
          (subscription) =>
            activeBalanceIds.has(subscription._id)
        )
      );
    } catch {
      setBulkSubscriptions([]);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [activeTab, search]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadListings();
    loadStatusCounts();
    loadBulkSubscriptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadListings();
    }, 450);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);

    try {
      await deleteDraftListingApi(deleteTarget._id);
      showToast("Draft deleted", "success");
      setDeleteTarget(null);
      await loadListings();
      await loadStatusCounts();
      await loadBulkSubscriptions();
    } catch (error) {
      showToast(error.response?.data?.message || "Unable to delete draft", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmSold = async () => {
    if (!soldTarget) return;

    if (!canListingBeMarkedSold(soldTarget)) {
      showToast("Only approved listings can be marked as sold", "error");
      setSoldTarget(null);
      return;
    }

    try {
      setIsMarkingSold(true);
      await toggleListingSoldApi(soldTarget._id);
      showToast("Listing marked as sold", "success");
      setSoldTarget(null);
      await loadListings();
      await loadStatusCounts();
    } catch (error) {
      showToast(error.response?.data?.message || "Unable to update listing", "error");
    } finally {
      setIsMarkingSold(false);
    }
  };

  const handleRowClick = (listing) => {
    // Quick-view modal wiring comes in the next step.
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-950 sm:text-3xl">My Listings</h1>
        <p className="mt-1.5 text-sm font-medium text-slate-500 sm:mt-2 sm:text-base">
          Manage your vehicle listings, including drafts in progress.
        </p>
      </div>

      <ListingsTabs activeTab={activeTab} onChange={setActiveTab} statusCounts={statusCounts} />

      <BulkQuotaReminder subscriptions={bulkSubscriptions} />

      <div className="relative w-full sm:max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, brand, model..."
          className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-400 sm:h-10"
        />
      </div>

      {isLoading && (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="animate-spin text-slate-400" />
        </div>
      )}

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {!isLoading && !loadError && listings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center sm:p-12">
          <Car size={30} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-600">No listings found in this tab.</p>
        </div>
      )}

      {!isLoading && !loadError && listings.length > 0 && (
        <>
          <ListingsTable
            tab={activeTab}
            vehicles={listings}
            onDelete={setDeleteTarget}
            onToggleSold={setSoldTarget}
            onRowClick={handleRowClick}
            onPriceUpdated={loadListings}
          />

          <ListingsPagination
            page={pagination.page}
            limit={pagination.limit}
            totalItems={pagination.totalItems}
            onPageChange={setPage}
          />
        </>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-3 py-4 sm:px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Delete this listing?</h3>
            <p className="mt-2 text-sm text-slate-500">
              &quot;{deleteTarget.vehicleInfo?.title || "This listing"}&quot; will be permanently deleted.
              {deleteTarget.status === "PUBLISHED" && (
                <span className="mt-1 block font-medium text-amber-600">
                  Note: this listing&apos;s plan slot will not be refunded since it was already published.
                </span>
              )}
            </p>

            <div className="mt-5 flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting && <Loader2 size={14} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {soldTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-3 py-4 sm:px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Mark as sold?</h3>
            <p className="mt-2 text-sm text-slate-500">
              &quot;{soldTarget.vehicleInfo?.title || "This listing"}&quot; will be shown as sold everywhere.
              Listing duration and date-limit information will no longer be shown for it.
            </p>

            <div className="mt-5 flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setSoldTarget(null)}
                disabled={isMarkingSold}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSold}
                disabled={isMarkingSold}
                className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isMarkingSold && <Loader2 size={14} className="animate-spin" />}
                Mark as Sold
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProfileMyListingsPage() {
  return (
    <ApprovedDealerRedirectGuard allowExpiredDealerAccess dealerPath="/vehicles">
      <MyListingsContent />
    </ApprovedDealerRedirectGuard>
  );
}
