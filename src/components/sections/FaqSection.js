"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { API_BASE_URL } from "@/config/env";

const SECTION = "become-dealer";

export default function FaqSection() {
  const { st } = useLanguage();
  const [faqs, setFaqs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [openIndex, setOpenIndex] = useState(0);
  const baseId = useId();

  useEffect(() => {
    let cancelled = false;

    fetch(`${API_BASE_URL}/faqs?section=${SECTION}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!cancelled) setFaqs(Array.isArray(json?.items) ? json.items : []);
      })
      .catch((err) => console.error("[FaqSection] load failed", err))
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loaded && faqs.length === 0) return null;

  // ...your existing return (...) JSX, with key={faq.id ?? faq._id}

  return (
    <section className="bg-white py-10 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Header */}
        <div className="mb-6 text-center sm:mb-8">
          <h2 className="text-[1.65rem] font-bold leading-tight text-slate-900 min-[380px]:text-3xl sm:text-4xl">
            {st("Frequently Asked Questions")}
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
            {st("Everything you need to know about becoming a GulfInCart dealer.")}
          </p>
        </div>

        {/* FAQ List */}
        <div className="space-y-2.5 sm:space-y-3">
          {faqs.map((faq, index) => {
            const open = openIndex === index;
            const buttonId = `${baseId}-faq-btn-${index}`;
            const panelId = `${baseId}-faq-panel-${index}`;

            return (
              <div
                key={faq.question}
                className={`overflow-hidden rounded-xl border transition-colors sm:rounded-2xl ${
                  open ? "border-blue-200" : "border-gray-200"
                }`}
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    onClick={() => setOpenIndex(open ? -1 : index)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 sm:gap-4 sm:px-6 sm:py-4"
                  >
                    <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-slate-900 sm:text-base">
                      {st(faq.question)}
                    </span>

                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white sm:h-9 sm:w-9">
                      {open ? (
                        <ChevronUp size={17} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={17} aria-hidden="true" />
                      )}
                    </span>
                  </button>
                </h3>

                {/* Smooth open/close: grid row animates between 0fr and 1fr */}
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  aria-hidden={!open}
                  className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="break-words px-4 pb-4 text-sm leading-6 text-slate-500 sm:px-6 sm:pb-5">
                      {st(faq.answer)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
