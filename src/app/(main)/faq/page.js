
import LocalizedText from "@/components/i18n/LocalizedText";
import Link from "next/link";
import { cookies } from "next/headers";
import { ChevronDown, ChevronUp, Search, Sparkles, Star } from "lucide-react";

import { LANGUAGE_COOKIE_NAME, normalizeLanguage } from "@/i18n/language";
import { translateStaticText } from "@/i18n/staticTranslations";
import { getServerTranslator } from "@/i18n/serverLanguage";
import apiClient from "@/services/apiClient";

export const dynamic = "force-dynamic";

const popularQuestions = [
  "Are all listings verified?",
  "How do I list a vehicle?",
  "How do I become a verified dealer?",
  "What documents are required for verification?",
  "How do I change or reset my password?",
];

const fallbackFaqGroups = [
  {
    "title": "Buying",
    "items": [
      {
        "question": "How do I search for a vehicle on GulfInCart?",
        "answer": "Browse vehicle categories or use the search bar and filters to find vehicles by brand, model, price, location, and other preferences."
      },
      {
        "question": "Are all listings verified?",
        "answer": "All listings are subject to review before publication. However, listing approval does not guarantee the authenticity, condition, or ownership of a vehicle. Buyers are encouraged to verify details independently."
      },
      {
        "question": "How do I contact a seller?",
        "answer": "Open a listing and use the available Call or WhatsApp options to contact the seller directly."
      },
      {
        "question": "Is there a buyer protection policy?",
        "answer": "GulfInCart reviews listings before publication but does not handle vehicle purchases or guarantee transactions. Buyers should verify vehicle details, ownership documents, and payment arrangements before purchasing."
      },
      {
        "question": "Can I test drive before buying?",
        "answer": "Test drives may be arranged directly with the seller or dealer, subject to their availability and agreement."
      }
    ]
  },
  {
    "title": "Selling",
    "items": [
      {
        "question": "How do I list a vehicle?",
        "answer": "Click \"Start Listing,\" select the appropriate category, enter the vehicle details, upload photographs, choose a listing plan, and submit your listing for approval."
      },
      {
        "question": "Can individuals sell on GulfInCart?",
        "answer": "Yes. Individual sellers can advertise vehicles and other eligible automotive-related items by selecting the appropriate listing category and plan."
      },
      {
        "question": "Can I edit a listing after publishing?",
        "answer": "You can manage your listings through your account. Available editing options may depend on the listing status, and certain changes may require further approval."
      },
      {
        "question": "How long does listing approval take?",
        "answer": "Listings are generally reviewed within 12 hours of submission. Approved listings are published according to the selected plan."
      }
    ]
  },
  {
    "title": "Dealers",
    "items": [
      {
        "question": "How do I become a verified dealer?",
        "answer": "Register your business, select a Dealer Page subscription, complete the required business details, and submit your verification documents for approval."
      },
      {
        "question": "What documents are required for verification?",
        "answer": "A valid commercial registration or trade licence, business details, and supporting documents may be required. Requirements may vary depending on the country and business type."
      },
      {
        "question": "Can I change my vehicle listings when renewing my Dealer Page?",
        "answer": "Yes. During renewal, you can choose which eligible listings to continue, remove, or replace within the limits of your selected subscription plan."
      }
    ]
  },
  {
    "title": "Account & Support",
    "items": [
      {
        "question": "How do I change or reset my password?",
        "answer": "To change your password, go to My Profile → Security and enter your current and new passwords. If you have forgotten your password, use the Forgot Password option on the login page, where available."
      },
      {
        "question": "How can I contact GulfInCart support?",
        "answer": "You can contact our support team through WhatsApp or email us at support@gulfincart.com."
      }
    ]
  },
  {
    "title": "Payments & Refunds",
    "items": [
      {
        "question": "What happens if my listing is rejected?",
        "answer": "If a paid listing is rejected, the eligible amount will be credited to your GulfInCart Wallet in accordance with our Refund & Cancellation Policy."
      },
      {
        "question": "Can I withdraw my Wallet balance?",
        "answer": "Eligible refundable Wallet balances may be withdrawn through Tap to the original payment methods, subject to applicable processing charges."
      }
    ]
  }
];

const normalizeFaqGroups = (payload) => {
  const groups = payload?.groups || payload?.items || payload?.faqs;

  if (!Array.isArray(groups)) {
    return fallbackFaqGroups;
  }

  const normalizedGroups = groups
    .map((group) => {
      const items = Array.isArray(group?.items)
        ? group.items
        : Array.isArray(group?.questions)
          ? group.questions
          : [];

      const normalizedItems = items
        .map((item) => ({
          question: item?.question || item?.title || "",
          answer: item?.answer || item?.description || "",
        }))
        .filter((item) => item.question && item.answer);

      if (!normalizedItems.length) {
        return null;
      }

      return {
        title: group?.title || group?.category || "Questions",
        items: normalizedItems,
      };
    })
    .filter(Boolean);

  return normalizedGroups.length ? normalizedGroups : fallbackFaqGroups;
};

const getFaqPageData = async (language = "en") => {
  try {
    const response = await apiClient.get("/support/faqs", {
      params: language === "ar" ? { lang: "ar" } : {},
    });
    const payload = response.data;

    return normalizeFaqGroups(payload?.data || payload);
  } catch {
    return fallbackFaqGroups;
  }
};

const filterFaqGroups = (groups, query, language) => {
  const searchText = String(query || "").trim().toLowerCase();

  if (!searchText) {
    return groups;
  }

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        [item.question, item.answer, translateStaticText(language, item.question),
          translateStaticText(language, item.answer)].join(" ").toLowerCase().includes(searchText),
      ),
    }))
    .filter((group) => group.items.length);
};

export async function generateMetadata() {
  const st = await getServerTranslator();
  return {
    title: st("Frequently Asked Questions | GulfInCart"),
    description: st("Find answers to common GulfInCart marketplace questions."),
  };
}

export default async function FaqPage({ searchParams }) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const language = normalizeLanguage(cookieStore.get(LANGUAGE_COOKIE_NAME)?.value);
  const query = params?.q || "";
  const faqGroups = filterFaqGroups(await getFaqPageData(language), query, language);
  const activeQuestion = faqGroups[0]?.items?.[0]?.question || "";

  return (
    <div className="bg-[#f4f7fb]">
      <section className="bg-gradient-to-br from-[#132848] via-[#253f7f] to-[#2454ef] px-4 pb-16 pt-20 text-white sm:px-6 sm:pb-[92px] sm:pt-[112px] lg:px-8">
        <div className="mx-auto flex max-w-[820px] flex-col items-center text-center">
          <span className="inline-flex h-8 items-center gap-2 rounded-full bg-blue-500/30 px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-100 ring-1 ring-white/10">
            <Sparkles size={13} /><LocalizedText>{"Help Center"}</LocalizedText></span>

          <h1 className="mt-7 text-3xl font-semibold leading-tight tracking-tight sm:text-6xl sm:leading-[0.98]"><LocalizedText>{"Frequently Asked"}</LocalizedText><br /><LocalizedText>{"Questions"}</LocalizedText></h1>

          <p className="mt-7 text-base font-medium text-blue-100/75 sm:text-lg"><LocalizedText>{"Find answers to the most common questions about GulfInCart."}</LocalizedText></p>

          <form action="/faq" className="relative mt-9 w-full max-w-[640px]">
            <Search
              size={19}
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-blue-100/60"
            />
            <input
              name="q"
              defaultValue={query}
              placeholder="Search FAQs - e.g. 'how to list a vehicle'"
              className="h-14 w-full rounded-2xl border border-white/10 bg-white/15 pl-14 pr-5 text-sm font-semibold text-white outline-none placeholder:text-blue-100/55 focus:border-white/25 focus:bg-white/20"
            />
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-slate-950"><LocalizedText>{"Popular Questions"}</LocalizedText></h2>

        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {popularQuestions.map((question) => (
            <Link
              key={question}
              href={`/faq?q=${encodeURIComponent(question)}`}
              className="flex min-h-[58px] items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-500 shadow-sm transition hover:border-blue-200 hover:text-blue-600 sm:px-5"
            >
              <Star size={15} className="shrink-0 text-amber-400" />
              <span className="min-w-0 break-words sm:truncate">{question}</span>
            </Link>
          ))}
        </div>

        <div className="mx-auto mt-14 max-w-[980px] space-y-14">
          {faqGroups.length ? (
            faqGroups.map((group) => (
              <section key={group.title}>
                <h2 className="mb-6 text-center text-2xl font-semibold text-slate-950 sm:text-3xl">
                  <LocalizedText>{group.title}</LocalizedText>
                </h2>

                <div className="space-y-3">
                  {group.items.map((item) => {
                    const isOpen = item.question === activeQuestion;

                    return (
                      <details
                        key={item.question}
                        open={isOpen}
                        className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm open:border-blue-200 open:shadow-[0_8px_24px_rgba(36,84,239,0.10)]"
                      >
                        <summary className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-5 px-5 text-left text-[15px] font-medium text-slate-950 sm:px-6">
                          <span className="min-w-0 break-words"><LocalizedText>{item.question}</LocalizedText></span>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 group-open:bg-blue-600 group-open:text-white">
                            <ChevronDown size={16} className="group-open:hidden" />
                            <ChevronUp size={16} className="hidden group-open:block" />
                          </span>
                        </summary>

                        <div className="border-t border-slate-100 px-5 pb-6 pt-5 sm:px-6">
                          <p className="text-sm font-medium leading-7 text-slate-500">
                            {item.question === "How can I contact GulfInCart support?" ? (
                              <><LocalizedText>{"You can contact our support team through WhatsApp or email us at"}</LocalizedText>{" "}
                                <a href="mailto:support@gulfincart.com" className="text-blue-600 underline">
                                  support@gulfincart.com
                                </a>.
                              </>
                            ) : item.answer}
                          </p>
                        </div>
                      </details>
                    );
                  })}
                </div>
              </section>
            ))
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <h2 className="text-xl font-semibold text-slate-950"><LocalizedText>{"No questions found"}</LocalizedText></h2>
              <p className="mt-2 text-sm font-medium text-slate-500"><LocalizedText>{"Try searching with a different keyword."}</LocalizedText></p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
