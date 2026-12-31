"use client";

import { useLanguage } from "@/context/LanguageContext";

const problems = [
  {
    number: "01",
    title: "Low Buyer Visibility",
    description:
      "Your inventory stays hidden from thousands of buyers searching online every day across the Gulf.",
    icon: "eye",
  },
  {
    number: "02",
    title: "Limited Customer Inquiries",
    description:
      "Traditional channels generate few qualified leads, leaving your sales team underutilized.",
    icon: "chat",
  },
  {
    number: "03",
    title: "Slow Vehicle Sales",
    description:
      "Vehicles sit unsold for weeks, tying up capital and increasing holding costs month after month.",
    icon: "car",
  },
  {
    number: "04",
    title: "High Advertising Costs",
    description:
      "Traditional ad spend is high but returns are unpredictable and near impossible to measure.",
    icon: "dollar",
  },
  {
    number: "05",
    title: "Difficult Inventory Management",
    description:
      "Managing listings across multiple platforms is time-consuming, inconsistent, and error-prone.",
    icon: "layers",
  },
  {
    number: "06",
    title: "Lack of Online Trust",
    description:
      "Without a verified presence, serious buyers hesitate to inquire, crushing your conversion rates.",
    icon: "shield",
  },
];

const icons = {
  eye: (
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
  ),

  chat: <path d="M4 4h16v12H8l-4 4V4Z" />,

  car: (
    <path d="M3 13l1.5-4.5A2 2 0 0 1 6.4 7h11.2a2 2 0 0 1 1.9 1.5L21 13v5a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5Z" />
  ),

  dollar: (
    <path d="M12 2v20M17 6.5c0-1.9-2.2-3.5-5-3.5s-5 1.6-5 3.5 2.2 3 5 3.5 5 1.6 5 3.5-2.2 3.5-5 3.5-5-1.6-5-3.5" />
  ),

  layers: (
    <path d="M12 3 2 8l10 5 10-5-10-5ZM2 13l10 5 10-5M2 18l10 5 10-5" />
  ),

  shield: (
    <path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5l-8-3Z" />
  ),
};

const ProblemsSection = () => {
  const { st } = useLanguage();

  return (
    <section className="bg-[#050B17] py-10 sm:py-16 lg:py-20">
      <div className="site-container text-center">
        <h2 className="text-[1.75rem] font-bold leading-[1.08] text-white min-[380px]:text-4xl sm:text-5xl sm:leading-[1.02] lg:text-[56px] lg:leading-[0.98]">
          {st("Growing a dealership")}

          <span className="block font-normal text-white">
            {st("isn't easy.")}
          </span>
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-[15px] font-semibold leading-snug text-white sm:mt-8 sm:max-w-none sm:text-lg">
          {st("These are among the most common issues dealers face")}
        </p>

        <div className="mx-auto mt-7 grid max-w-[1320px] grid-cols-2 gap-3 text-start sm:mt-9 sm:gap-4 lg:grid-cols-3 lg:gap-5">
          {problems.map((problem) => (
            <div
              key={problem.number}
              className="min-w-0 rounded-[14px] border border-white/[0.08] bg-[#08111F] p-3.5 min-[400px]:p-4 sm:min-h-[218px] sm:p-6 lg:p-7"
            >
              <span className="flex h-8 w-8 items-center sm:h-10 sm:w-10 justify-center rounded-full bg-[#222B39] text-white">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                  aria-hidden="true"
                >
                  {icons[problem.icon]}
                </svg>
              </span>

              <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.1em] text-white sm:mt-5 sm:text-[11px] sm:tracking-[0.12em]">
                {st("Problem")} {problem.number}
              </p>

              <h3 className="mt-1.5 break-words text-[15px] font-bold leading-5 text-white sm:mt-3 sm:text-xl sm:leading-6">
                {st(problem.title)}
              </h3>

              <p className="mt-1.5 break-words text-[12.5px] leading-[1.45] text-white sm:mt-3 sm:text-[15px] sm:leading-6">
                {st(problem.description)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProblemsSection;