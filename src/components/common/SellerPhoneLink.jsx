"use client";

import { LockKeyhole, Mail, Phone } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";

export const maskSellerPhone = (number) =>
  String(number || "").replace(/\d(?=(?:\D*\d){0,3}\D*$)/g, "X");

// "johndoe@gmail.com" -> "jXXXXXX@gmail.com"
export const maskSellerEmail = (value) => {
  const str = String(value || "");
  const at = str.lastIndexOf("@");
  if (at < 1) return "";
  const local = str.slice(0, at);
  const domain = str.slice(at);
  return `${local[0]}${"X".repeat(Math.max(local.length - 1, 3))}${domain}`;
};

const SellerPhoneLink = ({
  number,
  whatsapp = false,
  email = false,
  className = "",
  compact = false,
  showMobileLabel = false,
  icon,
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const { st } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const locked = !isAuthenticated;

  // email me 'x' valid character hai, isliye x-check sirf phone/whatsapp ke liye
  const available = Boolean(number) && (email || !/[xX]/.test(number));

  const loginHref = `/login?redirect=${encodeURIComponent(pathname)}`;
  const href = locked
    ? loginHref
    : available
      ? email
        ? `mailto:${number}`
        : whatsapp
          ? `https://wa.me/${String(number).replace(/\D/g, "")}`
          : `tel:${number}`
      : undefined;

  const label = st(email ? "Email Seller" : whatsapp ? "WhatsApp" : "Call Seller");

  const maskedValue = email
    ? maskSellerEmail(number) || "XXXX@XXXX.com"
    : maskSellerPhone(number) || "XXXX";

  const defaultIcon = email ? (
    <Mail size={14} className="shrink-0" />
  ) : (
    <Phone size={20} className="shrink-0" />
  );

  return (
    <a
      href={isLoading ? undefined : href}
      target={!locked && available && whatsapp ? "_blank" : undefined}
      rel={!locked && available && whatsapp ? "noreferrer" : undefined}
      aria-disabled={isLoading || (!locked && !available)}
      aria-label={locked ? `${st("Sign in to contact seller")} — ${label}` : label}
      onClick={(event) => {
        if (isLoading || (!locked && !available)) {
          event.preventDefault();
        } else if (locked) {
          event.preventDefault();
          router.push(
            `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`
          );
        }
      }}
      className={`${className} transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${locked ? "cursor-pointer hover:ring-2 hover:ring-blue-200" : ""}`}
    >
      {icon || defaultIcon}
      <span className="min-w-0 text-center">
        {showMobileLabel && (
          <span className="block sm:hidden">{label}</span>
        )}
        <span className={showMobileLabel ? "hidden truncate sm:block" : "block truncate"} dir="ltr">
          {locked ? maskedValue : compact ? label : number || label}
        </span>
      </span>
      {locked && compact ? <LockKeyhole size={12} className="shrink-0" /> : null}
    </a>
  );
};

export default SellerPhoneLink;
