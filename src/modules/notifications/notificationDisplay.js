import {
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  CreditCard,
  FileWarning,
  Megaphone,
  MessageSquare,
  Star,
  Timer,
  XCircle,
} from "lucide-react";

export const notificationTabs = [
  { key: "all", label: "All" },
  { key: "listings", label: "Listings" },
  { key: "leads", label: "Customer Inquiries" },
  { key: "advertisements", label: "Advertisements" },
  { key: "business", label: "Business" },
  { key: "payments", label: "Payments" },
  { key: "subscription", label: "Subscription" },
];

export const getNotificationCategory = (type = "") => {
  if (type.startsWith("LISTING_")) return "listings";
  if (type === "NEW_LEAD") return "leads";
  if (type.startsWith("ADVERTISEMENT_")) return "advertisements";
  if (type.startsWith("BUSINESS_") || type.startsWith("DEALER_")) return "business";
  if (
    type.startsWith("PAYMENT_") ||
    type.startsWith("REFUND_") ||
    type.startsWith("WALLET_") ||
    type.startsWith("WITHDRAWAL_")
  ) {
    return "payments";
  }
  if (type.startsWith("SUBSCRIPTION_") || type.startsWith("LISTING_LIMIT_")) {
    return "subscription";
  }
  return "all";
};

export const getNotificationVisual = (type = "") => {
  if (type.includes("REJECTED") || type.includes("FAILED") || type.includes("EXPIRED")) {
    return { icon: XCircle, className: "bg-red-50 text-red-500", dot: "bg-red-500" };
  }
  if (type.includes("APPROVED") || type.includes("PUBLISHED") || type.includes("SUCCESSFUL") || type.includes("ACTIVATED")) {
    return { icon: CheckCircle2, className: "bg-emerald-50 text-emerald-500", dot: "bg-emerald-500" };
  }
  if (type.includes("EXPIRING") || type.includes("LIMIT")) {
    return { icon: Timer, className: "bg-amber-50 text-amber-500", dot: "bg-amber-500" };
  }
  if (type.startsWith("ADVERTISEMENT_")) {
    return { icon: Megaphone, className: "bg-blue-50 text-blue-500", dot: "bg-blue-500" };
  }
  if (type.startsWith("BUSINESS_") || type.startsWith("DEALER_")) {
    return { icon: BriefcaseBusiness, className: "bg-indigo-50 text-indigo-500", dot: "bg-indigo-500" };
  }
  if (type.startsWith("PAYMENT_") || type.startsWith("REFUND_") || type.startsWith("WALLET_") || type.startsWith("WITHDRAWAL_")) {
    return { icon: CreditCard, className: "bg-violet-50 text-violet-500", dot: "bg-violet-500" };
  }
  if (type.startsWith("SUBSCRIPTION_")) {
    return { icon: Star, className: "bg-green-50 text-green-500", dot: "bg-green-500" };
  }
  if (type === "NEW_LEAD") {
    return { icon: MessageSquare, className: "bg-blue-50 text-blue-500", dot: "bg-blue-500" };
  }
  if (type.startsWith("LISTING_")) {
    return { icon: FileWarning, className: "bg-slate-50 text-slate-500", dot: "bg-slate-500" };
  }
  return { icon: Bell, className: "bg-slate-50 text-slate-500", dot: "bg-slate-500" };
};

export const timeAgo = (dateValue, language = "en") => {
  const date = new Date(dateValue);
  const diffMs = Date.now() - date.getTime();

  if (!dateValue || Number.isNaN(diffMs)) return "";

  const minutes = Math.floor(diffMs / 60000);
  if (language === "ar") {
    if (minutes < 1) return "الآن";
    if (minutes < 60) return `قبل ${minutes} دقيقة`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `قبل ${hours} ساعة`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `قبل ${days} يوم`;

    return date.toLocaleDateString("ar", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;

  return date.toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
