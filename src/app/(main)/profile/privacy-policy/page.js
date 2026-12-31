"use client";

import { Hash } from "lucide-react";

import { PRIVACY_POLICY_SECTIONS } from "@/modules/auth/config/privacyPolicy.config";

const PrivacyPolicyPage = () => {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Privacy Policy</h1>

      {PRIVACY_POLICY_SECTIONS.map((section) => (
        <section
          key={section.title}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Hash size={14} />
            </span>
            <h2 className="min-w-0 break-words text-lg font-semibold text-slate-900">{section.title}</h2>
          </div>

          <div className="space-y-3">
            {section.paragraphs.map((paragraph, index) => (
              <p key={index} className="text-sm leading-6 text-slate-500">
                {paragraph}
              </p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default PrivacyPolicyPage;
