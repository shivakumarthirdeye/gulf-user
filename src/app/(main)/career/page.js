"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


import { useEffect, useState } from "react";
import { ChevronDown, Mail, MessageCircle, Phone, Send, Sparkles } from "lucide-react";

import { getOpenPositionsApi, submitCareerMessageApi } from "@/modules/career/api/careerApi";
import { useToast } from "@/context/ToastContext";

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const MESSAGE_LIMIT = 1000;

const CareerPage = () => {
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    governmentId: "",
    jobRole: "",
    message: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [positions, setPositions] = useState([]);
  const [isLoadingPositions, setIsLoadingPositions] = useState(true);
  const [positionsError, setPositionsError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const fetchPositions = async () => {
      setIsLoadingPositions(true);
      setPositionsError("");

      try {
        const data = await getOpenPositionsApi();
        const list = Array.isArray(data) ? data : [];
        setPositions(list);
        if (list.length > 0) setExpandedId(list[0].id);
      } catch (error) {
        setPositionsError("Unable to load open positions right now.");
      } finally {
        setIsLoadingPositions(false);
      }
    };

    fetchPositions();
  }, []);

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: "" }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.fullName.trim()) nextErrors.fullName = "Full name is required";
    if (!form.email.trim()) {
      nextErrors.email = "Email is required";
    } else if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      nextErrors.email = "Please enter a valid email address";
    }
    if (!form.governmentId.trim()) nextErrors.governmentId = "Ministry ID / Government ID is required";
    if (!form.jobRole.trim()) nextErrors.jobRole = "Please enter a job role";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      await submitCareerMessageApi(form);
      showToast("Your message has been sent successfully", "success");
      setForm({ fullName: "", email: "", phone: "", governmentId: "", jobRole: "", message: "" });
    } catch (error) {
      const message =
        error.response?.data?.message || error.message || "Unable to send your message";
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-slate-900 to-blue-800 px-4 py-16 text-center text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
          <Sparkles size={12} /><LocalizedText>{"GET IN TOUCH"}</LocalizedText></span>
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl"><LocalizedText>{"Build the Future of Vehicle Commerce"}</LocalizedText></h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-blue-100"><LocalizedText>{"Join GulfInCart and help shape the leading marketplace for buying, selling, renting, and managing vehicles and heavy equipment across the Gulf."}</LocalizedText></p>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600"><LocalizedText>{"Send a Message"}</LocalizedText></p>
            <h2 className="mt-1 text-lg font-bold text-slate-950"><LocalizedText>{"Join Our Team"}</LocalizedText></h2>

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

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="+971 50 000 0000"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Ministry ID / Government ID<span className="ml-1 text-red-500">*</span>
                  </label>
                  <input
                    value={form.governmentId}
                    onChange={(e) => handleChange("governmentId", e.target.value)}
                    placeholder="Enter government ID number"
                    className={`${inputClass} ${errors.governmentId ? "border-red-400 ring-2 ring-red-400/30" : ""}`}
                  />
                  {errors.governmentId && <p className="mt-1 text-xs text-red-600">{errors.governmentId}</p>}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Job role interested in<span className="ml-1 text-red-500">*</span>
                  </label>
                  <input
                    value={form.jobRole}
                    onChange={(e) => handleChange("jobRole", e.target.value)}
                    placeholder="Enter a job role"
                    className={`${inputClass} ${errors.jobRole ? "border-red-400 ring-2 ring-red-400/30" : ""}`}
                  />
                  {errors.jobRole && <p className="mt-1 text-xs text-red-600">{errors.jobRole}</p>}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Message</label>
                <textarea
                  value={form.message}
                  onChange={(e) => handleChange("message", e.target.value.slice(0, MESSAGE_LIMIT))}
                  maxLength={MESSAGE_LIMIT}
                  placeholder="Tell us a bit about yourself..."
                  rows={4}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <div className={`mt-1 text-right text-xs font-medium ${
                  form.message.length >= MESSAGE_LIMIT ? "text-red-600" : "text-slate-400"
                }`}>
                  {form.message.length}/{MESSAGE_LIMIT} characters
                </div>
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
                  <div>
                    <p className="text-xs text-slate-400"><LocalizedText>{"Email Us"}</LocalizedText></p>
                    <p className="text-sm font-semibold text-slate-800">support@gulfincart.com</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-xl font-bold text-slate-950"><LocalizedText>{"Open Positions"}</LocalizedText></h2>

          <div className="mt-5 space-y-3">
            {isLoadingPositions && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500"><LocalizedText>{"Loading open positions..."}</LocalizedText></div>
            )}

            {!isLoadingPositions && positionsError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
                <LocalizedText>{positionsError}</LocalizedText>
              </div>
            )}

            {!isLoadingPositions && !positionsError && positions.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500"><LocalizedText>{"There are no open positions at the moment. Check back soon."}</LocalizedText></div>
            )}

            {!isLoadingPositions &&
              !positionsError &&
              positions.map((position) => {
                const isOpen = expandedId === position.id;

                return (
                  <div
                    key={position.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : position.id)}
                      className="flex w-full items-center justify-between px-6 py-4 text-start"
                    >
                      <span className="text-sm font-bold text-slate-950"><LocalizedText>{position.title}</LocalizedText></span>
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition ${
                          isOpen ? "bg-blue-600 text-white" : "bg-slate-100"
                        }`}
                      >
                        <ChevronDown
                          size={14}
                          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </span>
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 px-6 py-4 text-sm text-slate-500">
                        <LocalizedText>{position.description}</LocalizedText>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareerPage;
