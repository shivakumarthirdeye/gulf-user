"use client";

/* eslint-disable @next/next/no-img-element */

import {
  Bell,
  Car,
  Heart,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  MessageSquare,
  Plus,
  Shield,
  User,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/constants/routes";
import { useLanguage } from "@/context/LanguageContext";
import BulkListingBalanceCard from "@/modules/vehicleListing/components/BulkListingBalanceCard";

const getInitials = (value = "GU") =>
  value
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const ProfileAvatar = ({ user }) => {
  const initials = getInitials(user?.fullName || user?.name || "User");

  if (user?.profileImage?.url) {
    return (
      <img
        src={user.profileImage.url}
        alt={user?.fullName || "Profile"}
        className="h-9 w-9 rounded-full object-cover"
      />
    );
  }

  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
      {initials}
    </span>
  );
};

const SidebarLink = ({
  active = false,
  badge,
  children,
  href = "",
  icon: Icon,
  tone = "slate",
}) => {
  const activeClass =
    tone === "amber"
      ? "border-l-2 border-amber-500 bg-amber-50 text-amber-600"
      : "border-l-2 border-blue-600 bg-blue-50 text-blue-600";
  const className = `flex h-10 w-full items-center gap-3 rounded-[11px] px-3 text-left text-[13px] font-bold ${
    active
      ? activeClass
      : tone === "amber"
        ? "text-amber-600"
        : "text-slate-600"
  }`;
  const badgeClass =
    tone === "amber"
      ? "bg-amber-500 text-white"
      : active
        ? "bg-white text-blue-600"
        : "bg-slate-100 text-slate-400";
  const content = (
    <>
      <Icon size={16} strokeWidth={1.9} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge ? (
        <span
          className={`flex h-5 min-w-5 items-center justify-center rounded-full px-2 text-[10px] font-bold ${badgeClass}`}
        >
          {badge}
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className}>
      {content}
    </button>
  );
};

const MobileNavLink = ({ active = false, badge, children, href, icon: Icon }) => (
  <Link
    href={href}
    className={`flex h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-bold ${
      active
        ? "border-blue-200 bg-blue-600 text-white shadow-sm"
        : "border-slate-200 bg-white text-slate-600"
    }`}
  >
    <Icon size={15} />
    <span className="whitespace-nowrap">{children}</span>
    {badge ? (
      <span
        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-black ${
          active ? "bg-white text-blue-600" : "bg-slate-100 text-slate-500"
        }`}
      >
        {badge}
      </span>
    ) : null}
  </Link>
);

const ProfileSidebar = ({
  activeCount = 0,
  activeSection = "",
  bulkListingBalance = null,
  enquiryCount = 0,
  isDealerAccount = false,
  listingCount = 0,
  notificationCount = 0,
  receivedLeadCount = 0,
  savedCount = 0,
  showDealerCta = true,
  showSellingTools = false,
  topContent = null,
  user,
  onLogout,
}) => {
  const pathname = usePathname();
  const { st, t } = useLanguage();
  const isProfileActive =
    activeSection === "profile" || pathname === ROUTES.PROFILE;
  const isWalletActive =
    activeSection === "wallet" || pathname.startsWith(ROUTES.MY_WALLET);
  const isAdvertisementsActive =
    activeSection === "advertisements" ||
    pathname.startsWith(ROUTES.MY_ADVERTISEMENTS);
  const isEnquiriesActive =
    activeSection === "enquiries" || pathname.startsWith(ROUTES.MY_ENQUIRIES);
  const isNotificationsActive =
    activeSection === "notifications" || pathname.startsWith(ROUTES.NOTIFICATIONS);
  const isReceivedLeadsActive =
    activeSection === "leads" || pathname.startsWith(ROUTES.RECEIVED_LEADS);
  const isListingsActive =
    activeSection === "listings" || pathname.startsWith(ROUTES.MY_LISTINGS);
  const isSavedActive =
    activeSection === "saved" || pathname.startsWith(ROUTES.SAVED);
  const isSecurityActive =
    activeSection === "security" || pathname.startsWith(ROUTES.SECURITY);
  const isPrivacyPolicyActive =
    activeSection === "privacy-policy" ||
    pathname.startsWith(ROUTES.PRIVACY_POLICY);
  const isContactUsActive =
    activeSection === "contact-us" || pathname.startsWith("/contact-us");
  const advertisementBadge = activeCount > 0 ? activeCount : null;
  const showReceivedLeads = !isDealerAccount && listingCount > 0;
  const createListingHref = showSellingTools
    ? "/list-a-vehicle?dealerIndividualFallback=1&reason=expired"
    : "/list-a-vehicle";

  return (
    <>
    <aside className="w-full shrink-0 rounded-[14px] border border-[#e7ebf2] bg-white lg:hidden">
      <div className="flex items-center gap-3 px-4 py-4">
        <ProfileAvatar user={user} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[13px] font-black text-[#1f2937]">
            {user?.fullName || user?.name || "Mohammed Al-Rashid"}
          </h2>
          <p className="truncate text-xs font-medium text-[#a1aec0]">
            {user?.email || "m.alrashid@example.com"}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-500"
          aria-label={t("signOut")}
        >
          <LogOut size={17} />
        </button>
      </div>

      <div className="px-4 pb-3">
        {topContent ? <div className="mb-3">{topContent}</div> : null}
        <BulkListingBalanceCard
          balance={bulkListingBalance}
          variant="navbar"
          className="mb-3"
        />
        <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
          <MobileNavLink active={isProfileActive} href={ROUTES.PROFILE} icon={User}>
            {st("Profile")}
          </MobileNavLink>
          <MobileNavLink
            active={isListingsActive}
            badge={listingCount > 0 ? listingCount : null}
            href={ROUTES.MY_LISTINGS}
            icon={Car}
          >
            {st("Listings")}
          </MobileNavLink>
          <MobileNavLink
            active={isSavedActive}
            badge={savedCount > 0 ? savedCount : null}
            href={ROUTES.SAVED}
            icon={Heart}
          >
            {st("Saved")}
          </MobileNavLink>
          <MobileNavLink active={isWalletActive} href={ROUTES.MY_WALLET} icon={Wallet}>
            {st("Wallet")}
          </MobileNavLink>
          <MobileNavLink
            active={isNotificationsActive}
            badge={notificationCount > 0 ? notificationCount : null}
            href={ROUTES.NOTIFICATIONS}
            icon={Bell}
          >
            {st("Alerts")}
          </MobileNavLink>
          <MobileNavLink
            active={isEnquiriesActive}
            badge={enquiryCount > 0 ? enquiryCount : null}
            href={ROUTES.MY_ENQUIRIES}
            icon={MessageSquare}
          >
            {st("Enquiries")}
          </MobileNavLink>
          {showReceivedLeads ? (
            <MobileNavLink
              active={isReceivedLeadsActive}
              badge={receivedLeadCount > 0 ? receivedLeadCount : null}
              href={ROUTES.RECEIVED_LEADS}
              icon={MessageSquare}
            >
              {st("Leads")}
            </MobileNavLink>
          ) : null}
          <MobileNavLink href={createListingHref} icon={Plus}>
            {st("Create")}
          </MobileNavLink>
          <MobileNavLink
            active={isAdvertisementsActive}
            badge={advertisementBadge}
            href={ROUTES.MY_ADVERTISEMENTS}
            icon={Megaphone}
          >
            {st("Ads")}
          </MobileNavLink>
          <MobileNavLink active={isSecurityActive} href={ROUTES.SECURITY} icon={Lock}>
            {st("Security")}
          </MobileNavLink>
        </div>
      </div>
    </aside>

    <aside className="hidden w-full shrink-0 rounded-[14px] border border-[#e7ebf2] bg-white lg:block lg:w-[234px]">
      <div className="flex items-center gap-3 px-5 pb-5 pt-5">
        <ProfileAvatar user={user} />
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-black text-[#1f2937]">
            {user?.fullName || user?.name || "Mohammed Al-Rashid"}
          </h2>
          <p className="truncate text-xs font-medium text-[#a1aec0]">
            {user?.email || "m.alrashid@example.com"}
          </p>
        </div>
      </div>

      <div className="space-y-[20px] px-4 py-2">
        {topContent}

        <BulkListingBalanceCard
          balance={bulkListingBalance}
          variant="sidebar"
        />

        <div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa8bd]">
            {st("Account")}
          </p>
          <SidebarLink
            active={isProfileActive}
            href={ROUTES.PROFILE}
            icon={User}
          >
            {st("My Profile")}
          </SidebarLink>
        </div>

        <div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa8bd]">
            {st("My Activity")}
          </p>
          <div className="space-y-2">
            <SidebarLink
              active={isSavedActive}
              badge={savedCount > 0 ? savedCount : null}
              href={ROUTES.SAVED}
              icon={Heart}
            >
              {st("Saved Vehicles")}
            </SidebarLink>
            <SidebarLink
              active={isWalletActive}
              href={ROUTES.MY_WALLET}
              icon={Wallet}
            >
              {st("My Wallet")}
            </SidebarLink>
            <SidebarLink
              active={isNotificationsActive}
              badge={notificationCount > 0 ? notificationCount : null}
              href={ROUTES.NOTIFICATIONS}
              icon={Bell}
            >
              {st("Notifications")}
            </SidebarLink>
            <SidebarLink
              active={isEnquiriesActive}
              badge={enquiryCount > 0 ? enquiryCount : null}
              href={ROUTES.MY_ENQUIRIES}
              icon={MessageSquare}
            >
              {st("Enquiry History")}
            </SidebarLink>
          </div>
        </div>

        {!isDealerAccount || showSellingTools ? (
          <div>
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa8bd]">
              {st("Selling")}
            </p>
            <div className="space-y-2">
              <SidebarLink
                active={isListingsActive}
                badge={listingCount > 0 ? listingCount : null}
                href={ROUTES.MY_LISTINGS}
                icon={Car}
              >
                {st("My Listings")}
              </SidebarLink>
              {showReceivedLeads ? (
                <SidebarLink
                  active={isReceivedLeadsActive}
                  badge={receivedLeadCount > 0 ? receivedLeadCount : null}
                  href={ROUTES.RECEIVED_LEADS}
                  icon={MessageSquare}
                >
                  {st("Leads")}
                </SidebarLink>
              ) : null}
              <SidebarLink href={createListingHref} icon={Plus}>
                {st("Create Listing")}
              </SidebarLink>
              <SidebarLink
                active={isAdvertisementsActive}
                badge={advertisementBadge}
                href={ROUTES.MY_ADVERTISEMENTS}
                icon={Megaphone}
              >
                {st("My Advertisements")}
              </SidebarLink>
            </div>
          </div>
        ) : null}

        <div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa8bd]">
            {st("Preferences")}
          </p>
          <div className="space-y-2">
            <SidebarLink
              active={isPrivacyPolicyActive}
              href={ROUTES.PRIVACY_POLICY}
              icon={Shield}
            >
              {st("Privacy Policy")}
            </SidebarLink>
            <SidebarLink
              active={isSecurityActive}
              href={ROUTES.SECURITY}
              icon={Lock}
            >
              {st("Security")}
            </SidebarLink>
            <SidebarLink
              active={isContactUsActive}
              href="/contact-us"
              icon={Mail}
            >
              {st("Contact Support")}
            </SidebarLink>
          </div>
        </div>
      </div>

      <div className="px-4 pb-4 pt-1">
        <button
          type="button"
          onClick={onLogout}
          className="flex h-10 w-full items-center gap-3 rounded-[11px] px-3 text-left text-[13px] font-bold text-[#9aa8bd] hover:bg-slate-50 hover:text-blue-600"
        >
          <LogOut size={18} />
          {t("signOut")}
        </button>

        {showDealerCta ? (
          <div className="mt-5 border-t border-slate-100 pt-5">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa8bd]">
              {t("earnWithUs")}
            </p>
            <Link
              href={ROUTES.DEALER}
              className="flex h-10 items-center gap-2.5 rounded-[8px] bg-blue-50 px-2.5 text-[10.5px] font-bold text-slate-600 hover:bg-blue-100 hover:text-blue-600 xl:gap-3 xl:px-3 xl:text-[11px]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-blue-600">
                <User size={16} />
              </span>
              <span className="min-w-0 whitespace-nowrap">{t("becomeDealer")}</span>
            </Link>
          </div>
        ) : null}
      </div>
    </aside>
    </>
  );
};

export default ProfileSidebar;

