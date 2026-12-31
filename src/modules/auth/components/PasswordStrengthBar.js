"use client";

import { getPasswordStrength } from "../utils/passwordStrength";
import { useLanguage } from "@/context/LanguageContext";

const PasswordStrengthBar = ({ password }) => {
  const { st } = useLanguage();
  const { score, label, color } = getPasswordStrength(password);

  if (!password) return null;

  const totalSegments = 4;
  const filledSegments = Math.min(totalSegments, Math.ceil((score / 6) * totalSegments));

  return (
    <div className="mt-2">
      <div className="flex gap-1.5">
        {Array.from({ length: totalSegments }).map((_, index) => (
          <div
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
              index < filledSegments ? color : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <p
        className={`mt-1 text-xs font-medium ${
          label === "Weak" ? "text-red-600" : label === "Medium" ? "text-orange-600" : "text-emerald-600"
        }`}
      >
        {st(label)} {st("password")}
      </p>
    </div>
  );
};

export default PasswordStrengthBar;
