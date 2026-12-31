"use client";

import { LogOut, X } from "lucide-react";

const SignOutConfirmModal = ({
  isOpen,
  isSigningOut = false,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 px-4 py-4">
      <button
        type="button"
        aria-label="Close sign out confirmation"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-out-confirm-title"
        className="relative w-full max-w-[384px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_70px_rgba(15,23,42,0.24)]"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSigningOut}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X size={17} />
        </button>

        <div className="px-6 pb-5 pt-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500">
            <LogOut size={21} strokeWidth={2.2} />
          </span>
          <h2
            id="sign-out-confirm-title"
            className="mt-5 text-[20px] font-black leading-6 text-[#172033]"
          >
            Are you sure you want to sign out?
          </h2>
          <p className="mt-3 text-[14px] font-medium leading-6 text-[#65758f]">
            You will need to sign in again to manage listings, enquiries, saved
            vehicles, and your profile.
          </p>
        </div>

        <div className="flex gap-3 border-t border-slate-100 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSigningOut}
            className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#dfe6f1] bg-white text-[13px] font-black text-[#344054] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSigningOut}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 text-[13px] font-black text-white transition hover:bg-red-600 disabled:cursor-wait disabled:opacity-70"
          >
            <LogOut size={15} />
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      </section>
    </div>
  );
};

export default SignOutConfirmModal;
