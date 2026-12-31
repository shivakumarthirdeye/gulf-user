"use client";

/* eslint-disable @next/next/no-img-element */

import {
  AlertTriangle,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  Flag,
  Languages,
  Loader2,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  PenLine,
  Phone,
  Search,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { ROUTES } from "@/constants/routes";
import { SERVICE_COUNTRIES } from "@/constants/serviceLocations";
import { useToast } from "@/context/ToastContext";
import { useLanguage } from "@/context/LanguageContext";
import AdCreationWizard from "@/modules/advertisement/components/AdCreationWizard";
import { getAdvertisementSubscriptionsApi } from "@/modules/advertisement/api/advertisementApi";
import {
  sendPhoneOtpApi,
  updateCurrentUserApi,
  verifyPhoneOtpApi,
} from "@/modules/auth/api/authApi";
import {
  deleteAccountApi,
  getAccountDeletionPreviewApi,
} from "@/modules/auth/api/authApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import dealerApi from "@/modules/dealer/api/dealerApi";
import { getUsableSubscriptionsApi } from "@/modules/subscription/api/userSubscriptionApi";
import CountryComingSoonPanel from "@/modules/subscription/components/CountryComingSoonPanel";
import BulkListingBalanceCard from "@/modules/vehicleListing/components/BulkListingBalanceCard";
import { getPrimaryBulkListingBalance } from "@/modules/vehicleListing/utils/bulkListingBalance";
import { useRouter } from "next/navigation"; 
const DELETE_REASON_LIMIT = 500;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

const languageOptions = ["English", "Arabic"];

const getInitials = (name = "User") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const formatMemberSince = (dateValue, language = "en") => {
  if (!dateValue) return language === "ar" ? "عضو منذ وقت قريب" : "Member since recently";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return language === "ar" ? "عضو منذ وقت قريب" : "Member since recently";
  }

  const locale = language === "ar" ? "ar" : "en";
  const prefix = language === "ar" ? "عضو منذ" : "Member since";

  return `${prefix} ${date.toLocaleDateString(locale, {
    month: "short",
    year: "numeric",
  })}`;
};

const findCountry = (countryIso) =>
  SERVICE_COUNTRIES.find((country) => country.iso2 === countryIso) ||
  SERVICE_COUNTRIES[0];

const findCountryByName = (countryName) =>
  SERVICE_COUNTRIES.find((country) => country.name === countryName) || null;

const resolveProfileCountry = (user) => {
  const countryFromNationality = findCountryByName(user?.nationality || "");

  return countryFromNationality || findCountry(user?.countryIso);
};

const getPlanTone = (planName = "", themeColor = "") => {
  if (themeColor) {
    return {
      card: "",
      cardStyle: { background: `linear-gradient(135deg, ${themeColor}, ${themeColor}cc)` },
      progress: "bg-white",
      track: "bg-white/25",
    };
  }

  const normalized = planName.toLowerCase();

  if (normalized.includes("premium")) {
    return {
      card: "from-amber-400 via-yellow-500 to-amber-600",
      cardStyle: undefined,
      progress: "bg-white",
      track: "bg-white/25",
    };
  }

  if (normalized.includes("prestige") || normalized.includes("intermediate")) {
    return {
      card: "from-[#2454ef] to-[#1f4bd8]",
      cardStyle: undefined,
      progress: "bg-white",
      track: "bg-white/25",
    };
  }

  if (normalized.includes("pro") || normalized.includes("starter")) {
    return {
      card: "from-slate-500 via-slate-600 to-slate-700",
      cardStyle: undefined,
      progress: "bg-white",
      track: "bg-white/25",
    };
  }

  return {
    card: "from-orange-400 via-orange-500 to-orange-700",
    cardStyle: undefined,
    progress: "bg-white",
    track: "bg-white/25",
  };
};

const isApprovedDealerStatus = (status) =>
  ["APPROVED", "ACTIVE"].includes(String(status || "").toUpperCase());

const isPendingDealerStatus = (status) =>
  String(status || "").toUpperCase() === "PENDING_VERIFICATION";

const isIncompleteDealerStatus = (status) =>
  String(status || "").toUpperCase() === "INCOMPLETE";

const getDealerPlan = (dealerStatus) => {
  const dealer = dealerStatus?.dealer || {};
  const subscription = dealer.subscription || {};
  const selectedPlan = dealer.selectedPlan || {};

  return {
    planName:
      subscription.planNameSnapshot ||
      selectedPlan.planNameSnapshot ||
      "",
    amount: subscription.amount ?? selectedPlan.amount ?? null,
    currency: subscription.currency || selectedPlan.currency || "BHD",
    themeColor:
      subscription.themeColor ||
      subscription.plan?.themeColor ||
      selectedPlan.themeColor ||
      dealer.themeColor ||
      "",
    startDate: subscription.startDate || null,
    endDate: subscription.endDate || null,
    status: subscription.status || "",
    durationDays:
      subscription.daysTotal ||
      subscription.durationDaysSnapshot ||
      selectedPlan.durationDays ||
      null,
    daysRemaining: subscription.daysRemaining ?? null,
    daysUsed: subscription.daysUsed ?? null,
    daysLabel: subscription.daysLabel || "",
    offerReason: subscription.offerReason || "",
  };
};

const formatProfileDate = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const isSameLocalDay = (first, second) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

const formatExpiryLabel = (value, nowValue = Date.now()) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date(nowValue);
  const diff = date.getTime() - now.getTime();

  if (diff <= 0) return "Expired";
  if (diff < MINUTE_MS) return `${Math.ceil(diff / 1000)} seconds remaining`;
  if (diff < HOUR_MS) return `${Math.ceil(diff / MINUTE_MS)} minutes remaining`;
  if (diff < 6 * HOUR_MS) return `${Math.ceil(diff / HOUR_MS)} hours remaining`;
  if (isSameLocalDay(date, now)) return "Today";

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (isSameLocalDay(date, tomorrow)) return "Tomorrow";

  return formatProfileDate(value);
};

const getDaysPending = (endDate) => {
  if (!endDate) return null;

  const end = new Date(endDate).getTime();
  if (!Number.isFinite(end)) return null;

  return Math.max(0, Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24)));
};

const ProfileAvatar = ({ user, size = "large", previewUrl = "" }) => {
  const imageUrl = previewUrl || user?.profileImage?.url || "";
  const initials = getInitials(user?.fullName || user?.name || "User");
  const sizeClass = size === "small" ? "h-11 w-11 text-sm" : "h-28 w-28 text-3xl";

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={user?.fullName || "Profile"}
        className={`${sizeClass} rounded-full object-cover`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} flex items-center justify-center rounded-full bg-blue-600 font-bold text-white`}
    >
      {initials}
    </span>
  );
};

const FieldShell = ({ children, icon: Icon, isLocked = false, label }) => (
  <label className="block">
    <span className="text-sm font-bold text-slate-600">{label}</span>
    <span
      className={`mt-2 flex h-12 items-center gap-3 rounded-2xl border px-4 ${
        isLocked ? "border-slate-100 bg-slate-50" : "border-slate-200 bg-white"
      }`}
    >
      {Icon ? <Icon size={19} className="shrink-0 text-slate-400" /> : null}
      {children}
      {isLocked ? (
        <span className="ml-auto rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-600">
          Verified
        </span>
      ) : null}
    </span>
  </label>
);

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-center justify-between gap-5 border-b border-slate-100 py-4 last:border-b-0">
    <span className="text-sm font-medium text-slate-400">{label}</span>
    <span className="flex items-center gap-3 text-right text-sm font-bold text-slate-950">
      {Icon ? <Icon size={16} className="text-slate-400" /> : null}
      {value || "Not added"}
    </span>
  </div>
);

const ContactRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-4 border-b border-slate-100 py-4 last:border-b-0">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-500 ring-1 ring-slate-200">
      <Icon size={19} strokeWidth={1.8} />
    </span>
    <div className="min-w-0">
      <p className="text-sm font-semibold text-slate-400">{label}</p>
      <p className="mt-0.5 truncate text-base font-bold text-slate-950">
        {value || "Not added"}
      </p>
    </div>
  </div>
);

const ProfileContent = () => {
  const { user, refreshUser, logout } = useAuth();
    const router = useRouter();
  const { showToast } = useToast();
  const { language, st } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
   const [deletePreview, setDeletePreview] = useState(null);
  const [deleteForm, setDeleteForm] = useState({
    password: "",
    confirmationText: "",
    reason: "",
  });
  const [deleteErrors, setDeleteErrors] = useState({});
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isLoadingDeletePreview, setIsLoadingDeletePreview] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isAdWizardOpen, setIsAdWizardOpen] = useState(false);
  const [adComingSoonCountry, setAdComingSoonCountry] = useState("");
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [dealerStatus, setDealerStatus] = useState(null);
  const [bulkListingBalance, setBulkListingBalance] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [phoneOtp, setPhoneOtp] = useState("");
  const [devPhoneOtp, setDevPhoneOtp] = useState("");
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [isSendingPhoneOtp, setIsSendingPhoneOtp] = useState(false);
  const [isVerifyingPhoneOtp, setIsVerifyingPhoneOtp] = useState(false);
  const selectedCountry = resolveProfileCountry(user);
  const displayName = user?.fullName || user?.name || "My Profile";
  const displayCity = user?.locationCity || selectedCountry?.defaultCity || "";
  const phoneLabel = `${user?.countryCode || ""} ${user?.phone || ""}`.trim();
  const [formData, setFormData] = useState({
    fullName: displayName,
    countryIso: selectedCountry?.iso2 || "AE",
    nationality: user?.nationality || selectedCountry?.name || "",
    locationCity: displayCity,
    preferredLanguage: user?.preferredLanguage || "English",
  });
  const editableCountry = findCountry(formData.countryIso);
  const dealerPlan = getDealerPlan(dealerStatus);
  const hasDealerProfile = Boolean(
    dealerStatus?.dealer ||
      user?.dealer ||
      user?.dealerProfile?.dealer ||
      user?.dealerProfile?.businessName,
  );
  const hasDealerPlan = Boolean(dealerStatus?.dealer && dealerPlan.planName);
  const hasDealerDashboardAccess =
    isApprovedDealerStatus(dealerStatus?.status) && hasDealerProfile;
  const hasPendingDealerApproval =
    isPendingDealerStatus(dealerStatus?.status) && hasDealerProfile;
  const hasIncompleteDealerApplication =
    isIncompleteDealerStatus(dealerStatus?.status) && hasDealerProfile;
  const shouldShowDealerPlan =
    hasDealerPlan &&
    (hasDealerDashboardAccess || hasPendingDealerApproval || hasIncompleteDealerApplication);
  const dealerPlanTone = getPlanTone(dealerPlan.planName, dealerPlan.themeColor);
  const isDealerPlanExpired =
    String(dealerPlan.status || "").toUpperCase() === "EXPIRED" ||
    (dealerPlan.endDate && new Date(dealerPlan.endDate) <= new Date());
  const daysPending =
    dealerPlan.daysRemaining ?? getDaysPending(dealerPlan.endDate);
  const durationDays = Number(dealerPlan.durationDays || 0);
  const planProgress =
    dealerPlan.daysUsed !== null && durationDays > 0
      ? Math.max(0, Math.min(100, (dealerPlan.daysUsed / durationDays) * 100))
      : daysPending !== null && durationDays > 0
        ? Math.max(0, Math.min(100, ((durationDays - daysPending) / durationDays) * 100))
      : 48;
  const previewUrl = useMemo(
    () => (profileImageFile ? URL.createObjectURL(profileImageFile) : ""),
    [profileImageFile],
  );

  useEffect(() => {
    if (!previewUrl) return undefined;

    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    let isActive = true;

    const loadProfileMeta = async () => {
      try {
        const status = await dealerApi.getStatus();
        if (isActive) {
          setDealerStatus(status || null);
        }

        if (isApprovedDealerStatus(status?.status) && status?.dealer) {
          const subscriptions = await getUsableSubscriptionsApi("BULK_LISTING");
          if (isActive) {
            setBulkListingBalance(getPrimaryBulkListingBalance(subscriptions));
          }
        } else if (isActive) {
          setBulkListingBalance(null);
        }
      } catch {
        if (isActive) {
          setDealerStatus(null);
          setBulkListingBalance(null);
        }
      }
    };

    loadProfileMeta();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const resetForm = () => {
    setFormData({
      fullName: displayName,
      countryIso: selectedCountry?.iso2 || "AE",
      nationality: user?.nationality || selectedCountry?.name || "",
      locationCity: displayCity,
      preferredLanguage: user?.preferredLanguage || "English",
    });
    setProfileImageFile(null);
  };

  const openAdvertisementWizard = async () => {
    try {
      const subscriptions = await getAdvertisementSubscriptionsApi();
      const subscriptionItems = Array.isArray(subscriptions) ? subscriptions : [];
      const isComingSoon =
        subscriptionItems.length > 0 &&
        subscriptionItems.every((subscription) => subscription.isSelectable === false);

      if (isComingSoon) {
        setAdComingSoonCountry(subscriptionItems[0]?.countryName || "your country");
        setIsAdWizardOpen(false);
        return;
      }

      setAdComingSoonCountry("");
      setIsAdWizardOpen(true);
    } catch (error) {
      showToast(
        error.response?.data?.message ||
          error.message ||
          st("Unable to load advertisement plans"),
        "error",
      );
    }
  };

  const startEditing = () => {
    resetForm();
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (isSaving) return;
    resetForm();
    setIsEditing(false);
  };

  const submitProfile = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const payload = new FormData();

      payload.append("fullName", formData.fullName);
      payload.append("nationality", editableCountry?.name || formData.nationality);
      payload.append("locationCity", formData.locationCity);
      payload.append("preferredLanguage", formData.preferredLanguage);

      if (profileImageFile) {
        payload.append("profileImage", profileImageFile);
      }

      await updateCurrentUserApi(payload);
      await refreshUser();
      showToast("Profile updated successfully", "success");
      setIsEditing(false);
      setProfileImageFile(null);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to update profile";
      showToast(message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const requestPhoneVerification = async () => {
    if (!user?.countryIso || !user?.countryCode || !user?.phone) {
      showToast("Please add a valid phone number before verification", "error");
      return;
    }

    setIsSendingPhoneOtp(true);

    try {
      const result = await sendPhoneOtpApi({
        countryIso: user.countryIso,
        countryCode: user.countryCode,
        phone: user.phone,
      });

      if (result?.alreadyVerified) {
        await refreshUser();
        showToast("Phone number is already verified", "success");
        return;
      }

      setDevPhoneOtp(result?.otp || "");
      setPhoneOtp(result?.otp || "");
      setIsPhoneModalOpen(true);
      showToast("Phone OTP sent successfully", "success");
    } catch (error) {
      showToast(
        error.response?.data?.message || error.message || "Unable to send phone OTP",
        "error",
      );
    } finally {
      setIsSendingPhoneOtp(false);
    }
  };

  const submitPhoneVerification = async (event) => {
    event.preventDefault();

    if (phoneOtp.trim().length !== 6) {
      showToast("Please enter the 6-digit OTP", "error");
      return;
    }

    setIsVerifyingPhoneOtp(true);

    try {
      await verifyPhoneOtpApi({
        countryIso: user.countryIso,
        countryCode: user.countryCode,
        phone: user.phone,
        otp: phoneOtp.trim(),
      });

      await refreshUser();
      setIsPhoneModalOpen(false);
      setPhoneOtp("");
      setDevPhoneOtp("");
      showToast("Phone number verified successfully", "success");
    } catch (error) {
      showToast(
        error.response?.data?.message || error.message || "Unable to verify phone OTP",
        "error",
      );
    } finally {
      setIsVerifyingPhoneOtp(false);
    }
  };

  const loadDeletePreview = async () => {
      setIsDeleteModalOpen(true);
      setIsLoadingDeletePreview(true);
      setDeleteErrors({});
  
      try {
        const preview = await getAccountDeletionPreviewApi();
        setDeletePreview(preview);
      } catch (error) {
        showToast(
          error.response?.data?.message || "Unable to load account deletion details.",
          "error",
        );
        setIsDeleteModalOpen(false);
      } finally {
        setIsLoadingDeletePreview(false);
      }
    };

    const handleDeleteAccount = async () => {
      if (!deletePreview?.canDelete) return;
      if (!validateDeleteForm()) return;
  
      setIsDeletingAccount(true);
  
      try {
        await deleteAccountApi({
          password: deleteForm.password,
          confirmationText: deleteForm.confirmationText.trim(),
          reason: deleteForm.reason,
        });
        showToast("Your account has been deleted.", "success");
        await logout();
        router.replace(ROUTES.LOGIN);
      } catch (error) {
        const statusCode = error.response?.status;
        const message = error.response?.data?.message;
  
        if (statusCode === 401) {
          setDeleteErrors((previous) => ({
            ...previous,
            password: "Current password is incorrect",
          }));
        } else if (statusCode === 409) {
          const preview = await getAccountDeletionPreviewApi().catch(() => null);
          if (preview) {
            setDeletePreview(preview);
          }
          showToast(message || "Please clear your wallet before deleting your account.", "error");
        } else {
          showToast(message || "Unable to delete account. Please try again.", "error");
        }
      } finally {
        setIsDeletingAccount(false);
      }
    };

     const closeDeleteModal = () => {
        if (isDeletingAccount) return;
    
        setIsDeleteModalOpen(false);
        setDeleteForm({ password: "", confirmationText: "", reason: "" });
        setDeleteErrors({});
      };
    
      const updateDeleteForm = (field, value) => {
        const nextValue =
          field === "reason" ? value.slice(0, DELETE_REASON_LIMIT) : value;
    
        setDeleteForm((previous) => ({ ...previous, [field]: nextValue }));
        setDeleteErrors((previous) => ({ ...previous, [field]: "" }));
      };
    
      const validateDeleteForm = () => {
        const nextErrors = {};
    
        if (!deleteForm.password) {
          nextErrors.password = "Current password is required";
        }
    
        if (deleteForm.confirmationText.trim() !== "DELETE MY ACCOUNT") {
          nextErrors.confirmationText = "Type DELETE MY ACCOUNT to confirm";
        }
    
        setDeleteErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
      };
  
    const goToWallet = () => {
      closeDeleteModal();
      router.push(ROUTES.MY_WALLET);
    };

    const formatMoney = (value) =>
    Number(value || 0).toLocaleString(undefined, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });

  const renderImpactRow = (label, value) => (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-start gap-4 border-b border-slate-100 py-3 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="break-words text-right font-semibold text-slate-950">{value}</span>
    </div>
  );

    const renderDeleteModal = () => {
    if (!isDeleteModalOpen) return null;

    const walletInfo = deletePreview?.wallet || {};
    const impact = deletePreview?.impact || {};
    const hasBlockers = deletePreview && !deletePreview.canDelete;
    const isUpgradedDealerAccount =
      impact.dealerProfile?.exists && Number(impact.listings?.individual || 0) > 0;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-3 py-4 sm:px-4 sm:py-6">
        <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-5 sm:px-6">
            <div>
              <h2 className="text-xl font-bold text-slate-950">Delete my account</h2>
              <p className="mt-1 text-sm text-slate-500">
                This permanently removes your public activity from Gulf In Cart.
              </p>
            </div>
            <button
              type="button"
              onClick={closeDeleteModal}
              className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={18} />
            </button>
          </div>

          {isLoadingDeletePreview ? (
            <div className="flex min-h-64 items-center justify-center">
              <Loader2 size={28} className="animate-spin text-blue-600" />
            </div>
          ) : (
            <div className="space-y-5 px-4 py-5 sm:px-6">
              {hasBlockers ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Wallet className="mt-0.5 text-amber-600" size={20} />
                    <div>
                      <h3 className="font-semibold text-amber-900">Wallet must be cleared first</h3>
                      <p className="mt-1 text-sm text-amber-800">
                        Your wallet has {walletInfo.currency || "BHD"}{" "}
                        {formatMoney(walletInfo.balance)} available and {walletInfo.currency || "BHD"}{" "}
                        {formatMoney(walletInfo.holdBalance)} on hold.
                      </p>
                      {deletePreview.blockers?.map((blocker) => (
                        <p key={blocker.code} className="mt-2 text-sm text-amber-800">
                          {blocker.message}
                        </p>
                      ))}
                      <button
                        type="button"
                        onClick={goToWallet}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
                      >
                        <Wallet size={16} />
                        Go to Wallet
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <AlertTriangle className="mt-0.5 text-red-600" size={20} />
                    <div>
                      <h3 className="font-semibold text-red-900">This action is permanent</h3>
                      <p className="mt-1 text-sm text-red-700">
                        {isUpgradedDealerAccount
                          ? "Your account will be disabled immediately. Both Dealer listings and Individual listings/data will be permanently deleted."
                          : "Your account will be disabled immediately. Listings, advertisements, saved vehicles, leads, notifications, and device tokens will be deleted."}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {deletePreview ? (
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-blue-600" />
                    <h3 className="font-semibold text-slate-950">Deletion impact</h3>
                  </div>
                  {renderImpactRow("Listings permanently deleted", impact.listings?.total || 0)}
                  {renderImpactRow(
                    "Advertisements permanently deleted",
                    impact.advertisements?.total || 0,
                  )}
                  {renderImpactRow("Saved vehicles removed", impact.savedVehicles || 0)}
                  {renderImpactRow("Enquiries and leads removed", impact.leads || 0)}
                  {renderImpactRow("Notifications removed", impact.notifications || 0)}
                  {renderImpactRow(
                    "Dealer profile",
                    impact.dealerProfile?.exists ? "Deactivated" : "Not available",
                  )}
                  {renderImpactRow(
                    "Wallet balance",
                    `${walletInfo.currency || "BHD"} ${formatMoney(walletInfo.balance)}`,
                  )}
                </div>
              ) : null}

              {deletePreview?.canDelete ? (
                <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Current password
                    </label>
                    <input
                      type="password"
                      value={deleteForm.password}
                      onChange={(event) => updateDeleteForm("password", event.target.value)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
                        deleteErrors.password
                          ? "border-red-400 ring-2 ring-red-400/30"
                          : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
                      }`}
                    />
                    {deleteErrors.password ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {deleteErrors.password}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Type DELETE MY ACCOUNT
                    </label>
                    <input
                      type="text"
                      value={deleteForm.confirmationText}
                      onChange={(event) =>
                        updateDeleteForm("confirmationText", event.target.value)
                      }
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
                        deleteErrors.confirmationText
                          ? "border-red-400 ring-2 ring-red-400/30"
                          : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
                      }`}
                    />
                    {deleteErrors.confirmationText ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {deleteErrors.confirmationText}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Reason
                    </label>
                    <textarea
                      value={deleteForm.reason}
                      onChange={(event) => updateDeleteForm("reason", event.target.value)}
                      maxLength={DELETE_REASON_LIMIT}
                      rows={3}
                      className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      placeholder="Optional"
                    />
                    <div className={`mt-1 text-right text-xs font-medium ${
                      deleteForm.reason.length >= DELETE_REASON_LIMIT ? "text-red-600" : "text-slate-400"
                    }`}>
                      {deleteForm.reason.length}/{DELETE_REASON_LIMIT} characters
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={isDeletingAccount}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            {deletePreview?.canDelete ? (
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeletingAccount}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeletingAccount ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Delete Account
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  };


  return (
    <>
          {isEditing ? (
            <>
              <div>
                <h1 className="text-2xl font-bold text-slate-950">Personal Details</h1>
                <p className="mt-2 text-base font-medium text-slate-500">
                  Manage your profile details and public account information.
                </p>
              </div>

              <section className="mt-8 rounded-2xl border border-slate-200 bg-white px-8 py-14 shadow-sm">
                <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="relative inline-flex">
                      <span className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-blue-600 bg-white p-1 shadow-sm">
                        <ProfileAvatar user={user} previewUrl={previewUrl} />
                      </span>
                      <label className="absolute bottom-1 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-white">
                        <Camera size={18} />
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp"
                          className="sr-only"
                          onChange={(event) =>
                            setProfileImageFile(event.target.files?.[0] || null)
                          }
                        />
                      </label>
                    </div>

                    <h2 className="mt-8 text-3xl font-bold text-slate-950">
                      {formData.fullName || displayName}
                    </h2>
                    <div className="mt-3 flex flex-wrap items-center gap-7 text-sm font-medium text-slate-400">
                      <span className="flex items-center gap-2">
                        <Clock size={15} />
                        {formatMemberSince(user?.createdAt, language)}
                      </span>
                      <span className="flex items-center gap-2">
                        <MapPin size={15} />
                        {formData.locationCity || displayCity}
                        {editableCountry?.name ? `, ${editableCountry.name}` : ""}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="inline-flex h-12 items-center justify-center rounded-2xl border border-slate-200 px-7 text-sm font-bold text-slate-500 hover:bg-slate-50"
                  >
                    {st("Cancel")}
                  </button>
                </div>
              </section>

              <form
                onSubmit={submitProfile}
                className="mt-6 rounded-2xl border border-slate-200 bg-white px-8 py-8 shadow-sm"
              >
                <div className="grid gap-x-7 gap-y-6 xl:grid-cols-2">
                  <FieldShell icon={User} label={st("Full Name")}>
                    <input
                      value={formData.fullName}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          fullName: event.target.value,
                        }))
                      }
                      className="min-w-0 flex-1 bg-transparent text-base font-medium text-slate-900 outline-none"
                    />
                  </FieldShell>

                  <FieldShell icon={Mail} isLocked={user?.isEmailVerified} label={st("Email Address")}>
                    <input
                      value={user?.email || ""}
                      disabled
                      className="min-w-0 flex-1 bg-transparent text-base font-medium text-slate-900 outline-none"
                    />
                  </FieldShell>

                  <FieldShell icon={Phone} isLocked={user?.isPhoneVerified} label={st("Phone Number")}>
                    <input
                      value={phoneLabel}
                      disabled
                      className="min-w-0 flex-1 bg-transparent text-base font-medium text-slate-900 outline-none"
                    />
                    {!user?.isPhoneVerified ? (
                      <button
                        type="button"
                        onClick={requestPhoneVerification}
                        disabled={isSendingPhoneOtp}
                        className="ml-auto rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
                      >
                        {isSendingPhoneOtp ? st("Sending...") : st("Verify")}
                      </button>
                    ) : null}
                  </FieldShell>

                  <FieldShell icon={Flag} label={st("Country")}>
                    <select
                      value={formData.countryIso}
                      onChange={(event) =>
                        setFormData((previous) => {
                          const nextCountry = findCountry(event.target.value);
                          const hasCurrentCity = nextCountry.cities.some(
                            (city) => city.name === previous.locationCity,
                          );

                          return {
                            ...previous,
                            countryIso: nextCountry.iso2,
                            nationality: nextCountry.name,
                            locationCity: hasCurrentCity
                              ? previous.locationCity
                              : nextCountry.defaultCity || nextCountry.cities[0]?.name || "",
                          };
                        })
                      }
                      className="min-w-0 flex-1 appearance-none bg-transparent text-base font-medium text-slate-900 outline-none"
                    >
                      {SERVICE_COUNTRIES.map((country) => (
                        <option key={country.iso2} value={country.iso2}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} className="text-slate-400" />
                  </FieldShell>

                  <FieldShell icon={MapPin} label="City">
                    <select
                      value={formData.locationCity}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          locationCity: event.target.value,
                        }))
                      }
                      className="min-w-0 flex-1 appearance-none bg-transparent text-base font-medium text-slate-900 outline-none"
                    >
                      {editableCountry.cities.map((city) => (
                        <option key={city.name} value={city.name}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} className="text-slate-400" />
                  </FieldShell>

                  <FieldShell icon={Languages} label="Preferred Language">
                    <select
                      value={formData.preferredLanguage}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          preferredLanguage: event.target.value,
                        }))
                      }
                      className="min-w-0 flex-1 appearance-none bg-transparent text-base font-medium text-slate-900 outline-none"
                    >
                      {languageOptions.map((language) => (
                        <option key={language} value={language}>
                          {language}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} className="text-slate-400" />
                  </FieldShell>
                </div>

                <div className="mt-16 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSaving}
                  className="inline-flex h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-9 text-base font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    <Check size={19} />
                    {isSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Dashboard</h1>
                <p className="mt-2 text-base font-medium text-slate-500 sm:text-lg">
                  Welcome back, {displayName.split(" ")[0] || "there"}.
                </p>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white px-4 py-8 shadow-sm sm:px-8 sm:py-12">
                <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-col items-center gap-5 text-center sm:flex-row sm:gap-6 sm:text-left">
                    <div className="relative shrink-0">
                      <span className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-blue-600 bg-white p-1 shadow-sm sm:h-32 sm:w-32">
                        <ProfileAvatar user={user} />
                      </span>
                      <button
                        type="button"
                        onClick={startEditing}
                        className="absolute bottom-1 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-white"
                        aria-label="Edit profile image"
                      >
                        <Camera size={18} />
                      </button>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <h2 className="break-words text-xl font-bold text-slate-950 sm:text-2xl">
                          {displayName}
                        </h2>
                        {hasDealerDashboardAccess ? (
                          <Check size={18} className="text-blue-600" />
                        ) : null}
                      </div>
                      <p className="mt-1 break-all text-base font-medium text-slate-500 sm:text-lg">
                        {user?.email}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-sm font-medium text-slate-400 sm:justify-start sm:gap-7">
                        <span className="flex items-center gap-2">
                          <Clock size={15} />
                          {formatMemberSince(user?.createdAt, language)}
                        </span>
                        {displayCity ? (
                          <span className="flex items-center gap-2">
                            <MapPin size={15} />
                            {displayCity}
                            {selectedCountry?.name ? `, ${selectedCountry.name}` : ""}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={startEditing}
                    className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-2xl border border-slate-200 px-7 text-sm font-bold text-slate-500 hover:border-blue-200 hover:text-blue-600 sm:w-auto"
                  >
                    <PenLine size={17} />
                    {st("Edit Profile")}
                  </button>
                </div>
              </section>

              {hasDealerDashboardAccess ? (
                <BulkListingBalanceCard balance={bulkListingBalance} />
              ) : null}

              {shouldShowDealerPlan ? (
                <section
                  className={`rounded-2xl bg-gradient-to-r ${
                    isDealerPlanExpired ? "from-red-600 via-red-700 to-red-800" : dealerPlanTone.card
                  } px-5 py-6 text-white shadow-lg shadow-orange-500/15 sm:px-8 sm:py-7`}
                  style={isDealerPlanExpired ? undefined : dealerPlanTone.cardStyle}
                >
                  <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <p className="flex items-center gap-2 text-base font-bold text-white/90">
                        <Crown size={20} />
                        {isDealerPlanExpired
                          ? st("Expired Plan")
                          : hasIncompleteDealerApplication
                            ? st("Action Required")
                          : hasDealerDashboardAccess
                            ? st("Current Plan")
                            : st("Plan Purchased")}
                      </p>
                      <h2 className="mt-2 break-words text-3xl font-black sm:text-4xl">
                        {dealerPlan.planName}
                      </h2>
                      <p className="mt-2 text-base font-semibold text-white/85">
                        {hasDealerDashboardAccess
                          ? isDealerPlanExpired
                            ? `${st("Expired on")} ${formatProfileDate(dealerPlan.endDate)}`
                            : dealerPlan.endDate
                            ? `${st("Expires")} ${formatExpiryLabel(dealerPlan.endDate, now)}`
                            : st("Active dealer plan")
                          : hasIncompleteDealerApplication
                            ? st("Please update your dealer setup and resubmit for admin review.")
                          : st("Payment received. Waiting for admin approval.")}
                        {dealerPlan.amount
                          ? ` - ${dealerPlan.currency} ${dealerPlan.amount}/${st("month")}`
                          : ""}
                      </p>
                    </div>

                    <div className="min-w-0 sm:min-w-[210px]">
                      <p className="text-center text-base font-bold text-white/85">
                        {isDealerPlanExpired
                          ? st("Status")
                          : hasDealerDashboardAccess
                            ? st("Days Remaining")
                            : st("Verification")}
                      </p>
                      <p className="mt-2 text-center text-4xl font-black">
                        {isDealerPlanExpired
                          ? st("Expired")
                          : hasDealerDashboardAccess
                          ? daysPending !== null && durationDays
                            ? `${String(daysPending).padStart(2, "0")}/${durationDays}`
                            : "--"
                          : hasIncompleteDealerApplication
                            ? st("Incomplete")
                          : st("Pending")}
                      </p>
                      <div className={`mt-4 h-2 rounded-full ${dealerPlanTone.track}`}>
                        <div
                          className={`h-full rounded-full ${dealerPlanTone.progress}`}
                          style={{ width: `${planProgress}%` }}
                        />
                      </div>
                      {hasDealerDashboardAccess && dealerPlan.offerReason ? (
                        <p className="mt-3 text-center text-xs font-semibold leading-snug text-white/85">
                          {dealerPlan.offerReason}
                        </p>
                      ) : null}
                      {hasIncompleteDealerApplication ? (
                        <button
                          type="button"
                          onClick={() => router.push("/become-a-dealer/setup")}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-orange-600 shadow-sm transition hover:bg-orange-50"
                        >
                          <AlertTriangle size={16} />
                          {st("Update & Resubmit")}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </section>
              ) : null}

              <div className="grid gap-5 xl:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <h2 className="border-b border-slate-100 px-7 py-6 text-xl font-bold text-slate-950">
                    {st("Personal Information")}
                  </h2>
                  <div className="px-7 py-4">
                    <InfoRow label={st("Full Name")} value={displayName} />
                    <InfoRow
                      icon={Flag}
                      label={st("Country")}
                      value={user?.nationality || selectedCountry?.name}
                    />
                    <InfoRow
                      icon={Languages}
                      label={st("Preferred Language")}
                      value={st(user?.preferredLanguage || "English")}
                    />
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <h2 className="border-b border-slate-100 px-7 py-6 text-xl font-bold text-slate-950">
                    {st("Contact Information")}
                  </h2>
                  <div className="px-7 py-4">
                    <ContactRow icon={Mail} label={st("Email Address")} value={user?.email} />
                    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-4 last:border-b-0">
                      <ContactRow icon={Phone} label={st("Primary Phone")} value={phoneLabel} />
                      {!user?.isPhoneVerified ? (
                        <button
                          type="button"
                          onClick={requestPhoneVerification}
                          disabled={isSendingPhoneOtp}
                          className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {isSendingPhoneOtp ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            st("Verify")
                          )}
                        </button>
                      ) : (
                        <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                          {st("Verified")}
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white px-7 py-7 shadow-sm">
                <h2 className="text-lg font-bold text-slate-700">{st("Quick Actions")}</h2>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                  <button
                    type="button"
                    onClick={openAdvertisementWizard}
                    className="flex h-32 flex-col items-center justify-center rounded-2xl bg-blue-600 text-center text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
                  >
                    <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-white">
                      <Megaphone size={26} />
                    </span>
                    {st("Create Advertisement")}
                  </button>

                  {[
                    { label: "Browse Vehicles", href: ROUTES.SEARCH, icon: Car },
                    { label: "My Enquiries", href: ROUTES.MY_ENQUIRIES, icon: MessageSquare },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        className="flex h-32 flex-col items-center justify-center rounded-2xl bg-slate-50 text-center text-sm font-bold text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                      >
                        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                          <Icon size={26} />
                        </span>
                        {st(item.label)}
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-red-200 bg-white px-7 py-7 shadow-sm">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                        <Trash2 size={20} />
                      </span>
                      <div>
                        <h2 className="text-lg font-bold text-slate-950">
                          Delete my account
                        </h2>
                        <p className="mt-1 text-sm font-medium leading-6 text-slate-500">
                          Permanently remove your account, listings, advertisements, and related
                          activity from Gulf In Cart.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={loadDeletePreview}
                    className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-2xl border border-red-200 px-5 text-sm font-bold text-red-600 transition hover:bg-red-50 sm:w-auto"
                  >
                    <Trash2 size={16} />
                    Delete my account
                  </button>
                </div>
              </section>

              {isAdWizardOpen ? (
                <AdCreationWizard
                  user={user}
                  onClose={() => setIsAdWizardOpen(false)}
                />
              ) : null}
              {adComingSoonCountry ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
                  <div className="relative w-full max-w-2xl">
                    <button
                      type="button"
                      onClick={() => setAdComingSoonCountry("")}
                      className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm hover:text-slate-900"
                      aria-label="Close"
                    >
                      <X size={18} />
                    </button>
                    <CountryComingSoonPanel
                      compact
                      title="Advertisement"
                      countryName={adComingSoonCountry}
                      description={st("Advertisement campaigns are not active for your registered country yet. You can continue using available free listing options for now.")}
                      backHref=""
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )}
          {isPhoneModalOpen ? (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
              <form
                onSubmit={submitPhoneVerification}
                className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
              >
                <h3 className="text-lg font-bold text-slate-950">{st("Verify Phone Number")}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {st("Enter the OTP sent to")}{" "}
                  <span className="font-bold text-slate-900">{phoneLabel}</span>.
                </p>
                {devPhoneOtp ? (
                  <button
                    type="button"
                    onClick={() => setPhoneOtp(devPhoneOtp)}
                    className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700"
                  >
                    {st("Test OTP")}: {devPhoneOtp}
                  </button>
                ) : null}
                <input
                  value={phoneOtp}
                  onChange={(event) =>
                    setPhoneOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  inputMode="numeric"
                  placeholder={st("Enter 6-digit OTP")}
                  className="mt-4 h-12 w-full rounded-xl border border-slate-200 px-4 text-center text-lg font-bold tracking-[0.35em] outline-none focus:border-blue-400"
                />
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPhoneModalOpen(false)}
                    disabled={isVerifyingPhoneOtp}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {st("Cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifyingPhoneOtp}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {isVerifyingPhoneOtp ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : null}
                    {st("Verify")}
                  </button>
                </div>
              </form>
            </div>
          ) : null}
          {renderDeleteModal()}
    </>
  );
};

export default function ProfilePage() {
  return <ProfileContent />;
}
