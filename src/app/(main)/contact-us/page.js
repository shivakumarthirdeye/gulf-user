"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


import { useEffect, useState } from "react";
import { Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";

import { submitContactUsApi } from "@/modules/contactUs/api/contactUsApi";
import { getCompanyProfileApi } from "@/modules/company/api/companyApi";
import { useToast } from "@/context/ToastContext";
import { useLanguage } from "@/context/LanguageContext";
import CountryCodeSelect from "@/components/common/CountryCodeSelect";

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const MESSAGE_LIMIT = 2000;
const phoneCountries = [
  { iso2: "BH", name: "Bahrain", callingCode: "+973" },
  { iso2: "SA", name: "Saudi Arabia", callingCode: "+966" },
  { iso2: "AE", name: "United Arab Emirates", callingCode: "+971" },
  { iso2: "QA", name: "Qatar", callingCode: "+974" },
  { iso2: "KW", name: "Kuwait", callingCode: "+965" },
  { iso2: "OM", name: "Oman", callingCode: "+968" },
];
const getCallingCode = (iso2) =>
  phoneCountries.find((country) => country.iso2 === iso2)?.callingCode || "+971";

const ContactUsPage = () => {
  const { showToast } = useToast();
  const { st } = useLanguage();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    countryCode: "+971",
    phone: "",
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [companyAddress, setCompanyAddress] = useState("");

  useEffect(() => {
    let isActive = true;

    getCompanyProfileApi()
      .then((profile) => {
        if (isActive) {
          setCompanyAddress(profile?.companyAddress || "");
        }
      })
      .catch(() => {
        if (isActive) {
          setCompanyAddress("");
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: "" }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.fullName.trim()) nextErrors.fullName = st("Full name is required");
    if (!form.email.trim()) {
      nextErrors.email = st("Email is required");
    } else if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      nextErrors.email = st("Please enter a valid email address");
    }
    if (!form.subject.trim()) nextErrors.subject = st("Subject is required");
    if (!form.message.trim()) {
      nextErrors.message = st("Message is required");
    } else if (form.message.trim().length < 10) {
      nextErrors.message = st("Message must be at least 10 characters");
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      await submitContactUsApi({
        ...form,
        phone: form.phone.trim() ? `${form.countryCode} ${form.phone.trim()}` : "",
      });
      showToast(st("Your message has been sent successfully"), "success");
      setForm({ fullName: "", email: "", countryCode: "+971", phone: "", subject: "", message: "" });
    } catch (error) {
      const message =
        error.response?.data?.message || error.message || "Unable to send your message";
      showToast(st(message), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-slate-900 to-blue-800 px-4 py-12 text-center text-white sm:py-16">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
          <MessageCircle size={12} /><LocalizedText>{"GET IN TOUCH"}</LocalizedText></span>
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl"><LocalizedText>{"We're Here to Help"}</LocalizedText></h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-blue-100"><LocalizedText>{"Reach out to our team across customer support, dealer services, partnerships, and media enquiries."}</LocalizedText></p>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600"><LocalizedText>{"Send a Message"}</LocalizedText></p>
            <h2 className="mt-1 text-lg font-bold text-slate-950"><LocalizedText>{"Contact Our Team"}</LocalizedText></h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Full Name<span className="ml-1 text-red-500">*</span>
                  </label>
                  <input
                    value={form.fullName}
                    onChange={(e) => handleChange("fullName", e.target.value)}
                    placeholder="Your full name"
                    className={`${inputClass} ${errors.fullName ? "border-red-400 ring-2 ring-red-400/30" : ""}`}
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Email Address<span className="ml-1 text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="you@example.com"
                    className={`${inputClass} ${errors.email ? "border-red-400 ring-2 ring-red-400/30" : ""}`}
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Phone Number</label>
                <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-2">
                  <CountryCodeSelect
                    countries={phoneCountries}
                    value={phoneCountries.find((country) => country.callingCode === form.countryCode)?.iso2}
                    onChange={(iso2) => handleChange("countryCode", getCallingCode(iso2))}
                    getCallingCode={getCallingCode}
                    disabled={isSubmitting}
                    className="h-11 rounded-lg border border-slate-300 [&>button]:rounded-lg focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
                  />
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="50 000 0000"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Subject<span className="ml-1 text-red-500">*</span>
                </label>
                <input
                  value={form.subject}
                  onChange={(e) => handleChange("subject", e.target.value)}
                  placeholder="Brief summary of your enquiry"
                  className={`${inputClass} ${errors.subject ? "border-red-400 ring-2 ring-red-400/30" : ""}`}
                />
                {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Message<span className="ml-1 text-red-500">*</span>
                </label>
                <textarea
                  value={form.message}
                  onChange={(e) => handleChange("message", e.target.value.slice(0, MESSAGE_LIMIT))}
                  maxLength={MESSAGE_LIMIT}
                  placeholder="Describe your issue or question in detail..."
                  rows={5}
                  className={`w-full rounded-lg border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
                    errors.message
                      ? "border-red-400 ring-2 ring-red-400/30"
                      : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
                  }`}
                />
                <div className={`mt-1 text-right text-xs font-medium ${
                  form.message.length >= MESSAGE_LIMIT ? "text-red-600" : "text-slate-400"
                }`}>
                  {form.message.length}/{MESSAGE_LIMIT} characters
                </div>
                {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={15} />
                {isSubmitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-slate-900"><LocalizedText>{"Quick Contact"}</LocalizedText></p>

              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Mail size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400"><LocalizedText>{"Email Us"}</LocalizedText></p>
                    <p className="break-all text-sm font-semibold text-slate-800">support@gulfincart.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Phone size={16} />
                  </span>
                  <div>
                    <p className="text-xs text-slate-400"><LocalizedText>{"WhatsApp us"}</LocalizedText></p>
                    <p className="text-sm font-semibold text-slate-800">+973 33228507</p>
                  </div>
                </div>

              </div>
            </div>

            <a
              href="https://wa.me/+97333228507"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <MessageCircle size={16} /><LocalizedText>{"Support"}</LocalizedText></a>
          </div>
        </div>
        <div className="mt-6 text-center text-xs text-slate-400">
          <a
            href="https://locationiq.com"
            lang="en"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 transition hover:text-slate-600"
          >
            Search by LocationIQ.com
          </a>
        </div>
      </div>

    </div>
  );
};

export default ContactUsPage;
