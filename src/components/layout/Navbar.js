"use client";

import { useCountryRouter } from "@/hooks/useCountryRouter";
import LocalizedText from "@/components/i18n/LocalizedText";


import {
  Bell,
  Building2,
  Car,
  ChevronRight,
  GitCompareArrows,
  Heart,
  Layers3,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  MessageSquare,
  Shield,
  User,
  UserCheck,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "@/components/common/CountryLink";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/constants/routes";
import LanguageSelector from "@/components/layout/LanguageSelector";
import SignOutConfirmModal from "@/components/common/SignOutConfirmModal";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import { getMyAdvertisementsApi } from "@/modules/advertisement/api/advertisementApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { getCatalogMegaMenuApi } from "@/modules/catalog/api/catalogApi";
import { dealerApi } from "@/modules/dealer/api/dealerApi";
import { getReceivedLeadsApi, getSentLeadsApi } from "@/modules/leads/api/leadsApi";
import { getMyNotificationsApi } from "@/modules/notifications/api/notificationApi";
import { getSavedVehiclesApi } from "@/modules/savedVehicles/api/savedVehicleApi";
import { getUsableSubscriptionsApi } from "@/modules/subscription/api/userSubscriptionApi";
import BulkListingBalanceCard from "@/modules/vehicleListing/components/BulkListingBalanceCard";
import { getMyListingsApi } from "@/modules/vehicleListing/api/vehicleListingApi";
import { buildCategorySearchHref, resolveSearchCategoryKey } from "@/modules/search/search.config";
import {
  getBulkListingBalanceLabel,
  getPrimaryBulkListingBalance,
} from "@/modules/vehicleListing/utils/bulkListingBalance";
import { FaCaretDown, FaRegUserCircle } from "react-icons/fa";

const createSearchHref = (params) => {
  const categoryKey = resolveSearchCategoryKey(params.category);
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value && key !== "category") {
      query.set(key, String(value));
    }
  });

  return categoryKey
    ? buildCategorySearchHref(categoryKey, Object.fromEntries(query.entries()))
    : `${ROUTES.SEARCH}?${query.toString()}`;
};

const safeSearchHref = (href, fallback = ROUTES.SEARCH) => {
  if (typeof href !== "string" || !href.trim()) {
    return fallback;
  }

  try {
    const url = new URL(href, "http://gulfincart.local");

    if (url.origin !== "http://gulfincart.local") {
      return fallback;
    }

    const categoryKey = resolveSearchCategoryKey(url.searchParams.get("category"));

    if (categoryKey) {
      const tab = url.searchParams.get("tab") || undefined;
      url.searchParams.delete("category");
      url.searchParams.delete("tab");

      return buildCategorySearchHref(
        categoryKey,
        Object.fromEntries([
          ...url.searchParams.entries(),
          ...(tab ? [["tab", tab]] : []),
        ]),
      );
    }

    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
};

const emptySellerState = {
  bulkListingBalance: null,
  hasDealerProfile: false,
  dealerStatus: "",
  counts: {
    advertisements: 0,
    enquiries: 0,
    listings: 0,
    notifications: 0,
    receivedLeads: 0,
    saved: 0,
  },
};

const isApprovedDealerStatus = (status) =>
  ["APPROVED", "ACTIVE"].includes(String(status || "").toUpperCase());

const getListTotal = (value) =>
  Number(
    value?.pagination?.totalItems ??
      value?.totalCount ??
      value?.items?.length ??
      value?.leads?.length ??
      0,
  ) || 0;

const normalizeCatalogGroups = (groups) => {
  if (!Array.isArray(groups)) {
    return [];
  }

  const validGroups = groups
    .map((group) => {
      if (!group?.key || !group?.label) {
        return null;
      }

      const viewAllHref = safeSearchHref(
        group.viewAllHref,
        createSearchHref({ category: group.key }),
      );

      const tabs = Array.isArray(group.tabs)
        ? group.tabs
            .map((tab) => {
              if (!tab?.key || !tab?.label) {
                return null;
              }

              const tabHref = safeSearchHref(tab.viewAllHref, viewAllHref);
              const items = Array.isArray(tab.items)
                ? tab.items
                    .map((item) => {
                      if (!item?.id || !item?.label) {
                        return null;
                      }

                      return {
                        ...item,
                        href: safeSearchHref(item.href, tabHref),
                      };
                    })
                    .filter(Boolean)
                : [];

              return {
                ...tab,
                viewAllHref: tabHref,
                items,
              };
            })
            .filter(Boolean)
        : [];

      return {
        ...group,
        viewAllHref,
        tabs,
      };
    })
    .filter(Boolean);

  return validGroups;
};

const profileActivityLinks = [
  {
    label: "Saved Vehicles",
    href: ROUTES.SAVED,
    icon: Heart,
    countKey: "saved",
  },
  {
    label: "Notifications",
    href: ROUTES.NOTIFICATIONS,
    icon: Bell,
    countKey: "notifications",
  },
  {
    label: "Enquiry History",
    href: ROUTES.MY_ENQUIRIES,
    icon: MessageSquare,
    countKey: "enquiries",
  },
];

const profilePreferenceLinks = [
  {
    label: "Privacy Policy",
    href: ROUTES.PRIVACY_POLICY,
    icon: Shield,
  },
  {
    label: "Security",
    href: ROUTES.SECURITY,
    icon: Lock,
  },
  {
    label: "Contact Support",
    href: "/contact-us",
    icon: Mail,
  },
];

const getColumnsClass = (count = 0, preferredColumnCount) => {
  if (count > 12 || preferredColumnCount >= 3) {
    return "lg:grid-cols-3";
  }

  if (count > 5) {
    return "lg:grid-cols-3";
  }

  if (preferredColumnCount === 1) {
    return "lg:grid-cols-1";
  }

  if (count > 3 || preferredColumnCount === 2) {
    return "lg:grid-cols-2";
  }

  return "lg:grid-cols-1";
};

const getSingleLineMenuTextClass = (label = "") => {
  const length = String(label || "").length;

  if (length > 34) {
    return "text-[11.2px]";
  }

  if (length > 26) {
    return "text-[12px]";
  }

  return "text-[13.2px]";
};

const getDefaultTab = (group) => group?.tabs?.[0] || null;

const MEGA_MENU_MAX_WIDTH = 1180;
const MEGA_MENU_VIEWPORT_GUTTER = 16;

const createOptions = [
  {
    key: "individual",
    title: "Individual Listing",
    description:
      "List one vehicle at a time with detailed information, photos and pricing.",
    caption: "Best for selling a single vehicle",
    icon: Car,
    iconClass: "bg-[#dfe7ff] text-[#2454ef]",
  },
  {
    key: "bulk",
    title: "Bulk Listing",
    description:
      "Add multiple vehicles together and manage your inventory faster.",
    caption: "Best for dealers with multiple vehicles",
    icon: Layers3,
    iconClass: "bg-[#dfe7ff] text-[#2454ef]",
  },
  {
    key: "dealer",
    title: "Create your Dealer Page",
    description:
      "Showcase your dealership, inventory, contact details and brand on GulfInCart.",
    icon: Building2,
    iconClass: "bg-[#dfe7ff] text-[#2454ef]",
  },
  {
    key: "advertisement",
    title: "Place an Advertisement",
    description:
      "Promote your business with premium advertising placements across GulfInCart.",
    icon: Megaphone,
    iconClass: "bg-[#dfe7ff] text-[#2454ef]",
  },
];

const CreateOptionsModal = ({ onClose, onSelect }) => (
  <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-slate-950/45 px-3 py-4 backdrop-blur-[1px] sm:px-4">
    <button
      type="button"
      aria-label="Close create options"
      onClick={onClose}
      className="absolute inset-0 cursor-default"
    />

    <div
      className="relative max-h-[calc(100dvh-30px)] w-full max-w-[716px] overflow-y-auto rounded-[14px] bg-white px-5 py-6 shadow-[0_24px_80px_rgba(15,23,42,0.24)] sm:px-16 sm:py-9"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-options-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#dfe6f1] bg-[#f8fafc] text-[#64748b] transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
      >
        <X size={18} strokeWidth={2} />
      </button>

      <div className="pr-10">
        <h2
          id="create-options-title"
          className="text-[16px] font-black leading-5 text-[#101828] sm:text-[17px]"
        ><LocalizedText>{"What would you like to create?"}</LocalizedText></h2>
        <p className="mt-0.5 text-[13px] font-medium leading-5 text-[#5f6f8a] sm:text-[14px]"><LocalizedText>{"Choose an option to get started"}</LocalizedText></p>
      </div>

      <div className="mt-9 grid gap-5 sm:grid-cols-2">
        {createOptions.slice(0, 2).map((option) => {
          const Icon = option.icon;

          return (
            <button
              key={option.key}
              type="button"
              onClick={() => onSelect(option.key)}
              className="group min-h-[176px] rounded-[12px] bg-[#f6f8fb] px-3 py-4 text-start transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-[0_16px_34px_rgba(36,84,239,0.14)] focus:outline-none focus:ring-2 focus:ring-blue-200 sm:px-4"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-[9px] transition group-hover:scale-105 ${option.iconClass}`}
              >
                <Icon size={20} strokeWidth={2.5} />
              </span>

              <span className="mt-6 block text-[15px] font-black leading-5 text-[#172033]">
                <LocalizedText>{option.title}</LocalizedText>
              </span>
              <span className="mt-1.5 block text-[13px] font-semibold leading-[20px] text-[#5c6c87]">
                <LocalizedText>{option.description}</LocalizedText>
              </span>
              <span className="mt-3 block text-[11px] font-bold leading-4 text-[#0047ff]">
                <LocalizedText>{option.caption}</LocalizedText>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <h3 className="text-[17px] font-black leading-5 text-[#101828]"><LocalizedText>{"Other Services"}</LocalizedText></h3>
        <p className="mt-1 text-[13px] font-medium leading-5 text-[#667797] sm:text-[14px]"><LocalizedText>{"Grow your presence and reach more buyers on GulfInCart"}</LocalizedText></p>

        <div className="mt-6 space-y-5">
          {createOptions.slice(2).map((option) => {
            const Icon = option.icon;

            return (
              <button
                key={option.key}
                type="button"
                onClick={() => onSelect(option.key)}
                className="group flex min-h-[76px] w-full items-center gap-3 rounded-[12px] bg-[#f6f8fb] px-4 text-start transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-[0_14px_30px_rgba(36,84,239,0.12)] focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] transition group-hover:scale-105 ${option.iconClass}`}
                >
                  <Icon size={20} strokeWidth={2.5} />
                </span>

                <span className="min-w-0">
                  <span className="block text-[15px] font-black leading-5 text-[#172033]">
                    <LocalizedText>{option.title}</LocalizedText>
                  </span>
                  <span className="mt-1 block text-[13px] font-semibold leading-[20px] text-[#5c6c87]">
                    <LocalizedText>{option.description}</LocalizedText>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  </div>
);

const Navbar = () => {
  const router = useCountryRouter();
  const pathname = usePathname();

  const { language, st, t } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const { openLocationModal, selectedCity, selectedCountry } = useLocation();

  const isDealerLandingPage = pathname === "/become-a-dealer";
  const isProfilePage = pathname?.startsWith("/profile");
  const isSimpleHeaderPage =
    isDealerLandingPage || pathname === "/faq" || isProfilePage;

  const [catalogGroups, setCatalogGroups] = useState([]);
  const [activeGroupKey, setActiveGroupKey] = useState("");
  const [activeTabKey, setActiveTabKey] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openMobileGroupKey, setOpenMobileGroupKey] = useState("");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCreateOptionsOpen, setIsCreateOptionsOpen] = useState(false);
  const [isSignOutConfirmOpen, setIsSignOutConfirmOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);
  const isCheckingPlan = false;
  const [megaMenuLeft, setMegaMenuLeft] = useState(0);
  const [sellerState, setSellerState] = useState(emptySellerState);

  const lastScrollYRef = useRef(0);
  const tickingRef = useRef(false);
  const userMenuCloseTimerRef = useRef(null);
  const categoryButtonRefs = useRef({});
  // Outside-click detection refs (mega menu)
  const categoryNavRef = useRef(null);
  const megaMenuPanelRef = useRef(null);
  const isRTL = language === "ar";

  const activeGroup = useMemo(() => {
    return catalogGroups.find((group) => group.key === activeGroupKey) || null;
  }, [catalogGroups, activeGroupKey]);

  const activeTab = useMemo(() => {
    return (
      activeGroup?.tabs?.find((tab) => tab.key === activeTabKey) ||
      getDefaultTab(activeGroup)
    );
  }, [activeGroup, activeTabKey]);

  useEffect(() => {
    let isActive = true;

    const loadCatalogMenu = async () => {
      try {
        const data = await getCatalogMegaMenuApi();
        const groups = normalizeCatalogGroups(data?.groups);

        if (isActive) {
          setCatalogGroups(groups);
          setActiveTabKey(
            (current) => current || groups[0]?.tabs?.[0]?.key || "",
          );
        }
      } catch {
        if (isActive) {
          setCatalogGroups([]);
        }
      }
    };

    loadCatalogMenu();

    return () => {
      isActive = false;
    };
  }, [language]);

  useEffect(() => {
    let isActive = true;

    if (!isAuthenticated) {
      return () => {
        isActive = false;
      };
    }

    const loadSellerState = async () => {
      const [
        dealerResult,
        advertisementsResult,
        listingsResult,
        notificationsResult,
        savedResult,
        enquiriesResult,
        receivedLeadsResult,
      ] = await Promise.allSettled([
        dealerApi.getStatus(),
        getMyAdvertisementsApi({ limit: 1 }),
        getMyListingsApi({ limit: 1 }),
        getMyNotificationsApi({ limit: 1 }),
        getSavedVehiclesApi({ limit: 1 }),
        getSentLeadsApi({ limit: 1 }),
        getReceivedLeadsApi({ limit: 1 }),
      ]);

      if (!isActive) return;

      const dealerData =
        dealerResult.status === "fulfilled" ? dealerResult.value : null;
      const dealerStatus = String(dealerData?.status || "").toUpperCase();
      const hasDealerProfile = Boolean(
        dealerData?.dealer &&
          dealerStatus &&
          !["DRAFT", "REJECTED"].includes(dealerStatus),
      );
      let bulkListingBalance = null;

      if (hasDealerProfile && isApprovedDealerStatus(dealerStatus)) {
        try {
          const subscriptions = await getUsableSubscriptionsApi("BULK_LISTING");
          bulkListingBalance = getPrimaryBulkListingBalance(subscriptions);
        } catch {
          bulkListingBalance = null;
        }
      }

      setSellerState({
        bulkListingBalance,
        hasDealerProfile,
        dealerStatus,
        counts: {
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
              ? Number(notificationsResult.value?.unreadCount || 0)
              : 0,
          saved:
            savedResult.status === "fulfilled" ? getListTotal(savedResult.value) : 0,
          enquiries:
            enquiriesResult.status === "fulfilled" ? getListTotal(enquiriesResult.value) : 0,
          receivedLeads:
            receivedLeadsResult.status === "fulfilled"
              ? getListTotal(receivedLeadsResult.value)
              : 0,
        },
      });
    };

    loadSellerState();

    return () => {
      isActive = false;
    };
  }, [isAuthenticated]);

  const closeMegaMenu = useCallback(() => {
    setActiveGroupKey("");
    setActiveTabKey("");
  }, []);

  const closeMenus = useCallback(() => {
    setIsMenuOpen(false);
    setOpenMobileGroupKey("");
    setIsUserMenuOpen(false);
    setIsCreateOptionsOpen(false);
    setIsSignOutConfirmOpen(false);
    setActiveGroupKey("");
    setActiveTabKey("");
  }, []);

  // Escape key closes everything
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMenus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeMenus]);

  // Outside click closes the mega menu.
  // The category nav bar is excluded so that clicking a category button
  // is handled only by its own toggle handler (no close-then-reopen flicker).
  useEffect(() => {
    if (!activeGroupKey) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      const target = event.target;

      if (megaMenuPanelRef.current?.contains(target)) {
        return;
      }

      if (categoryNavRef.current?.contains(target)) {
        return;
      }

      closeMegaMenu();
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [activeGroupKey, closeMegaMenu]);

  // Close mega menu on route change
  useEffect(() => {
    closeMegaMenu();
  }, [pathname, closeMegaMenu]);

  const handleStartListingClick = async (event) => {
    event.preventDefault();

    setIsMenuOpen(false);
    setOpenMobileGroupKey("");
    setIsUserMenuOpen(false);
    setActiveGroupKey("");
    setActiveTabKey("");
    setIsCreateOptionsOpen(true);
  };

  const routeCreateOption = (optionKey) => {
    setIsCreateOptionsOpen(false);
    closeMenus();

    const protectedTargets = {
      individual: "/list-a-vehicle",
      bulk: "/bulk-listing/choose-plan",
      advertisement: `${ROUTES.MY_ADVERTISEMENTS}?create=1`,
    };

    if (optionKey === "dealer") {
      router.push(ROUTES.DEALER);
      return;
    }

    const target = protectedTargets[optionKey] || "/list-a-vehicle";

    if (!isAuthenticated) {
      router.push(
        `${ROUTES.LOGIN}?redirect=${encodeURIComponent(target)}`,
      );
      return;
    }

    router.push(target);
  };

  const handlePromoteAdClick = (event) => {
    event?.preventDefault?.();
    closeMenus();

    const target = `${ROUTES.MY_ADVERTISEMENTS}?create=1`;

    if (!isAuthenticated) {
      router.push(
        `${ROUTES.LOGIN}?redirect=${encodeURIComponent(
          target,
        )}`,
      );
      return;
    }

    router.push(target);
  };

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      if (tickingRef.current) {
        return;
      }

      tickingRef.current = true;

      window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const scrollDelta = currentScrollY - lastScrollYRef.current;

        // Page scroll closes an open mega menu
        if (activeGroupKey && Math.abs(scrollDelta) > 2) {
          setActiveGroupKey("");
          setActiveTabKey("");
        }

        if (currentScrollY <= 8 || isMenuOpen) {
          setIsNavbarVisible(true);
        } else if (scrollDelta > 2) {
          setIsNavbarVisible(false);
          setIsUserMenuOpen(false);
        } else if (scrollDelta < -1) {
          setIsNavbarVisible(true);
        }

        lastScrollYRef.current = currentScrollY;
        tickingRef.current = false;
      });
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isMenuOpen, activeGroupKey]);

  useEffect(() => {
    return () => {
      if (userMenuCloseTimerRef.current) {
        window.clearTimeout(userMenuCloseTimerRef.current);
      }
    };
  }, []);

  const openMegaMenu = (group, targetElement) => {
    const viewportWidth = window.innerWidth || MEGA_MENU_MAX_WIDTH;
    const menuWidth = Math.min(
      MEGA_MENU_MAX_WIDTH,
      viewportWidth - MEGA_MENU_VIEWPORT_GUTTER * 2,
    );

    const buttonElement =
      targetElement || categoryButtonRefs.current[group.key];

    const buttonLeft = buttonElement?.getBoundingClientRect().left || 0;

    const nextLeft = Math.max(
      MEGA_MENU_VIEWPORT_GUTTER,
      Math.min(
        buttonLeft,
        viewportWidth - menuWidth - MEGA_MENU_VIEWPORT_GUTTER,
      ),
    );

    setMegaMenuLeft(nextLeft);
    setActiveGroupKey(group.key);
    setActiveTabKey(group.tabs?.[0]?.key || "");
    setIsUserMenuOpen(false);
  };

  // Click-to-toggle behaviour:
  // - no tabs            -> navigate to the group's search page
  // - same group is open -> close it
  // - otherwise          -> open it (switches if another group was open)
  const handleCategoryClick = (group, event) => {
    if (!group.tabs?.length) {
      closeMenus();
      router.push(group.viewAllHref || ROUTES.SEARCH);
      return;
    }

    if (activeGroupKey === group.key) {
      closeMegaMenu();
      return;
    }

    openMegaMenu(group, event.currentTarget);
  };

  const openUserMenu = () => {
    if (userMenuCloseTimerRef.current) {
      window.clearTimeout(userMenuCloseTimerRef.current);
    }

    setIsUserMenuOpen(true);
    setActiveGroupKey("");
    setActiveTabKey("");
  };

  const closeUserMenu = () => {
    if (userMenuCloseTimerRef.current) {
      window.clearTimeout(userMenuCloseTimerRef.current);
    }

    userMenuCloseTimerRef.current = window.setTimeout(() => {
      setIsUserMenuOpen(false);
    }, 120);
  };

  const requestLogout = () => {
    closeMenus();
    setIsSignOutConfirmOpen(true);
  };

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      setIsSignOutConfirmOpen(false);
      closeMenus();
      router.push(ROUTES.HOME);
    } finally {
      setIsSigningOut(false);
    }
  };

  const userName = user?.name || user?.fullName || user?.email || "Account";

  const locationLabel =
    selectedCity?.name || selectedCountry?.name || "Select Location";

  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const hasMegaContent = Boolean(
    !isSimpleHeaderPage && activeGroup?.tabs?.length,
  );

  const activeItems = activeTab?.items || [];
  const megaMenuCtaImage =
    activeGroup?.megaMenuImage?.url || "/images/car1.png";
  const currentSellerState = isAuthenticated ? sellerState : emptySellerState;
  const accountCounts = currentSellerState.counts || emptySellerState.counts;
  const showReceivedLeadsLink =
    isAuthenticated &&
    !currentSellerState.hasDealerProfile &&
    accountCounts.listings > 0;
  const accountActivityLinks = isAuthenticated
    ? [
        ...profileActivityLinks.map((item) => ({
          ...item,
          count: accountCounts[item.countKey] || 0,
        })),
        ...(showReceivedLeadsLink
          ? [
              {
                label: "Leads",
                href: ROUTES.RECEIVED_LEADS,
                icon: MessageSquare,
                count: accountCounts.receivedLeads || 0,
              },
            ]
          : []),
      ]
    : [];
  const primarySellerCtaLabel = isCheckingPlan
    ? t("checking")
    : st("Start Listing");
  const promoteAdCtaLabel = st("Promote through ad");
  const accountSellerCtaLabel = isCheckingPlan
    ? t("checking")
    : st("Sell your vehicle");
  const profileMenuItemClass =
    "flex h-8 items-center gap-2.5 rounded-lg border-l-2 border-transparent px-3 text-[12.5px] font-semibold leading-none text-slate-600 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-600 focus:border-blue-600 focus:bg-blue-50 focus:text-blue-600 focus:outline-none";
  const dealerAccountCta =
    currentSellerState.hasDealerProfile
      ? null
      : currentSellerState.dealerStatus === "DRAFT"
        ? {
            href: "/become-a-dealer/setup",
            label: st("Continue Dealer Setup"),
          }
        : {
            href: ROUTES.DEALER,
            label: t("becomeDealer"),
          };

  return (
    <>
      <header
        data-navbar-hidden={isNavbarVisible ? undefined : ""}
        className={`fixed left-0 top-0 z-40 w-full border-b border-slate-100 bg-white transition-transform duration-300 ease-out will-change-transform ${
          isNavbarVisible ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        {isUserMenuOpen ? (
          <button
            type="button"
            aria-label="Close account menu"
            onClick={() => setIsUserMenuOpen(false)}
            className="fixed inset-0 top-14 z-[1] hidden cursor-default bg-black/45 lg:block"
          />
        ) : null}

        <div className={`relative mx-auto flex h-14 w-[94%] max-w-[1440px] items-center justify-between gap-3 ${isAuthenticated ? "pr-12 lg:pr-0" : ""}`}>
          {/* LEFT: logo + location (can shrink, location truncates) */}
          <div className="flex min-w-0 items-center gap-3 xl:gap-4">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            <Link
              href={ROUTES.HOME}
              onClick={closeMenus}
              className="flex shrink-0 items-center"
              aria-label={st("GulfInCart home")}
            >
              <Image
                src="/logo-for-navbar.png"
                alt="GulfInCart"
                width={156}
                height={40}
                priority
                className="h-12 w-auto object-contain"
              />
            </Link>

            <button
              type="button"
              onClick={() => {
                closeMegaMenu();
                openLocationModal();
              }}
              className="hidden min-w-0 items-center gap-1 text-[13px] font-medium text-slate-700 hover:text-blue-600 lg:flex"
            >
              <span className="max-w-24 truncate xl:max-w-44">
                {st(locationLabel)}
              </span>
              <FaCaretDown size={10} className="shrink-0" />
            </button>
          </div>

          {/*
            CENTER NAV
            - lg (1024-1279px): normal flex flow, takes the free space between
              left and right groups (flex-1) and centers its links. It can never
              overlap because it lives between them.
            - 2xl (1536px+): original placement (absolute, left 49.45%).
          */}
          {isAuthenticated ? (
            <nav className="hidden min-w-0 flex-1 items-center justify-center gap-3 overflow-hidden px-1 lg:flex xl:gap-5 2xl:absolute 2xl:left-[49.45%] 2xl:flex-none 2xl:justify-start 2xl:gap-10 2xl:overflow-visible 2xl:px-0">
              <Link
                href={ROUTES.SAVED}
                className="whitespace-nowrap text-[12.5px] font-medium text-slate-800 hover:text-blue-600 xl:text-[13.5px]"
              >
                {st("Saved Vehicles")}
              </Link>

              <Link
                href={ROUTES.NOTIFICATIONS}
                className="whitespace-nowrap text-[12.5px] font-medium text-slate-800 hover:text-blue-600 xl:text-[13.5px]"
              >
                {st("Notifications")}
              </Link>
            </nav>
          ) : null}

          {isAuthenticated ? (
            <Link
              href={ROUTES.NOTIFICATIONS}
              onClick={closeMenus}
              aria-label={st("Notifications")}
              className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-blue-600 lg:hidden"
            >
              <Bell size={22} />
            </Link>
          ) : null}

          {/* RIGHT: language + CTA + user (never shrinks) */}
          <div className="hidden shrink-0 items-center gap-1.5 lg:flex xl:gap-2">
            <LanguageSelector />

            <button
              type="button"
              onClick={handleStartListingClick}
              disabled={isCheckingPlan}
              className="h-[34px] min-w-[98px] whitespace-nowrap rounded-[7px] bg-blue-600 px-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70 xl:min-w-[108px] xl:px-3 xl:text-[12.5px]"
            >
              {primarySellerCtaLabel}
            </button>

            {isAuthenticated ? (
              <div
                className="relative z-10"
                onMouseEnter={openUserMenu}
                onMouseLeave={closeUserMenu}
              >
                <button
                  type="button"
                  onClick={openUserMenu}
                  onFocus={openUserMenu}
                  className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white ring-[4px] ring-blue-50 xl:ml-3 2xl:ml-6"
                  aria-label="Open user menu"
                  aria-expanded={isUserMenuOpen}
                >
                  <FaRegUserCircle size={22} />
                </button>

                {isUserMenuOpen && (
                  <div
                    className={`absolute z-10 mt-2 max-w-[calc(100vw-24px)] overflow-x-auto rounded-xl bg-white px-2.5 pb-4 pt-2.5 shadow-2xl shadow-slate-950/20 [scrollbar-width:thin] ${
                      isRTL ? "left-0" : "right-0"
                    }`}
                    style={{ width: "max-content", minWidth: "248px" }}
                  >
                    <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      {st("Account")}
                    </p>

                    <Link
                      href={ROUTES.PROFILE}
                      onClick={closeMenus}
                      className={`mt-2 ${profileMenuItemClass}`}
                    >
                      <User size={15} strokeWidth={2} />
                      <span className="whitespace-nowrap">{st("My Profile")}</span>
                    </Link>

                    <BulkListingBalanceCard
                      balance={currentSellerState.bulkListingBalance}
                      className="mt-2"
                      variant="navbar"
                    />

                    <p className="mt-3 px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      {st("My Activity")}
                    </p>

                    <div className="mt-1.5">
                      {accountActivityLinks.map((item) => {
                        const Icon = item.icon;
                        const count = Number(item.count) || 0;

                        return (
                          <Link
                            key={item.label}
                            href={item.href}
                            onClick={closeMenus}
                            className={profileMenuItemClass}
                          >
                            <Icon
                              size={15}
                              strokeWidth={1.9}
                              className="shrink-0 text-current"
                            />

                            <span className="min-w-0 flex-1 whitespace-nowrap">
                              {st(item.label)}
                            </span>

                            {count > 0 ? (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-400">
                                {count}
                              </span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>

                    <p className="mt-3 px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      {t("preferences")}
                    </p>

                    <div className="mt-1.5">
                      {profilePreferenceLinks.map((item) => {
                        const Icon = item.icon;

                        return (
                          <Link
                            key={item.label}
                            href={item.href}
                            onClick={closeMenus}
                            className={profileMenuItemClass}
                          >
                            <Icon
                              size={15}
                              strokeWidth={1.9}
                              className="shrink-0 text-current"
                            />
                            <span className="whitespace-nowrap">{st(item.label)}</span>
                          </Link>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={requestLogout}
                      className={`mt-3 w-full text-start ${profileMenuItemClass}`}
                    >
                      <LogOut size={15} strokeWidth={1.9} />
                      <span className="whitespace-nowrap">{t("signOut")}</span>
                    </button>

                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        {t("earnWithUs")}
                      </p>

                      <div className="mt-1.5 space-y-1">
                        <button
                          type="button"
                          onClick={handleStartListingClick}
                          disabled={isCheckingPlan}
                          className="flex h-8 w-full items-center gap-2.5 rounded-md bg-blue-50 px-2.5 text-start text-[13px] font-semibold text-slate-600 hover:bg-blue-100 hover:text-blue-600 disabled:cursor-wait disabled:opacity-70"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-transparent shadow-sm">
                            <Image
                              src="/images/sell-your-vehicle.png"
                              alt={st("Sell your vehicle")}
                              width={24}
                              height={24}
                              className="h-6 w-6 object-contain"
                            />
                          </span>
                          <span className="whitespace-nowrap">{accountSellerCtaLabel}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePromoteAdClick}
                          className="flex h-8 w-full items-center gap-2.5 rounded-md bg-blue-50 px-2.5 text-start text-[13px] font-semibold text-slate-600 hover:bg-blue-100 hover:text-blue-600"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-transparent shadow-sm">
                            <Megaphone size={15} strokeWidth={1.9} className="text-slate-700" />
                          </span>
                          <span className="whitespace-nowrap">{promoteAdCtaLabel}</span>
                        </button>

                        {dealerAccountCta ? (
                          <Link
                            href={dealerAccountCta.href}
                            onClick={closeMenus}
                            className="flex h-8 items-center gap-2.5 rounded-md bg-blue-50 px-2.5 text-[13px] font-semibold text-slate-600 hover:bg-blue-100 hover:text-blue-600"
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-transparent shadow-sm sm:h-6 sm:w-6">
                              <Image
                                src="/images/become-a-dealer.png"
                                alt={t("becomeDealer")}
                                width={24}
                                height={24}
                                className="h-5 w-5 object-contain sm:h-6 sm:w-6"
                              />
                            </span>
                            <span className="whitespace-nowrap"><LocalizedText>{dealerAccountCta.label}</LocalizedText></span>
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href={ROUTES.LOGIN}
                className="ml-2 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white ring-[4px] ring-blue-50 xl:ml-6"
                aria-label={st("Login")}
              >
                <FaRegUserCircle size={22} />
              </Link>
            )}
          </div>
        </div>

        {!isSimpleHeaderPage ? (
          <div
            ref={categoryNavRef}
            className="hidden border-t border-slate-200 lg:block"
          >
            <nav className="site-container flex h-[70px] items-center gap-12 text-sm font-medium text-slate-700">
              {catalogGroups.map((group) => {
                return (
                  <button
                    key={group.key}
                    ref={(element) => {
                      if (element) {
                        categoryButtonRefs.current[group.key] = element;
                      }
                    }}
                    type="button"
                    onClick={(event) => handleCategoryClick(group, event)}
                    aria-haspopup={group.tabs?.length ? "menu" : undefined}
                    aria-expanded={
                      group.tabs?.length
                        ? activeGroupKey === group.key
                        : undefined
                    }
                    className={`relative flex h-full items-center gap-1 whitespace-nowrap text-start transition-colors duration-150 hover:text-slate-950 focus:outline-none ${
                      activeGroupKey === group.key ? "text-slate-950" : ""
                    }`}
                  >
                    <span>{st(group.label)}</span>
                    <FaCaretDown
                      size={14}
                      className={`shrink-0 transition-transform duration-150 ${
                        activeGroupKey === group.key ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </div>
        ) : null}

        {hasMegaContent ? (
          <div className="fixed inset-x-0 top-[136px] hidden lg:block">
            <div
              ref={megaMenuPanelRef}
              className="absolute top-0 border-t border-slate-100 bg-transparent"
              style={{
                left: `${megaMenuLeft}px`,
              }}
            >
              <div className="flex max-h-[calc(100vh-150px)] min-h-[410px] w-[min(calc(100vw-32px),1180px)] overflow-x-auto overflow-y-auto bg-[#f7f8fa] shadow-2xl shadow-slate-950/15 [scrollbar-width:thin]">
                <aside className="flex w-[280px] shrink-0 flex-col bg-white">
                  <div role="menu">
                    {activeGroup.tabs.map((tab) => {
                      const isActive = activeTab?.key === tab.key;
                      const tabLabel = st(tab.label);

                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setActiveTabKey(tab.key)}
                          role="menuitem"
                          className={`flex min-h-11 w-full items-center whitespace-nowrap px-5 text-start ${getSingleLineMenuTextClass(
                            tabLabel,
                          )} font-medium leading-5 focus:outline-none ${
                            isActive
                              ? "bg-[#f4f5f7] text-slate-950"
                              : "bg-white text-slate-950 hover:bg-slate-50"
                          }`}
                        >
                          {tabLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-12">
                    <button
                      dir="ltr"
                      type="button"
                      onClick={handleStartListingClick}
                      disabled={isCheckingPlan}
                      className="relative flex h-12 w-full items-center overflow-hidden bg-blue-600 px-6 text-start text-[13.2px] font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
                    >
                      <span>
                        {isCheckingPlan ? t("checking") : t("listVehicle")}
                      </span>

                      <Image
                        src={megaMenuCtaImage}
                        alt=""
                        width={116}
                        height={78}
                        className="absolute right-4 top-1/2 h-8 w-14 -translate-y-1/2 rounded object-cover object-center"
                      />
                    </button>
                  </div>
                </aside>

                <section className="flex min-w-0 flex-1 justify-between gap-7 px-8 py-7">
                  <div className="min-w-0 flex-1">
                    <h2 className="whitespace-nowrap text-[17.6px] font-medium text-slate-950">
                      {st(activeTab?.contentTitle || activeGroup?.label)}
                    </h2>

                    {activeItems.length ? (
                      <div
                        className={`mt-5 grid max-w-[820px] grid-cols-1 gap-x-8 gap-y-3 ${getColumnsClass(
                          activeItems.length,
                          activeTab?.columnCount,
                        )}`}
                      >
                        {activeItems.map((item) => {
                          const itemLabel = st(item.label);

                          return (
                            <Link
                              key={item.id}
                              href={item.href}
                              onClick={closeMenus}
                              title={itemLabel}
                              className={`block min-w-0 whitespace-nowrap ${getSingleLineMenuTextClass(
                                itemLabel,
                              )} font-normal leading-5 text-[#8f8f8f] hover:text-blue-600`}
                            >
                              {itemLabel}
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-4 text-[13.2px] font-normal text-slate-400">
                        {t("noCatalogData")}
                      </p>
                    )}
                  </div>

                  <Link
                    href={
                      activeTab?.viewAllHref ||
                      activeGroup.viewAllHref ||
                      "/search"
                    }
                    onClick={closeMenus}
                    className="mt-0.5 shrink-0 whitespace-nowrap text-[15.4px] font-semibold text-slate-950 hover:text-blue-600"
                  >
                    {t("viewAll")}
                  </Link>
                </section>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* MOBILE DRAWER OVERLAY & MENU */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeMenus}
          />

          <div className="relative flex w-full max-w-xs flex-col bg-white shadow-xl">
            {/* Header */}
            <div className="flex h-14 items-center justify-between border-b border-slate-100 px-4">
              <Link
                href={ROUTES.HOME}
                onClick={closeMenus}
                className="flex items-center"
                aria-label={st("GulfInCart home")}
              >
                <Image
                  src="/logo-for-navbar.png"
                  alt="GulfInCart"
                  width={108}
                  height={38}
                  className="h-9 w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={closeMenus}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {/* Mobile Body Content */}
            <div className="flex-1 space-y-6 overflow-x-auto overflow-y-auto px-4 py-6 [scrollbar-width:thin]">
              {/* User Profile Info Card */}
              {isAuthenticated ? (
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {userName}
                    </p>
                    <Link
                      href={ROUTES.PROFILE}
                      onClick={closeMenus}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      {t("viewProfile")}
                    </Link>
                    {currentSellerState.bulkListingBalance ? (
                      <p className="mt-1 truncate text-xs font-bold text-blue-700"><LocalizedText>{"Bulk Listing: "}</LocalizedText>{getBulkListingBalanceLabel(currentSellerState.bulkListingBalance)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="flex justify-start">
                <LanguageSelector />
              </div>

              {/* Mobile Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleStartListingClick}
                  disabled={isCheckingPlan}
                  className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 active:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
                >
                  {primarySellerCtaLabel}
                </button>

                <button
                  type="button"
                  onClick={handlePromoteAdClick}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 active:bg-blue-700"
                >
                  <Megaphone size={16} />
                  {promoteAdCtaLabel}
                </button>

                {dealerAccountCta && (
                  <Link
                    href={dealerAccountCta.href}
                    onClick={closeMenus}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 active:bg-blue-700"
                  >
                    <Car size={16} />
                    <LocalizedText>{dealerAccountCta.label}</LocalizedText>
                  </Link>
                )}
              </div>

              {/* Location Select Button */}
              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  openLocationModal();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700"
              >
                <div className="flex items-center gap-2">
                  <MapPin size={18} className="text-slate-400" />
                  <span>{st(locationLabel)}</span>
                </div>
                <ChevronRight size={16} className="text-slate-400" />
              </button>

              {/* Navigation Links */}
              <div className="space-y-1 border-t border-slate-100 pt-4">
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t("categories")}
                </p>
                {catalogGroups.map((group) => (
                  <div key={group.key} className="space-y-1">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMobileGroupKey((current) =>
                          current === group.key ? "" : group.key,
                        )
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-start text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <span className="min-w-0 whitespace-nowrap text-[13px]">
                        {st(group.label)}
                      </span>
                      <ChevronRight
                        size={16}
                        className={`shrink-0 text-slate-400 transition-transform ${
                          openMobileGroupKey === group.key ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {openMobileGroupKey === group.key && (
                      <div className="ml-3 space-y-1 border-l-2 border-blue-100 pl-3">
                        {group.tabs?.map((tab) => (
                          <Link
                            key={tab.key}
                            href={tab.viewAllHref}
                            onClick={closeMenus}
                            className="block whitespace-nowrap py-1.5 text-[12px] font-medium text-slate-600 hover:text-blue-600"
                          >
                            {st(tab.label)}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Account / Auth Links */}
              <div className="space-y-1 border-t border-slate-100 pt-4">
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t("accountLinks")}
                </p>
                {accountActivityLinks.map((item) => {
                  const Icon = item.icon;
                  const count = Number(item.count) || 0;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={closeMenus}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Icon size={18} className="shrink-0 text-slate-400" />
                      <span className="min-w-0 flex-1 whitespace-nowrap text-[13px]">
                        {st(item.label)}
                      </span>
                      {count > 0 ? (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-400">
                          {count}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={requestLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={18} />
                    <span>{t("signOut")}</span>
                  </button>
                ) : (
                  <Link
                    href={ROUTES.LOGIN}
                    onClick={closeMenus}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                  >
                    <UserCheck size={18} />
                    <span>{t("signIn")}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isCreateOptionsOpen ? (
        <CreateOptionsModal
          onClose={() => setIsCreateOptionsOpen(false)}
          onSelect={routeCreateOption}
        />
      ) : null}

      <SignOutConfirmModal
        isOpen={isSignOutConfirmOpen}
        isSigningOut={isSigningOut}
        onClose={() => {
          if (!isSigningOut) setIsSignOutConfirmOpen(false);
        }}
        onConfirm={handleLogout}
      />

      <div
        className={isSimpleHeaderPage ? "h-16" : "h-16 lg:h-[136px]"}
        aria-hidden="true"
      />
    </>
  );
};

export default Navbar;
