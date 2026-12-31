"use client";

import { useLanguage } from "@/context/LanguageContext";

const FormField = ({ label, required, error, children }) => {
  const { st } = useLanguage();
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {st(label)}
        {required && <span className="ms-1 text-red-500">*</span>}
      </label>

      <div
        className={
          error
            ? "rounded-lg ring-2 ring-red-400 ring-offset-1"
            : ""
        }
      >
        {children}
      </div>

      {error && <p className="mt-1 text-xs font-medium text-red-600">{st(error)}</p>}
    </div>
  );
};

export default FormField;
