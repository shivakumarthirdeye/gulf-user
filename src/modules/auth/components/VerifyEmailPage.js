"use client";

import { CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ROUTES } from "@/constants/routes";
import { verifyEmailApi } from "@/modules/auth/api/authApi";
import PasswordStrengthBar from "@/modules/auth/components/PasswordStrengthBar";

const PasswordInput = ({
  autoComplete,
  label,
  onChange,
  placeholder,
  setVisible,
  value,
  visible,
}) => (
  <label className="block">
    <span className="text-sm font-semibold text-slate-800">{label}</span>
    <span className="mt-2 flex h-12 items-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition focus-within:border-[#116b64] focus-within:ring-4 focus-within:ring-teal-100">
      <span className="flex h-full w-11 items-center justify-center border-r border-slate-100 text-slate-400">
        <LockKeyhole size={17} />
      </span>
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-full min-w-0 flex-1 px-3 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="flex h-full w-11 items-center justify-center text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  </label>
);

const VerifyEmailPage = () => {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email...");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyEmail = async () => {
      if (!token) {
        setStatus("error");
        setMessage("Verification token is missing.");
        return;
      }

      try {
        const result = await verifyEmailApi({ token });

        if (isMounted) {
          if (result?.requiresPasswordSetup) {
            setStatus("password");
            setMessage("Set your password to finish verifying your account.");
          } else {
            setStatus("success");
            setMessage("Email verified successfully. You can continue signing in.");
          }
        }
      } catch (error) {
        if (isMounted) {
          setStatus("error");
          setMessage(
            error.response?.data?.message ||
              error.message ||
              "Unable to verify email. Please request a new link."
          );
        }
      }
    };

    verifyEmail();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const handlePasswordSetup = async (event) => {
    event.preventDefault();

    if (!password || password !== confirmPassword) {
      setStatus("password");
      setMessage("Password and confirm password must match.");
      return;
    }

    try {
      setStatus("loading");
      setMessage("Setting your password...");
      await verifyEmailApi({
        token,
        password,
        confirmPassword,
      });
      setStatus("success");
      setMessage("Email verified successfully. You can continue signing in.");
    } catch (error) {
      setStatus("password");
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to set password. Please try again."
      );
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eef3f8] px-4 py-10 text-slate-950">
      <section className="w-full max-w-[460px] rounded-[28px] border border-white/80 bg-white p-6 text-center shadow-2xl shadow-slate-300/70 sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f3fbfa]">
          {status === "loading" && (
            <LoaderCircle size={30} className="animate-spin text-[#116b64]" />
          )}
          {(status === "success" || status === "password") && (
            <CheckCircle2 size={34} className="text-[#116b64]" />
          )}
          {status === "error" && <XCircle size={34} className="text-red-600" />}
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-[#070c18]">
          {status === "success"
            ? "Email verified"
            : status === "password"
              ? "Create your password"
            : status === "error"
              ? "Verification failed"
              : "Please wait"}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
          {message}
        </p>

        {status === "password" ? (
          <form onSubmit={handlePasswordSetup} className="mt-7 space-y-5 text-left">
            <div>
              <PasswordInput
                label="Password"
                value={password}
                visible={showPassword}
                setVisible={setShowPassword}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a strong password"
                autoComplete="new-password"
              />
              <PasswordStrengthBar password={password} />
            </div>

            <PasswordInput
              label="Confirm Password"
              value={confirmPassword}
              visible={showConfirmPassword}
              setVisible={setShowConfirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
            />

            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
              Use at least 8 characters with an uppercase letter, number, and special character.
            </p>

            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#070c18] text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
            >
              Verify and continue
            </button>
          </form>
        ) : (
          <Link
            href={ROUTES.LOGIN}
            className="mt-7 flex h-12 w-full items-center justify-center rounded-xl bg-[#070c18] text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
          >
            Back to sign in
          </Link>
        )}
      </section>
    </main>
  );
};

export default VerifyEmailPage;
