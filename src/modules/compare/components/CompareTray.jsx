"use client";

import { ArrowRight, BarChart3, Trash2, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import {
  clearCompareItems,
  COMPARE_CHANGED_EVENT,
  getCompareItems,
  removeCompareItem,
} from "../compareStorage";
import { useLanguage } from "@/context/LanguageContext";

const CompareTray = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { st } = useLanguage();
  const [items, setItems] = useState([]);

  const refreshItems = () => setItems(getCompareItems());

  useEffect(() => {
    void Promise.resolve().then(refreshItems);
    window.addEventListener(COMPARE_CHANGED_EVENT, refreshItems);
    window.addEventListener("storage", refreshItems);

    return () => {
      window.removeEventListener(COMPARE_CHANGED_EVENT, refreshItems);
      window.removeEventListener("storage", refreshItems);
    };
  }, []);

  const compareUrl = useMemo(() => {
    const ids = items.map((item) => item.id).join(",");
    return ids ? `/compare?ids=${encodeURIComponent(ids)}` : "/compare";
  }, [items]);

  if (!items.length || pathname === "/compare") return null;

  const canCompare = items.length >= 2;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-5">
      <div className="mx-auto flex max-w-[900px] items-center gap-2 rounded-2xl border border-white/15 bg-[#07111f] px-2.5 py-2 text-white shadow-2xl shadow-blue-950/25 ring-1 ring-blue-500/15 sm:gap-2.5 sm:px-3">
        <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2454ef] text-white shadow-lg shadow-blue-900/25 min-[420px]:flex">
          <BarChart3 size={18} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <p className="text-xs font-black sm:text-sm">
              {st("Compare selected vehicles")}
            </p>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-[#2454ef]">
              {items.length}/3 {st("added")}
            </span>
            <span className="hidden text-[11px] font-semibold text-slate-300 sm:inline">
              {st(canCompare ? "Ready to compare" : "Add one more from same category")}
            </span>
          </div>

          <div className="scrollbar-none mt-1.5 flex gap-1.5 overflow-x-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className="group flex min-w-0 items-center gap-1.5 rounded-lg bg-white/10 px-1.5 py-1 ring-1 ring-white/10"
              >
                <div
                  className="h-8 w-11 shrink-0 rounded-md bg-slate-800 bg-cover bg-center"
                  style={{
                    backgroundImage: item.image
                      ? `url("${item.image}")`
                      : "linear-gradient(135deg,#1d4ed8,#0f172a)",
                  }}
                />
                <span className="hidden max-w-[130px] truncate text-[11px] font-bold text-slate-100 sm:block">
                  {item.title}
                </span>
                <button
                  type="button"
                  onClick={() => removeCompareItem(item.id)}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-slate-300 hover:bg-white hover:text-red-500"
                  aria-label={`${st("Remove")} ${item.title} ${st("from comparison")}`}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={clearCompareItems}
          className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-slate-300 hover:bg-white hover:text-red-500 sm:flex"
          aria-label={st("Clear comparison")}
        >
          <Trash2 size={15} />
        </button>

        <button
          type="button"
          disabled={!canCompare}
          onClick={() => router.push(compareUrl)}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-black text-[#07111f] hover:bg-blue-50 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300 sm:px-5"
        >
          <span className="hidden min-[380px]:inline">{st("Compare")}</span>
          <span className="hidden sm:inline"> {st("Now")}</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default CompareTray;
