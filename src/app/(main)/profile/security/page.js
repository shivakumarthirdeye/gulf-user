"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";

import { updatePasswordApi } from "@/modules/auth/api/passwordApi";

import { useToast } from "@/context/ToastContext";
import PasswordStrengthBar from "@/modules/auth/components/PasswordStrengthBar";


const inputBaseClass =
  "w-full rounded-2xl border px-4 py-3 pl-10 pr-10 text-sm outline-none transition focus:ring-2";


const SecurityPage = () => {
  const { showToast } = useToast();
  

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showFields, setShowFields] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
 

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: "" }));
  };

  const toggleShow = (field) => {
    setShowFields((previous) => ({ ...previous, [field]: !previous[field] }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.currentPassword) {
      nextErrors.currentPassword = "Current password is required";
    }

    if (!form.newPassword) {
      nextErrors.newPassword = "New password is required";
    } else if (form.newPassword.length < 8) {
      nextErrors.newPassword = "New password must be at least 8 characters";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.newPassword)) {
      nextErrors.newPassword =
        "Password must include an uppercase letter, a lowercase letter, and a number";
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your new password";
    } else if (form.confirmPassword !== form.newPassword) {
      nextErrors.confirmPassword = "Passwords do not match";
    }

    if (form.newPassword && form.currentPassword && form.newPassword === form.currentPassword) {
      nextErrors.newPassword = "New password must be different from your current password";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      await updatePasswordApi(form);
      showToast("Password updated successfully", "success");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      const statusCode = error.response?.status;
      const message = error.response?.data?.message;

      if (statusCode === 401) {
        setErrors((previous) => ({ ...previous, currentPassword: "Current password is incorrect" }));
      } else {
        showToast(message || "Unable to update password. Please try again.", "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  

 



  const renderPasswordField = (field, label, placeholder) => (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <Lock
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type={showFields[field] ? "text" : "password"}
          value={form[field]}
          onChange={(event) => handleChange(field, event.target.value)}
          placeholder={placeholder}
          className={`${inputBaseClass} ${
            errors[field]
              ? "border-red-400 ring-2 ring-red-400/30"
              : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
          }`}
        />
        <button
          type="button"
          onClick={() => toggleShow(field)}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
          tabIndex={-1}
        >
          {showFields[field] ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {field === "newPassword" && <PasswordStrengthBar password={form.newPassword} />}

      {errors[field] && <p className="mt-1.5 text-xs font-medium text-red-600">{errors[field]}</p>}
    </div>
  );





  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Update Password</h1>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Change Password</h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {renderPasswordField("currentPassword", "Current Password", "Enter current password")}
          {renderPasswordField("newPassword", "New Password", "Enter new password")}
          {renderPasswordField("confirmPassword", "Confirm Password", "Re-enter new password")}

          <div className="mt-6">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Lock size={16} />
                  Update Password
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      
    </div>
  );
};

export default SecurityPage;
