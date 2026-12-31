"use client";

import { Car, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import ProfileSidebar from "@/components/profile/ProfileSidebar";
import SignOutConfirmModal from "@/components/common/SignOutConfirmModal";
import { DEALER_DASHBOARD_URL } from "@/config/env";
import { ROUTES } from "@/constants/routes";
import { useLanguage } from "@/context/LanguageContext";
import { getMyAdvertisementsApi } from "@/modules/advertisement/api/advertisementApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import dealerApi from "@/modules/dealer/api/dealerApi";
import { getReceivedLeadsApi, getSentLeadsApi } from "@/modules/leads/api/leadsApi";
import { getMyNotificationsApi } from "@/modules/notifications/api/notificationApi";
import { getSavedVehiclesApi } from "@/modules/savedVehicles/api/savedVehicleApi";
import { getUsableSubscriptionsApi } from "@/modules/subscription/api/userSubscriptionApi";
import { getMyListingsApi } from "@/modules/vehicleListing/api/vehicleListingApi";
import { getPrimaryBulkListingBalance } from "@/modules/vehicleListing/utils/bulkListingBalance";
import ProtectedRoute from "@/routes/ProtectedRoute";

const isApprovedDealerStatus = (status) =>
  ["APPROVED", "ACTIVE"].includes(String(status || "").toUpperCase());

const isPendingDealerStatus = (status) =>
  String(status || "").toUpperCase() === "PENDING_VERIFICATION";

const getListTotal = (value) =>
  Number(
    value?.pagination?.totalItems ??
      value?.totalCount ??
      value?.items?.length ??
      value?.leads?.length ??
      0,
  ) || 0;

const getPlanTone = (planName = "", themeColor = "") => {
  if (themeColor) {
    return {
      className: "",
      style: { background: `linear-gradient(135deg, ${themeColor}, ${themeColor}cc)` },
    };
  }

  const normalized = planName.toLowerCase();

  if (normalized.includes("premium")) {
    return { className: "from-amber-400 via-yellow-500 to-amber-600", style: undefined };
  }

  if (normalized.includes("prestige") || normalized.includes("intermediate")) {
    return { className: "from-[#2454ef] to-[#1f4bd8]", style: undefined };
  }

  if (normalized.includes("pro") || normalized.includes("starter")) {
    return { className: "from-slate-500 via-slate-600 to-slate-700", style: undefined };
  }

  return { className: "from-orange-400 via-orange-500 to-orange-700", style: undefined };
};

const getDealerPlanName = (dealerStatus) => {
  const dealer = dealerStatus?.dealer || {};
  const subscription = dealer.subscription || {};
  const selectedPlan = dealer.selectedPlan || {};

  return (
    subscription.planNameSnapshot ||
    selectedPlan.planNameSnapshot ||
    ""
  );
};

const getDealerPlanColor = (dealerStatus) => {
  const dealer = dealerStatus?.dealer || {};
  const subscription = dealer.subscription || {};
  const selectedPlan = dealer.selectedPlan || {};

  return (
    subscription.themeColor ||
    subscription.plan?.themeColor ||
    selectedPlan.themeColor ||
    dealer.themeColor ||
    ""
  );
};

const isDealerSubscriptionExpired = (dealerStatus) => {
  const subscription = dealerStatus?.dealer?.subscription || {};
  return (
    String(subscription.status || "").toUpperCase() === "EXPIRED" ||
    (subscription.endDate && new Date(subscription.endDate) <= new Date())
  );
};

const ProfileLayoutContent = ({ children }) => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { st } = useLanguage();
  const [dealerStatus, setDealerStatus] = useState(null);
  const [counts, setCounts] = useState({
    advertisements: 0,
    enquiries: 0,
    listings: 0,
    notifications: 0,
    receivedLeads: 0,
    saved: 0,
  });
  const [bulkListingBalance, setBulkListingBalance] = useState(null);
  const [isSignOutConfirmOpen, setIsSignOutConfirmOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadSidebarMeta = async () => {
      const [
        dealerResult,
        advertisementsResult,
        listingsResult,
        notificationsResult,
        savedResult,
        enquiriesResult,
        receivedLeadsResult,
      ] =
        await Promise.allSettled([
          dealerApi.getStatus(),
          getMyAdvertisementsApi({ limit: 1 }),
          getMyListingsApi({ limit: 1 }),
          getMyNotificationsApi({ limit: 1 }),
          getSavedVehiclesApi({ limit: 1 }),
          getSentLeadsApi({ limit: 1 }),
          getReceivedLeadsApi({ limit: 1 }),
        ]);

      if (!isActive) return;

      if (dealerResult.status === "fulfilled") {
        const nextDealerStatus = dealerResult.value || null;
        setDealerStatus(nextDealerStatus);

        const dealerStatusValue = String(nextDealerStatus?.status || "").toUpperCase();
        const hasVerifiedDealerProfile = Boolean(nextDealerStatus?.dealer) &&
          isApprovedDealerStatus(dealerStatusValue);

        if (hasVerifiedDealerProfile) {
          try {
            const subscriptions = await getUsableSubscriptionsApi("BULK_LISTING");
            if (isActive) {
              setBulkListingBalance(getPrimaryBulkListingBalance(subscriptions));
            }
          } catch {
            if (isActive) setBulkListingBalance(null);
          }
        } else {
          setBulkListingBalance(null);
        }
      }

      setCounts({
        advertisements:
          advertisementsResult.status === "fulfilled"
            ? getListTotal(advertisementsResult.value)
            : 0,
        listings:
          listingsResult.status === "fulfilled"
            ? getListTotal(listingsResult.value)
            : 0,
        notifications:
          notificationsResult.status === "fulfilled"
            ? notificationsResult.value?.unreadCount || 0
            : 0,
        saved:
          savedResult.status === "fulfilled"
            ? getListTotal(savedResult.value)
            : 0,
        enquiries:
          enquiriesResult.status === "fulfilled"
            ? getListTotal(enquiriesResult.value)
            : 0,
        receivedLeads:
          receivedLeadsResult.status === "fulfilled"
            ? getListTotal(receivedLeadsResult.value)
            : 0,
      });
    };

    loadSidebarMeta();

    return () => {
      isActive = false;
    };
  }, []);

  const dealerPlanName = getDealerPlanName(dealerStatus);
  const dealerPlanColor = getDealerPlanColor(dealerStatus);
  const hasDealerProfile = Boolean(
    dealerStatus?.dealer ||
      user?.dealer ||
      user?.dealerProfile?.dealer ||
      user?.dealerProfile?.businessName,
  );
  const hasDealerDashboardAccess =
    isApprovedDealerStatus(dealerStatus?.status) && hasDealerProfile;
  const hasPendingDealerApproval =
    isPendingDealerStatus(dealerStatus?.status) && hasDealerProfile;
  const shouldShowDealerAccessPrompt =
    hasDealerDashboardAccess || hasPendingDealerApproval;
  const dealerPlanTone = getPlanTone(dealerPlanName, dealerPlanColor);
  const dealerSubscriptionExpired = isDealerSubscriptionExpired(dealerStatus);

  const handleConfirmLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      setIsSignOutConfirmOpen(false);
      router.replace(ROUTES.HOME);
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb]">
      <div className="mx-auto flex w-[min(calc(100%-24px),1440px)] flex-col gap-4 py-4 sm:w-[min(calc(100%-48px),1440px)] sm:gap-5 sm:py-6 lg:flex-row lg:gap-[30px]">
        <ProfileSidebar
          activeCount={counts.advertisements}
          enquiryCount={counts.enquiries}
          isDealerAccount={hasDealerDashboardAccess}
          listingCount={counts.listings}
          notificationCount={counts.notifications}
          receivedLeadCount={counts.receivedLeads}
          savedCount={counts.saved}
          bulkListingBalance={hasDealerDashboardAccess ? bulkListingBalance : null}
          showDealerCta={!shouldShowDealerAccessPrompt}
          showSellingTools={dealerSubscriptionExpired}
          user={user}
          onLogout={() => setIsSignOutConfirmOpen(true)}
          topContent={
            shouldShowDealerAccessPrompt ? (
              hasDealerDashboardAccess ? (
                <a
                  href={DEALER_DASHBOARD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex h-12 w-full items-center gap-2.5 rounded-xl bg-gradient-to-r ${
                    dealerSubscriptionExpired
                      ? "from-red-600 to-red-800"
                      : dealerPlanTone.className
                  } px-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/15`}
                  style={dealerSubscriptionExpired ? undefined : dealerPlanTone.style}
                >
                  <Car size={20} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate whitespace-nowrap">
                    {dealerSubscriptionExpired ? st("Dealer Plan Expired") : st("Dealer Dashboard")}
                  </span>
                  <ExternalLink size={15} className="shrink-0" />
                </a>
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                  {st("Dealer approval pending")}
                </div>
              )
            ) : null
          }
        />

        <main className="min-w-0 flex-1 pb-4 sm:pb-0">{children}</main>
      </div>

      <SignOutConfirmModal
        isOpen={isSignOutConfirmOpen}
        isSigningOut={isSigningOut}
        onClose={() => {
          if (!isSigningOut) setIsSignOutConfirmOpen(false);
        }}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
};

export default function ProfileLayout({ children }) {
  return (
    <ProtectedRoute>
      <ProfileLayoutContent>{children}</ProfileLayoutContent>
    </ProtectedRoute>
  );
}
