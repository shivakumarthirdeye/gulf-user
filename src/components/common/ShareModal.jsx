"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


import { Check, Copy, Mail, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { FaTelegramPlane, FaWhatsapp } from "react-icons/fa";

const shareActions = [
  {
    key: "whatsapp",
    label: "WhatsApp",
    icon: FaWhatsapp,
    iconClassName: "bg-[#22c55e] text-white",
    getHref: ({ text, url }) =>
      `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
  },
  {
    key: "telegram",
    label: "Telegram",
    icon: FaTelegramPlane,
    iconClassName: "bg-[#0ea5e9] text-white",
    getHref: ({ text, url }) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  },
  {
    key: "email",
    label: "Email",
    icon: Mail,
    iconClassName: "bg-[#ef4444] text-white",
    getHref: ({ title, text, url }) =>
      `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
  },
];

const ShareModal = ({
  isOpen,
  onClose,
  title = "Share Listing",
  url = "",
}) => {
  const { st } = useLanguage();
  const [copied, setCopied] = useState(false);
  const safeUrl = url || (typeof window !== "undefined" ? window.location.href : "");
  const shareTitle = st(title || "GulfInCart listing");
  const shareText = useMemo(() => shareTitle, [shareTitle]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(safeUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 px-4 py-4">
      <section className="w-full max-w-[384px] overflow-hidden rounded-2xl bg-white p-6 shadow-[0_24px_70px_rgba(0,0,0,0.34)]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[19px] font-black leading-6 text-[#111827]"><LocalizedText>{"Share Listing"}</LocalizedText></h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#98a2b3] transition hover:bg-slate-50 hover:text-[#475467]"
            aria-label={st("Close share modal")}
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-[#e4eaf2] bg-[#f8fafc]">
          <div className="flex h-10 items-center gap-2 px-3">
            <p dir="ltr" className="min-w-0 flex-1 truncate text-start text-[13px] font-medium text-[#667797]">
              {safeUrl}
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-black text-[#2454ef]"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {st(copied ? "Copied" : "Copy")}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
            {shareActions.map((action) => {
              const Icon = action.icon;
              return (
                <a
                  key={action.key}
                  href={action.getHref({ title: shareTitle, text: shareText, url: safeUrl })}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-[86px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-[#e4eaf2] bg-white px-1 text-[12px] font-black text-[#344054] transition hover:border-[#2454ef] hover:text-[#2454ef]"
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full ${action.iconClassName}`}>
                    <Icon size={19} />
                  </span>
                  <LocalizedText>{action.label}</LocalizedText>
                </a>
              );
            })}
        </div>
      </section>
    </div>
  );
};

export default ShareModal;
