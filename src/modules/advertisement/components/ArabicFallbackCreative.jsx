import { ArrowRight, Car, Truck } from "lucide-react";

// The supplied fallback artwork has English baked into its pixels. Render the
// Arabic version as real text so it scales, reads correctly and stays accessible.
// Paid advertiser artwork continues to use the original uploaded creative.
export default function ArabicFallbackCreative({ compact = false }) {
  return (
    <span dir="rtl" className={`absolute inset-0 flex overflow-hidden bg-gradient-to-bl from-[#eef5ff] via-white to-[#dbe9ff] text-[#142b56] ${compact ? "flex-col justify-center gap-5 px-5 py-10 text-center" : "items-center justify-between gap-3 px-4 py-3 sm:px-10"}`}>
      <span aria-hidden="true" className="absolute -end-12 -top-20 h-64 w-64 rounded-full border-[28px] border-blue-100/70" />
      <span className="relative z-[1] block min-w-0">
        <span className="block text-xs font-black text-[#2454ef] sm:text-sm">GulfInCart</span>
        <span className="mt-1 block text-[clamp(14px,2.2vw,30px)] font-extrabold leading-snug">روّج لنشاطك في أنحاء الخليج</span>
        <span className="mt-1 hidden text-xs leading-relaxed text-slate-600 sm:block">تواصل مع آلاف المشترين عبر مساحاتنا الإعلانية</span>
        <span className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#2454ef] px-3 py-1.5 text-[11px] font-bold text-white sm:mt-4 sm:px-5 sm:py-2.5 sm:text-sm">
          أعلن الآن <ArrowRight size={14} />
        </span>
      </span>
      <span aria-hidden="true" className={`relative z-[1] flex shrink-0 items-end justify-center gap-2 text-[#2454ef] ${compact ? "order-first" : "opacity-70"}`}>
        <Car className="h-10 w-10 sm:h-16 sm:w-16" strokeWidth={1.3} />
        <Truck className="hidden h-16 w-16 sm:block" strokeWidth={1.3} />
      </span>
    </span>
  );
}
