"use client";

import { useLanguage } from "@/context/LanguageContext";

// A text-only React boundary: no extra DOM element, and the server render uses
// the language cookie supplied to LanguageProvider. Dynamic updates remain
// owned by React rather than being patched by a MutationObserver.
export default function LocalizedText({ children }) {
  const { st } = useLanguage();
  return typeof children === "string" ? st(children) : children;
}
