"use client";

import LocalizedText from "@/components/i18n/LocalizedText";

import {
  ArrowLeft,
  CircleCheck,
  Eye,
  EyeOff,
  Info,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  RefreshCw,
  Star,
  User,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getCountryCallingCode } from "libphonenumber-js";

import CountryCodeSelect from "@/components/common/CountryCodeSelect";
import CountryFlag from "@/components/common/CountryFlag";
import { DEALER_DASHBOARD_URL } from "@/config/env";
import { ROUTES } from "@/constants/routes";
import { getUiAssetUrl } from "@/utils/uiAssets";
import {
  forgotPasswordApi,
  registerUserApi,
  resendRegistrationOtpApi,
  completeRegistrationApi,
  resetPasswordApi,
  sendEmailVerificationApi,
  verifyPasswordOtpApi,
} from "@/modules/auth/api/authApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { saveVehicleApi } from "@/modules/savedVehicles/api/savedVehicleApi";
import { consumePendingSavedVehicle } from "@/modules/savedVehicles/utils/pendingSavedVehicle";

const loginInitialState = {
  email: "",
  countryIso: "BH",
  countryCode: "+973",
  phone: "",
  password: "",
};

const registerInitialState = {
  fullName: "",
  email: "",
  countryIso: "BH",
  countryCode: "+973",
  phone: "",
  password: "",
  confirmPassword: "",
  acceptedTerms: false,
};

const forgotInitialState = {
  email: "",
  countryIso: "BH",
  countryCode: "+973",
  phone: "",
  password: "",
  confirmPassword: "",
};

const getErrorMessage = (error, fallback) => {
  return error.response?.data?.message || error.message || fallback;
};

const gccCountries = [
  { name: "Bahrain", iso2: "BH" },
  { name: "Saudi Arabia", iso2: "SA" },
  { name: "United Arab Emirates", iso2: "AE" },
  { name: "Qatar", iso2: "QA" },
  { name: "Kuwait", iso2: "KW" },
  { name: "Oman", iso2: "OM" },
];

const mobileNationalMaxLengths = {
  AE: 9,
  BH: 8,
  KW: 8,
  OM: 8,
  QA: 8,
  SA: 9,
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,100}$/;
const specialCharacterPattern = /[^A-Za-z0-9]/;

const getCallingCode = (countryIso) => `+${getCountryCallingCode(countryIso)}`;

const getMobileMaxLength = (countryIso) => {
  return mobileNationalMaxLengths[countryIso] || 15;
};

const normalizePhoneInput = (phone, countryIso) => {
  return String(phone || "")
    .replace(/\D/g, "")
    .slice(0, getMobileMaxLength(countryIso));
};

const validateMobileNumber = (phone, countryIso) => {
  const normalizedPhone = normalizePhoneInput(phone, countryIso);
  const expectedLength = getMobileMaxLength(countryIso);

  if (normalizedPhone.length !== expectedLength) {
    return `Phone number must be ${expectedLength} digits for the selected country`;
  }

  return "";
};

const validatePassword = (password) => {
  if (!password) return "Password is required";
  if (!passwordPattern.test(password)) {
    return "Password must be 8+ characters with uppercase, number, and special character";
  }

  return "";
};

const getPasswordRequirements = (password) => [
  {
    label: "8+ characters",
    isValid: password.length >= 8,
  },
  {
    label: "Uppercase letter",
    isValid: /[A-Z]/.test(password),
  },
  {
    label: "Number",
    isValid: /\d/.test(password),
  },
  {
    label: "Special character",
    isValid: specialCharacterPattern.test(password),
  },
];

const buildPhoneContact = ({ countryCode, phone }) =>
  `${countryCode} ${phone.trim()}`.trim();

const getSafeRedirectPath = (redirectValue) => {
  if (!redirectValue) {
    return ROUTES.HOME;
  }

  if (redirectValue.startsWith("/")) {
    // A second slash or backslash can turn a relative path into an external URL.
    return /^\/[\t\n\r]*[/\\]/.test(redirectValue) ? ROUTES.HOME : redirectValue;
  }

  try {
    const destination = new URL(redirectValue);
    const dealerOrigin = new URL(DEALER_DASHBOARD_URL).origin;
    if (
      ["http:", "https:"].includes(destination.protocol) &&
      destination.origin === dealerOrigin &&
      !destination.username &&
      !destination.password
    ) {
      return destination.href;
    }
  } catch {
    return ROUTES.HOME;
  }

  return ROUTES.HOME;
};

const AuthSidePanel = ({ variant = "login" }) => {
  const backgroundImage =
    variant === "register" ? "/images/auth-login-bg-1.png" : "/images/auth-login-bg.png";

  return (
    <aside className="relative hidden overflow-hidden bg-[#070c18] px-8 py-7 text-white lg:flex lg:flex-col">
      <Image
        src={backgroundImage}
        alt=""
        fill
        priority
        sizes="460px"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-[#070c18]/28" />
      <div className="absolute -right-20 top-12 h-80 w-80 rounded-full border border-white/10" />
      <div className="absolute right-10 top-20 h-56 w-56 rounded-full border border-white/10" />
      <div className="absolute -bottom-28 left-0 h-72 w-72 rounded-full border border-white/10" />

      <div className="relative z-10 flex items-center gap-4">
        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
          <Image
            src="/logo-for-favicon.png"
            alt="GulfInCart Logo"
            width={40}
            height={40}
            className="h-full w-full object-contain"
          />
        </span>
        <div>
          <p className="text-lg font-bold">GulfInCart</p>
          <p className="text-sm text-slate-300"><LocalizedText>Automotive Marketplace</LocalizedText></p>
        </div>
      </div>

      <div className="relative z-10 my-auto max-w-xl">
        <h1 className="text-3xl font-light leading-tight">
          <span className="font-bold"><LocalizedText>The marketplace</LocalizedText></span>
          <br />
          <LocalizedText>that moves the Gulf</LocalizedText>
        </h1>
      </div>

      <div className="relative z-10 max-w-xl rounded-xl border border-white/25 bg-white/8 p-4 shadow-xl backdrop-blur-sm">
        <div className="flex gap-1 text-amber-400">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} size={14} fill="currentColor" />
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          <LocalizedText>{'"I like how GulfInCart brings different vehicle categories together in one place. The layout makes it convenient to explore available options."'}</LocalizedText>
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Image
            src={getUiAssetUrl("ui/testimoials/dr-fakkirsab-bahrain.webp")}
            alt="Dr Fakkirsab"
            width={40}
            height={40}
            className="h-10 w-10 rounded-full object-cover object-top"
          />
          <div>
            <p className="text-sm font-semibold text-white">
              Dr Fakkirsab
            </p>
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <CountryFlag countryIso="BH" className="h-3 w-[18px] shrink-0" />
              Bahrain
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};

const TextInput = ({
  icon: Icon,
  id,
  label,
  name,
  onChange,
  placeholder,
  type = "text",
  value,
  disabled,
  right,
  error,
}) => {
  const isEmailInput = type === "email" || name === "email";
  const labelClassName = error
    ? "mb-1.5 block text-xs font-semibold text-red-600"
    : "mb-1.5 block text-xs font-semibold text-slate-700";
  const iconClassName = error
    ? "absolute left-4 top-1/2 -translate-y-1/2 text-red-500"
    : "absolute left-4 top-1/2 -translate-y-1/2 text-slate-400";
  const inputClassName = error
    ? "h-10 w-full rounded-xl border border-red-300 bg-white pl-11 pr-11 text-xs text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-slate-100"
    : "h-10 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-11 text-xs text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-300 focus:ring-4 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100";

  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <div className="relative">
        <Icon size={16} className={iconClassName} />
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoCapitalize={isEmailInput ? "none" : undefined}
          spellCheck={isEmailInput ? false : undefined}
          disabled={disabled}
          className={inputClassName}
        />
        {right}
      </div>
    </div>
  );
};

const PasswordInput = ({
  id,
  label,
  name,
  onChange,
  placeholder,
  value,
  disabled,
  error,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div>
      <TextInput
        id={id}
        label={label}
        name={name}
        icon={LockKeyhole}
        type={isVisible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        error={error}
        right={
          <button
            type="button"
            onClick={() => setIsVisible((previousValue) => !previousValue)}
            disabled={disabled}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-950"
            aria-label={isVisible ? "Hide password" : "Show password"}
          >
            {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        }
      />
    </div>
  );
};

const PasswordRequirements = ({ password }) => (
  <div className="rounded-xl bg-slate-50 px-4 py-2.5">
    <p className="text-xs font-semibold text-slate-700">
      Password requirements:
    </p>
    <div className="mt-1.5 grid grid-cols-1 gap-1 text-xs text-slate-400 sm:grid-cols-2">
      {getPasswordRequirements(password).map((requirement) => (
        <span key={requirement.label} className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              requirement.isValid ? "bg-emerald-500" : "bg-red-500"
            }`}
          />
          {requirement.label}
        </span>
      ))}
    </div>
  </div>
);

const Alert = ({ children, tone = "error" }) => {
  const styles =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 shadow-emerald-900/10"
      : "border-red-200 bg-red-50 text-red-700 shadow-red-900/10";

  return (
    <div
      role="status"
      className={`rounded-xl border px-4 py-3 text-xs font-semibold leading-5 shadow-xl backdrop-blur ${styles}`}
    >
      {children}
    </div>
  );
};

const PrimaryButton = ({ children, disabled, type = "button", onClick }) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#070c18] px-4 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
};

const OtpInput = ({ value, onChange, disabled, error }) => {
  const inputsRef = useRef([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");
  const inputClassName = error
    ? "h-12 rounded-xl border border-red-300 text-center text-lg font-semibold outline-none focus:border-red-400 focus:ring-4 focus:ring-red-100 disabled:bg-slate-100"
    : "h-12 rounded-xl border border-slate-200 text-center text-lg font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100";

  const updateDigit = (index, nextValue) => {
    const digit = nextValue.replace(/\D/g, "").slice(-1);
    const nextDigits = [...digits];
    nextDigits[index] = digit || " ";
    onChange(nextDigits.join("").replace(/\s/g, ""));

    if (digit && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputsRef.current[index] = element;
          }}
          value={digit.trim()}
          onChange={(event) => updateDigit(index, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !digit.trim() && index > 0) {
              inputsRef.current[index - 1]?.focus();
            }
          }}
          disabled={disabled}
          inputMode="numeric"
          className={inputClassName}
        />
      ))}
    </div>
  );
};

const StepIndicator = ({ step }) => {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold sm:gap-8">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#070c18] text-white">
          1
        </span>
        <span>Personal Info</span>
      </div>
      <div className="flex items-center gap-3 text-slate-400">
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full ${
            step === 2 ? "bg-[#070c18] text-white" : "bg-slate-100"
          }`}
        >
          2
        </span>
        <span className={step === 2 ? "text-slate-950" : ""}>Security</span>
      </div>
    </div>
  );
};

const LoginForm = ({ initialMode = "login" }) => {
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [mode, setMode] = useState(initialMode);
  const [loginType, setLoginType] = useState("email");
  const [registerStep, setRegisterStep] = useState(1);
  const [loginForm, setLoginForm] = useState(loginInitialState);
  const [registerForm, setRegisterForm] = useState(registerInitialState);
  const [forgotForm, setForgotForm] = useState(forgotInitialState);
  const [otp, setOtp] = useState("");
  const [registrationSession, setRegistrationSession] = useState(null);
  const [registrationDevOtp, setRegistrationDevOtp] = useState("");
  const [registrationEmailSent, setRegistrationEmailSent] = useState(true);
  const [resetToken, setResetToken] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [createAccountHighlight, setCreateAccountHighlight] = useState(0);
  const [successMessage, setSuccessMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [otpSeconds, setOtpSeconds] = useState(56);
  const [forgotType, setForgotType] = useState("email");
  const [devForgotOtp, setDevForgotOtp] = useState("");

  const redirectTo = getSafeRedirectPath(searchParams.get("redirect"));

  useEffect(() => {
    if (!createAccountHighlight) return undefined;
    const timeoutId = window.setTimeout(() => setCreateAccountHighlight(0), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [createAccountHighlight]);

  useEffect(() => {
    // Restore only the opaque session and contact details; passwords never enter storage.
    try {
      const saved = JSON.parse(sessionStorage.getItem("registrationSession") || "null");
      if (saved?.expiresAt > Date.now() && /^[a-f0-9]{64}$/.test(saved.registrationToken)) {
        queueMicrotask(() => {
          setRegistrationSession(saved);
          setRegisterForm((previous) => ({ ...previous, email: saved.email }));
          setOtpSeconds(Math.max(0, Math.ceil((saved.resendAt - Date.now()) / 1000)));
          setMode("registerOtp");
        });
      } else {
        sessionStorage.removeItem("registrationSession");
      }
    } catch { /* Storage can be unavailable in private browsing. */ }
  }, []);

  const rememberRegistration = (result) => {
    const session = {
      registrationToken: result.registrationToken,
      // "sms" (default) or "email" (SMS failed, or the user chose email).
      channel: result.channel === "email" ? "email" : "sms",
      smsFailed: result.fallbackReason === "sms_failed",
      phone: result.phone,
      email: result.email,
      expiresAt: result.sessionExpiresAt,
      resendAt: result.resendAt,
    };
    setRegistrationSession(session);
    setRegistrationDevOtp(result.otp || "");
    setOtpSeconds(result.resendAfterSeconds);
    try { sessionStorage.setItem("registrationSession", JSON.stringify(session)); } catch {}
  };

  const verifyRegistrationOtp = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setValidationError("register.otp", "Enter the 6-digit OTP");
      return;
    }
    try {
      setIsSubmitting(true);
      clearMessages();
      const result = await completeRegistrationApi({ registrationToken: registrationSession.registrationToken, otp });
      try { sessionStorage.removeItem("registrationSession"); } catch {}
      if (result.emailVerified) {
        // Verified with the email code: the account is ready, no verification link needed.
        setLoginForm((previous) => ({ ...previous, email: String(result.email || "").toLowerCase(), password: "" }));
        setLoginType("email");
        setRegisterForm(registerInitialState);
        setRegisterStep(1);
        setRegistrationSession(null);
        setRegistrationDevOtp("");
        switchMode("login", false);
        setSuccessMessage("Email verified. Your account is ready, please sign in.");
        return;
      }
      setRegisterForm((previous) => ({ ...previous, email: result.email, password: "", confirmPassword: "" }));
      setRegistrationEmailSent(result.emailSent !== false);
      setRegistrationSession(null);
      setRegistrationDevOtp("");
      switchMode("emailCheck");
      if (result.emailSent === false) setErrorMessage("Phone verified, but the email could not be sent. Use Resend Email below.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Unable to verify the code. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // channel: keep the current one for "Resend OTP", or "email" for "send to my email instead".
  const resendRegistrationOtp = async (channel = registrationSession?.channel || "sms") => {
    try {
      setIsSubmitting(true);
      clearMessages();
      const result = await resendRegistrationOtpApi({ registrationToken: registrationSession.registrationToken, channel });
      rememberRegistration(result);
      setOtp("");
      setSuccessMessage(result.channel === "email"
        ? "A new code has been sent to your email."
        : "A new OTP has been sent to your phone.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Unable to resend OTP. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };


  useEffect(() => {
    if (mode !== "forgotOtp" && mode !== "registerOtp") return undefined;

    const intervalId = window.setInterval(() => {
      setOtpSeconds((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [mode]);

  useEffect(() => {
    if (!errorMessage && !successMessage) return undefined;

    const timeoutId = window.setTimeout(() => {
      setErrorMessage("");
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [errorMessage, successMessage]);

  const clearMessages = () => {
    setErrorMessage("");
    setSuccessMessage("");
    setFieldErrors({});
  };

  const setValidationError = (field, message) => {
    setFieldErrors({ [field]: true });
    setErrorMessage(message);
  };

  const getForgotContact = () => {
    if (forgotType === "email") {
      return forgotForm.email.trim().toLowerCase();
    }

    return buildPhoneContact(forgotForm);
  };

  const updateLoginForm = (event) => {
    const { name, value } = event.target;
    const nextValue = name === "email" ? value.toLowerCase() : value;

    setLoginForm((previousData) => {
      if (name === "countryIso") {
        return {
          ...previousData,
          countryIso: value,
          countryCode: getCallingCode(value),
          phone: normalizePhoneInput(previousData.phone, value),
        };
      }

      if (name === "phone") {
        return {
          ...previousData,
          phone: normalizePhoneInput(value, previousData.countryIso),
        };
      }

      return { ...previousData, [name]: nextValue };
    });
    clearMessages();
  };

  const updateRegisterForm = (event) => {
    const { checked, name, type, value } = event.target;
    const nextValue = name === "email" ? value.toLowerCase() : value;

    setRegisterForm((previousData) => {
      if (type === "checkbox") {
        return { ...previousData, [name]: checked };
      }

      if (name === "countryIso") {
        return {
          ...previousData,
          countryIso: value,
          countryCode: getCallingCode(value),
          phone: normalizePhoneInput(previousData.phone, value),
        };
      }

      if (name === "phone") {
        return {
          ...previousData,
          phone: normalizePhoneInput(value, previousData.countryIso),
        };
      }

      return { ...previousData, [name]: nextValue };
    });
    clearMessages();
  };

  const updateForgotForm = (event) => {
    const { name, value } = event.target;
    const nextValue = name === "email" ? value.toLowerCase() : value;
    setForgotForm((previousData) => {
      if (name === "countryIso") {
        return {
          ...previousData,
          countryIso: value,
          countryCode: getCallingCode(value),
          phone: normalizePhoneInput(previousData.phone, value),
        };
      }

      if (name === "phone") {
        return {
          ...previousData,
          phone: normalizePhoneInput(value, previousData.countryIso),
        };
      }

      return { ...previousData, [name]: nextValue };
    });
    clearMessages();
  };

  const switchMode = (nextMode, shouldClearMessages = true) => {
    setCreateAccountHighlight(0);
    if (shouldClearMessages) {
      clearMessages();
    }
    if (nextMode === "forgotOtp") {
      setOtpSeconds(56);
    }
    if (nextMode !== "resetPassword") {
      setOtp("");
    }
    if (nextMode === "forgot") {
      setDevForgotOtp("");
    }
    setMode(nextMode);
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setCreateAccountHighlight(0);

    const identifier =
      loginType === "email"
        ? loginForm.email.trim()
        : `${loginForm.countryCode} ${loginForm.phone.trim()}`.trim();

    if (loginType === "phone" && !loginForm.phone.trim()) {
      setValidationError("login.phone", "Phone is required");
      return;
    }

    if (!identifier) {
      setValidationError(
        `login.${loginType}`,
        `${loginType === "email" ? "Email" : "Phone"} is required`
      );
      return;
    }

    if (loginType === "email" && !emailPattern.test(identifier)) {
      setValidationError("login.email", "Please enter a valid email address");
      return;
    }

    if (
      loginType === "phone" &&
      !/^\+?[0-9\s()-]{6,20}$/.test(identifier)
    ) {
      setValidationError("login.phone", "Please enter a valid phone number");
      return;
    }

    if (!loginForm.password) {
      setValidationError("login.password", "Password is required");
      return;
    }

    try {
      setIsSubmitting(true);
      clearMessages();

      await login({
        loginType,
        email: loginType === "email" ? identifier.toLowerCase() : undefined,
        phone: loginType === "phone" ? identifier : undefined,
        password: loginForm.password,
      });

      const pendingSavedVehicle = consumePendingSavedVehicle();

      if (pendingSavedVehicle?.listingId) {
        try {
          await saveVehicleApi(pendingSavedVehicle.listingId);
        } catch {
          // Login should still complete if the listing was removed or already unavailable.
        }
      }

      window.location.assign(redirectTo);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Unable to login. Please try again."));
      if (error.response?.data?.details?.code === "ACCOUNT_NOT_FOUND") {
        setCreateAccountHighlight((previous) => previous + 1);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterPersonalSubmit = (event) => {
    event.preventDefault();

    if (!registerForm.fullName.trim()) {
      setValidationError("register.fullName", "Full name is required");
      return;
    }

    if (!registerForm.email.trim()) {
      setValidationError("register.email", "Email is required");
      return;
    }

    if (!emailPattern.test(registerForm.email.trim())) {
      setValidationError("register.email", "Please enter a valid email address");
      return;
    }

    const phoneError = validateMobileNumber(
      registerForm.phone.trim(),
      registerForm.countryIso
    );

    if (phoneError) {
      setValidationError("register.phone", phoneError);
      return;
    }

    clearMessages();
    setRegisterStep(2);
  };

  const handleRegisterSecuritySubmit = async (event) => {
    event.preventDefault();

    const passwordError = validatePassword(registerForm.password);

    if (passwordError) {
      setValidationError("register.password", passwordError);
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      setValidationError("register.confirmPassword", "Passwords do not match");
      return;
    }

    if (!registerForm.acceptedTerms) {
      setValidationError(
        "register.acceptedTerms",
        "Please accept the Terms of Service and Privacy Policy"
      );
      return;
    }

    try {
      setIsSubmitting(true);
      clearMessages();

      const result = await registerUserApi({
        name: registerForm.fullName.trim(),
        fullName: registerForm.fullName.trim(),
        email: registerForm.email.trim().toLowerCase(),
        countryIso: registerForm.countryIso,
        countryCode: registerForm.countryCode,
        phone: registerForm.phone.trim(),
        password: registerForm.password,
        confirmPassword: registerForm.confirmPassword,
      });

      rememberRegistration(result);
      switchMode("registerOtp");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to create account. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const startForgotPassword = async (event) => {
    event.preventDefault();

    const contact = getForgotContact();

    if (forgotType === "email" && !contact) {
      setValidationError("forgot.email", "Email is required");
      return;
    }

    if (forgotType === "email" && !emailPattern.test(contact)) {
      setValidationError("forgot.email", "Please enter a valid email address");
      return;
    }

    if (forgotType === "phone") {
      const phoneError = validateMobileNumber(
        forgotForm.phone.trim(),
        forgotForm.countryIso
      );

      if (phoneError) {
        setValidationError("forgot.phone", phoneError);
        return;
      }
    }

    if (!contact) {
      setValidationError("forgot.email", "Email or phone number is required");
      return;
    }

    try {
      setIsSubmitting(true);
      clearMessages();
      const result = await forgotPasswordApi({ contact });
      setDevForgotOtp(result?.otp || "");
      switchMode("forgotOtp");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to send OTP. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const verifyForgotOtp = async (event) => {
    event.preventDefault();

    if (otp.length !== 6) {
      setValidationError("forgot.otp", "Enter the 6-digit OTP");
      return;
    }

    try {
      setIsSubmitting(true);
      clearMessages();
      const result = await verifyPasswordOtpApi({
        contact: getForgotContact(),
        otp,
      });
      setResetToken(result.resetToken || result.token || "");
      switchMode("resetPassword");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Invalid OTP. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitResetPassword = async (event) => {
    event.preventDefault();

    const passwordError = validatePassword(forgotForm.password);

    if (passwordError) {
      setValidationError("forgot.password", passwordError);
      return;
    }

    if (forgotForm.password !== forgotForm.confirmPassword) {
      setValidationError("forgot.confirmPassword", "Passwords do not match");
      return;
    }

    try {
      setIsSubmitting(true);
      clearMessages();
      const resetPayload = {
        contact: getForgotContact(),
        resetToken,
        password: forgotForm.password,
        confirmPassword: forgotForm.confirmPassword,
      };

      if (!resetToken) {
        resetPayload.otp = otp;
      }

      await resetPasswordApi(resetPayload);
      setForgotForm(forgotInitialState);
      switchMode("passwordUpdated");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to reset password. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendEmail = async () => {
    try {
      setIsSubmitting(true);
      clearMessages();
      await sendEmailVerificationApi({
        email: registerForm.email.trim().toLowerCase(),
      });
      setRegistrationEmailSent(true);
      setSuccessMessage("Verification email sent again.");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to resend email. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderLogin = () => (
    <>
      <div className="text-center">
        <h2 className="text-2xl font-bold text-[#070c18] sm:text-3xl">
          Sign in
        </h2>
        <p className="mt-3 text-sm text-slate-500">
          Welcome back - sign in to your GulfInCart account
        </p>
      </div>

      <div className="mt-5 grid h-10 grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-500">
        {["email", "phone"].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              setLoginType(type);
              clearMessages();
            }}
            className={`flex items-center justify-center gap-2 rounded-lg ${
              loginType === type ? "bg-white text-slate-950 shadow-sm" : ""
            }`}
          >
            {type === "email" ? <Mail size={15} /> : <Phone size={15} />}
            {type === "email" ? "Email" : "Phone"}
          </button>
        ))}
      </div>

      <form onSubmit={handleLoginSubmit} className="mt-7 space-y-3" noValidate>
        {loginType === "email" ? (
          <TextInput
            id="email"
            name="email"
            label="Email address"
            icon={Mail}
            type="email"
            value={loginForm.email}
            onChange={updateLoginForm}
            placeholder="you@example.com"
            disabled={isSubmitting}
            error={fieldErrors["login.email"]}
          />
        ) : (
          <div>
            <label
              htmlFor="phone"
              className={`mb-1.5 block text-xs font-semibold ${
                fieldErrors["login.phone"] ? "text-red-600" : "text-slate-700"
              }`}
            >
              Phone number
            </label>
            <div
              className={`flex h-10 overflow-visible rounded-xl border bg-white focus-within:ring-4 ${
                fieldErrors["login.phone"]
                  ? "border-red-300 focus-within:border-red-400 focus-within:ring-red-100"
                  : "border-slate-200 focus-within:border-slate-300 focus-within:ring-slate-100"
              }`}
            >
              <CountryCodeSelect
                countries={gccCountries}
                value={loginForm.countryIso}
                onChange={(countryIso) =>
                  updateLoginForm({ target: { name: "countryIso", value: countryIso } })
                }
                getCallingCode={getCallingCode}
                disabled={isSubmitting}
                className="w-[104px] shrink-0 border-r border-slate-200 sm:w-[118px]"
              />
              <input
                id="phone"
                name="phone"
                type="tel"
                value={loginForm.phone}
                onChange={updateLoginForm}
                inputMode="numeric"
                maxLength={getMobileMaxLength(loginForm.countryIso)}
                placeholder="7767754397"
                disabled={isSubmitting}
                className="min-w-0 flex-1 rounded-r-xl px-4 text-xs text-slate-950 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>
          </div>
        )}

        <PasswordInput
          id="password"
          name="password"
          label="Password"
          value={loginForm.password}
          onChange={updateLoginForm}
          placeholder="Enter password"
          disabled={isSubmitting}
          error={fieldErrors["login.password"]}
        />

        <div className="flex items-center justify-between gap-3 text-xs">
          <label className="flex items-center gap-3 font-medium text-slate-600">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-slate-300 text-[#070c18] focus:ring-slate-200"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={() => {
              setForgotType(loginType);
              setForgotForm((previousData) => ({
                ...previousData,
                email: loginForm.email,
                countryIso: loginForm.countryIso,
                countryCode: loginForm.countryCode,
                phone: loginForm.phone,
              }));
              switchMode("forgot");
            }}
            className="font-semibold text-[#070c18]"
          >
            Forgot password?
          </button>
        </div>

        <PrimaryButton type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
          {isSubmitting ? "Signing in..." : "Sign in"}
        </PrimaryButton>
      </form>

      <div className="mt-10">
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          or continue with
          <span className="h-px flex-1 bg-slate-200" />
        </div>
        <p className="mt-5 text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`rounded px-1 py-0.5 font-bold text-[#070c18] ${
              createAccountHighlight
                ? "animate-pulse bg-amber-200 ring-2 ring-amber-400 [animation-duration:800ms] motion-reduce:animate-none"
                : ""
            }`}
          >
            Create account
          </button>
        </p>
        <Link
          href={ROUTES.HOME}
          className="mt-3 block text-center text-xs font-semibold text-slate-400 hover:text-slate-700"
        >
        <LocalizedText>Continue as guest</LocalizedText>
        </Link>
      </div>
    </>
  );

  const renderRegister = () => (
    <>
      <h2
        className={`text-center font-bold text-[#070c18] ${
          registerStep === 2 ? "text-2xl sm:text-[28px]" : "text-2xl sm:text-3xl"
        }`}
      >
        {registerStep === 1 ? "Create New Account" : "Create New Password"}
      </h2>
      <button
        type="button"
        onClick={() => {
          if (registerStep === 2) {
            setRegisterStep(1);
            clearMessages();
          } else {
            switchMode("login");
          }
        }}
        className={`flex items-center gap-2 text-xs font-semibold text-slate-500 ${
          registerStep === 2 ? "mt-4" : "mt-8"
        }`}
      >
        <ArrowLeft size={15} />
        Back
      </button>
      {registerStep === 1 && (
        <div className="mt-7">
          <StepIndicator step={registerStep} />
        </div>
      )}

      {registerStep === 1 ? (
        <form
          onSubmit={handleRegisterPersonalSubmit}
          className="mt-7 space-y-3"
          noValidate
        >
          <TextInput
            id="fullName"
            name="fullName"
            label="Full Name"
            icon={User}
            value={registerForm.fullName}
            onChange={updateRegisterForm}
            placeholder="Mohammed Al-Rashid"
            disabled={isSubmitting}
            error={fieldErrors["register.fullName"]}
          />
          <TextInput
            id="registerEmail"
            name="email"
            label="Email Address"
            icon={Mail}
            type="email"
            value={registerForm.email}
            onChange={updateRegisterForm}
            placeholder="you@example.com"
            disabled={isSubmitting}
            error={fieldErrors["register.email"]}
          />
          <div>
            <label
              className={`mb-1.5 block text-xs font-semibold ${
                fieldErrors["register.phone"] ? "text-red-600" : "text-slate-700"
              }`}
            >
              Phone Number
            </label>
            <div className="grid gap-2 min-[420px]:grid-cols-[175px_1fr]">
              <CountryCodeSelect
                countries={gccCountries}
                value={registerForm.countryIso}
                onChange={(countryIso) =>
                  updateRegisterForm({ target: { name: "countryIso", value: countryIso } })
                }
                getCallingCode={getCallingCode}
                disabled={isSubmitting}
                className={`h-10 rounded-xl border ${
                  fieldErrors["register.phone"] ? "border-red-300" : "border-slate-200"
                }`}
                placement="top"
              />
              <input
                name="phone"
                type="tel"
                value={registerForm.phone}
                onChange={updateRegisterForm}
                inputMode="numeric"
                maxLength={getMobileMaxLength(registerForm.countryIso)}
                placeholder="7767754397"
                className={`h-10 rounded-xl border px-4 text-xs outline-none focus:ring-4 ${
                  fieldErrors["register.phone"]
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                    : "border-slate-200 focus:ring-slate-100"
                }`}
              />
            </div>
          </div>
          <PrimaryButton type="submit" disabled={isSubmitting}>
            Continue
          </PrimaryButton>
        </form>
      ) : (
        <form
          onSubmit={handleRegisterSecuritySubmit}
          className="mt-4 space-y-2.5"
          noValidate
        >
          <PasswordInput
            id="registerPassword"
            name="password"
            label="Password"
            value={registerForm.password}
            onChange={updateRegisterForm}
            placeholder="Create a strong password"
            disabled={isSubmitting}
            error={fieldErrors["register.password"]}
          />
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm Password"
            value={registerForm.confirmPassword}
            onChange={updateRegisterForm}
            placeholder="Re-enter your password"
            disabled={isSubmitting}
            error={fieldErrors["register.confirmPassword"]}
          />
          <PasswordRequirements password={registerForm.password} />
          <label
            className={`flex items-start gap-3 text-xs font-medium leading-5 ${
              fieldErrors["register.acceptedTerms"]
                ? "text-red-600"
                : "text-slate-600"
            }`}
          >
            <input
              type="checkbox"
              name="acceptedTerms"
              checked={registerForm.acceptedTerms}
              onChange={updateRegisterForm}
              disabled={isSubmitting}
              className={`mt-0.5 h-4 w-4 shrink-0 rounded border text-[#070c18] focus:ring-slate-200 ${
                fieldErrors["register.acceptedTerms"]
                  ? "border-red-400"
                  : "border-slate-300"
              }`}
            />
            <span>
              I accept the{" "}
              <Link
                href="/terms-and-conditions"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-blue-600 hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-blue-600 hover:underline"
              >
                Privacy Policy
              </Link>
            </span>
          </label>
          <PrimaryButton type="submit" disabled={isSubmitting}>
            {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
            {isSubmitting ? "Creating..." : "Create account"}
          </PrimaryButton>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => switchMode("login")}
          className="font-bold text-[#070c18]"
        >
          Sign in
        </button>
      </p>
    </>
  );

  const renderEmailCheck = () => (
    <div className="text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-3xl">
        <Mail size={30} className="text-blue-600" />
      </div>
      <h2 className="mt-8 text-3xl font-bold text-[#070c18]">
        Check your email
      </h2>
      <p className="mt-4 text-sm leading-6 text-slate-500">
        {registrationEmailSent ? "We sent a verification link to" : "Resend the verification link to"}
        <br />
        <span className="font-bold text-slate-950">{registerForm.email}</span>
      </p>
      <div className="mt-8 flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs leading-5 text-slate-500">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>
          Click the link in the email to verify your account. The link expires
          in <span className="font-bold">24 hours</span>. Check your spam folder
          if you don&apos;t see it.
        </p>
      </div>
      <PrimaryButton
        onClick={() => {
          setLoginForm((previousData) => ({
            ...previousData,
            email: registerForm.email.trim().toLowerCase(),
            password: "",
          }));
          setLoginType("email");
          setRegisterForm(registerInitialState);
          setRegisterStep(1);
          switchMode("login", false);
          setSuccessMessage("After email verification, please sign in.");
        }}
        disabled={isSubmitting}
      >
        Back
      </PrimaryButton>
      <button
        type="button"
        onClick={resendEmail}
        disabled={isSubmitting}
        className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
      >
        <RefreshCw size={15} />
        Resend email
      </button>
    </div>
  );

  const renderForgot = () => (
    <>
      <button
        type="button"
        onClick={() => switchMode("login")}
        className="mb-7 flex items-center gap-2 text-xs font-semibold text-slate-500"
      >
        <ArrowLeft size={15} />
        Back
      </button>
      <h2 className="text-center text-2xl font-bold text-[#070c18]">
        Forgot password
      </h2>
      <p className="mt-3 text-center text-xs text-slate-500">
        Enter your email or mobile number to recieve a reset otp.
      </p>

      <div className="mt-5 grid h-10 grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-500">
        {["email", "phone"].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              setForgotType(type);
              clearMessages();
            }}
            className={`flex items-center justify-center gap-2 rounded-lg ${
              forgotType === type ? "bg-white text-slate-950 shadow-sm" : ""
            }`}
          >
            {type === "email" ? <Mail size={15} /> : <Phone size={15} />}
            {type === "email" ? "Email" : "Phone"}
          </button>
        ))}
      </div>

      <form onSubmit={startForgotPassword} className="mt-7 space-y-3" noValidate>
        {forgotType === "email" ? (
          <TextInput
            id="forgotEmail"
            name="email"
            label="Email address"
            icon={Mail}
            type="email"
            value={forgotForm.email}
            onChange={updateForgotForm}
            placeholder="you@example.com"
            disabled={isSubmitting}
            error={fieldErrors["forgot.email"]}
          />
        ) : (
          <div>
            <label
              htmlFor="forgotPhone"
              className={`mb-1.5 block text-xs font-semibold ${
                fieldErrors["forgot.phone"] ? "text-red-600" : "text-slate-700"
              }`}
            >
              Phone number
            </label>
            <div
              className={`flex h-10 overflow-visible rounded-xl border bg-white focus-within:ring-4 ${
                fieldErrors["forgot.phone"]
                  ? "border-red-300 focus-within:border-red-400 focus-within:ring-red-100"
                  : "border-slate-200 focus-within:border-slate-300 focus-within:ring-slate-100"
              }`}
            >
              <CountryCodeSelect
                countries={gccCountries}
                value={forgotForm.countryIso}
                onChange={(countryIso) =>
                  updateForgotForm({ target: { name: "countryIso", value: countryIso } })
                }
                getCallingCode={getCallingCode}
                disabled={isSubmitting}
                className="w-[104px] shrink-0 border-r border-slate-200 sm:w-[118px]"
              />
              <input
                id="forgotPhone"
                name="phone"
                type="tel"
                value={forgotForm.phone}
                onChange={updateForgotForm}
                inputMode="numeric"
                maxLength={getMobileMaxLength(forgotForm.countryIso)}
                placeholder="7767754397"
                disabled={isSubmitting}
                className="min-w-0 flex-1 rounded-r-xl px-4 text-xs text-slate-950 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>
          </div>
        )}
        <PrimaryButton type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
          Send OTP
        </PrimaryButton>
      </form>
    </>
  );

  const renderRegistrationOtp = () => {
    const byEmail = registrationSession?.channel === "email";
    return (
      <form onSubmit={verifyRegistrationOtp} className="text-center" noValidate>
        <h2 className="text-2xl font-bold text-[#070c18]">{byEmail ? "Verify Email Address" : "Verify Phone Number"}</h2>
        {byEmail && registrationSession?.smsFailed && (
          <p className="mx-auto mt-3 max-w-sm rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            We couldn&apos;t send an SMS right now, so we sent your code by email.
          </p>
        )}
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Enter the 6-digit OTP sent to<br />
          <span className="font-semibold text-slate-950">{byEmail ? registrationSession?.email : registrationSession?.phone}</span>
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {byEmail
            ? "Your code expires in 5 minutes. Check your spam folder if you don't see it."
            : "Your code expires in 5 minutes. After verification, we will send your email verification link."}
        </p>
        <div className="mt-7">
          <OtpInput value={otp} onChange={(value) => { setOtp(value); clearMessages(); }} disabled={isSubmitting} error={fieldErrors["register.otp"]} />
        </div>
        {registrationDevOtp && <p className="mt-4 text-xs text-blue-700">Test OTP: {registrationDevOtp}</p>}
        <p className="mt-4 text-xs font-semibold text-slate-500">Resend in 0:{otpSeconds.toString().padStart(2, "0")}</p>
        <div className="mt-7">
          <PrimaryButton type="submit" disabled={isSubmitting}>
            {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
            {byEmail ? "Verify Email & Continue" : "Verify Phone & Continue"}
          </PrimaryButton>
        </div>
        <button type="button" onClick={() => resendRegistrationOtp()} disabled={isSubmitting || otpSeconds > 0} className="mt-3 text-xs font-semibold text-blue-600 disabled:text-slate-300">Resend OTP</button>
        {!byEmail && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <p>Didn&apos;t get the SMS?</p>
            <button type="button" onClick={() => resendRegistrationOtp("email")} disabled={isSubmitting} className="mt-1 inline-flex items-center gap-1.5 font-semibold text-blue-600 disabled:text-slate-300">
              <Mail size={14} /> Send code to my email instead
            </button>
            <p className="mt-1 break-all text-slate-500">{registrationSession?.email}</p>
          </div>
        )}
        <button type="button" disabled={isSubmitting} onClick={() => { setRegisterStep(1); switchMode("register"); }} className="mx-auto mt-5 flex items-center gap-2 text-xs font-semibold text-slate-500">
          <ArrowLeft size={15} /> Edit registration details
        </button>
      </form>
    );
  };

  const renderForgotOtp = () => (
    <form onSubmit={verifyForgotOtp} className="text-center" noValidate>
      <h2 className="text-2xl font-bold text-[#070c18]">Verify OTP</h2>
      <p className="mt-3 text-sm leading-6 text-slate-500">
        Enter the 6-digit OTP sent to
        <br />
        <span className="font-semibold text-slate-950">{getForgotContact()}</span>
      </p>
      <div className="mt-7">
        <OtpInput
          value={otp}
          onChange={(value) => {
            setOtp(value);
            clearMessages();
          }}
          disabled={isSubmitting}
          error={fieldErrors["forgot.otp"]}
        />
      </div>
      {devForgotOtp ? (
        <button
          type="button"
          onClick={() => {
            setOtp(devForgotOtp);
            clearMessages();
          }}
          className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Test OTP: {devForgotOtp}
        </button>
      ) : null}
      <p className="mt-4 text-xs font-semibold text-slate-500">
        Resend in 0:{otpSeconds.toString().padStart(2, "0")}
      </p>
      <div className="mt-7">
        <PrimaryButton type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
          Verify OTP
        </PrimaryButton>
      </div>
      <button
        type="button"
        onClick={startForgotPassword}
        disabled={isSubmitting || otpSeconds > 0}
        className="mt-3 text-xs font-semibold text-blue-600 disabled:text-slate-300"
      >
        Resend OTP
      </button>
    </form>
  );

  const renderResetPassword = () => (
    <>
      <button
        type="button"
        onClick={() => switchMode("forgotOtp")}
        className="mb-6 flex items-center gap-2 text-xs font-semibold text-slate-500"
      >
        <ArrowLeft size={15} />
        Back
      </button>
      <h2 className="text-center text-2xl font-bold text-[#070c18]">
        Reset password
      </h2>
      <p className="mt-3 text-center text-sm text-slate-500">
        Create a new password for your account.
      </p>
      <form onSubmit={submitResetPassword} className="mt-7 space-y-3" noValidate>
        <PasswordInput
          id="newPassword"
          name="password"
          label="New Password"
          value={forgotForm.password}
          onChange={updateForgotForm}
          placeholder="Create a strong password"
          disabled={isSubmitting}
          error={fieldErrors["forgot.password"]}
        />
        <PasswordInput
          id="newConfirmPassword"
          name="confirmPassword"
          label="Confirm Password"
          value={forgotForm.confirmPassword}
          onChange={updateForgotForm}
          placeholder="Re-enter your password"
          disabled={isSubmitting}
          error={fieldErrors["forgot.confirmPassword"]}
        />
        <PasswordRequirements password={forgotForm.password} />
        <PrimaryButton type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
          Reset password
        </PrimaryButton>
      </form>
    </>
  );

  const renderPasswordUpdated = () => (
    <div className="text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100/80 ring-4 ring-emerald-100">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-emerald-600 bg-white text-emerald-600">
          <CircleCheck size={25} strokeWidth={2.5} />
        </span>
      </div>
      <h2 className="mt-8 text-2xl font-bold text-[#070c18]">
        Password updated
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-500">
        Your password has been successfully changed.
        <br />
        You can now sign in with your new password.
      </p>
      <button
        type="button"
        onClick={() => switchMode("login")}
        className="mt-11 flex h-11 w-full items-center justify-center rounded-xl bg-[#2b57df] px-4 text-sm font-semibold text-white transition hover:bg-[#244bd0]"
      >
        Sign in
      </button>
    </div>
  );

  const renderContent = () => {
    if (mode === "register") return renderRegister();
    if (mode === "registerOtp") return renderRegistrationOtp();
    if (mode === "emailCheck") return renderEmailCheck();
    if (mode === "forgot") return renderForgot();
    if (mode === "forgotOtp") return renderForgotOtp();
    if (mode === "resetPassword") return renderResetPassword();
    if (mode === "passwordUpdated") return renderPasswordUpdated();

    return renderLogin();
  };

  const sidePanelVariant =
    mode === "register" || mode === "registerOtp" || mode === "emailCheck" ? "register" : "login";
  const shouldCenterContent = !(mode === "register" && registerStep === 2);

  return (
    <main className="relative flex min-h-dvh flex-col justify-center overflow-hidden bg-[#eef3f8] px-3 py-3 text-slate-950 sm:px-5 sm:py-[2.5vh] lg:px-6">
      {(errorMessage || successMessage) && (
        <div className="fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          {errorMessage ? (
            <Alert>{errorMessage}</Alert>
          ) : (
            <Alert tone="success">{successMessage}</Alert>
          )}
        </div>
      )}

      <section className="mx-auto grid h-[calc(100dvh-1.5rem)] min-h-[500px] w-full max-w-[960px] overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-300/70 sm:h-[92vh] lg:grid-cols-2">
        <AuthSidePanel variant={sidePanelVariant} />

        <div className="flex min-h-0 flex-col overflow-y-auto px-5 py-5 sm:px-7 lg:px-10 lg:py-6">
          <div
            className={`mx-auto flex min-h-full w-full max-w-[390px] flex-col py-2 ${
              shouldCenterContent ? "justify-center" : "justify-evenly"
            }`}
          >
            <Image
              src="/logo-for-favicon.png"
              alt="GulfInCart Logo"
              width={40}
              height={40}
              className="mx-auto mb-4 h-10 w-10 shrink-0 rounded-lg object-contain lg:hidden"
            />
            {renderContent()}
          </div>
        </div>
      </section>

      <p className="pointer-events-none fixed bottom-1 left-0 right-0 px-4 text-center text-[11px] text-slate-400">
        <LocalizedText>(c) 2026 GulfInCart. All rights reserved. Privacy Policy - Terms of Service - Support</LocalizedText>
      </p>
    </main>
  );
};

export default LoginForm;
