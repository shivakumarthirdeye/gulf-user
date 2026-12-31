
import LocalizedText from "@/components/i18n/LocalizedText";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  Eye,
  Globe2,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";

const journeyItems = [
  {
    badge: "2026",
    title: "The Beginning",
    text: "Launching Gulf In Cart. Officially launched in Bahrain with a mission to simplify buying, selling, and renting vehicles through a trusted digital marketplace.",
  },
  {
    badge: "2027",
    title: "Growing Our Community",
    text: "Expand our network of buyers, sellers, dealerships, rental companies, garages, and automotive businesses across Bahrain",
  },
  {
    badge: "2028",
    title: "GCC Expansion",
    text: "Expand Gulf In Cart into neighboring GCC countries, creating one connected automotive marketplace across the Gulf.",
  },
  {
    badge: "100,000",
    title: "Listings",
    text: "Reach over 100,000 active vehicle listings, giving buyers one of the largest selections in the region.",
  },
  {
    badge: "500,000",
    title: "Community Members",
    text: "Build a trusted community of over 500,000 registered users, including individuals, dealerships, and automotive businesses.",
  },
  {
    badge: "",
    title: "Becoming the Gulf's Trusted Automotive Marketplace",
    text: "Continue innovating with smarter tools, enhanced buyer experiences, and trusted services to become the Gulf's preferred automotive platform.",
  },
];

const coreValues = [
  {
    icon: ShieldCheck,
    title: "Trust",
    text: "Building confidence through transparency, security, and reliable connections.",
  },
  {
    icon: Building2,
    title: "Growth",
    text: "Empowering individuals and businesses to succeed while growing across the GCC.",
  },
  {
    icon: Users,
    title: "Integrity",
    text: "Promoting honesty, fairness, and accountability in every interaction.",
  },
  {
    icon: Globe2,
    title: "Community",
    text: "Connecting people and businesses to build a stronger automotive ecosystem.",
  },
  {
    icon: Award,
    title: "Customer First",
    text: "Putting our users at the heart of every decision we make.",
  },
  {
    icon: Zap,
    title: "Innovation",
    text: "Creating smarter solutions that simplify the automotive marketplace.",
  },
];

const SectionHeading = ({ eyebrow, title, children, wide = false }) => (
  <div className={`mx-auto text-center ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-600 sm:text-xs sm:tracking-[0.32em]">
      <LocalizedText>{eyebrow}</LocalizedText>
    </p>
    <h2 className="mt-3 text-[1.65rem] font-black leading-tight text-slate-950 min-[380px]:text-3xl sm:mt-5 sm:text-4xl">
      <LocalizedText>{title}</LocalizedText>
    </h2>
    {children ? (
      <p className="mt-3 text-sm leading-6 text-slate-500 sm:mt-5 sm:text-base sm:leading-7 xl:whitespace-nowrap">
        {children}
      </p>
    ) : null}
  </div>
);

export default function AboutUsPage() {
  return (
    <div className="overflow-x-hidden bg-white text-slate-950">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0d1424] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_70%,rgba(37,84,239,0.22),transparent_42%)]" />
        <div className="relative mx-auto flex min-h-[500px] max-w-7xl flex-col items-center justify-center px-5 py-16 text-center sm:min-h-[640px] sm:px-8 sm:py-24">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-blue-400/20 bg-blue-600/20 px-4 py-1.5 text-[10px] font-black uppercase leading-snug tracking-[0.12em] text-white sm:px-5 sm:py-2 sm:text-xs sm:tracking-[0.18em]">
            <Sparkles size={14} className="shrink-0" />
            <span><LocalizedText>{"Gulf's Premier Auto Marketplace"}</LocalizedText></span>
          </span>

          <h1 className="mx-auto mt-6 w-full max-w-[22ch] text-balance text-center text-[clamp(1.75rem,4.5vw,4.5rem)] font-black leading-[1.15] sm:mt-8"><LocalizedText>{"The Future of Automotive Trade in the Gulf"}</LocalizedText></h1>

          <p className="mt-5 max-w-3xl text-base font-medium leading-7 text-slate-100 sm:mt-8 sm:text-lg sm:leading-8"><LocalizedText>{"GulfInCart connects buyers, sellers, and automotive businesses across the GCC through a modern, reliable, and easy-to-use digital marketplace."}</LocalizedText></p>

          <div className="mt-8 flex w-full max-w-sm flex-col justify-center gap-3 sm:mt-10 sm:w-auto sm:max-w-none sm:flex-row sm:gap-4">
            <Link
              href="/search"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-7 text-sm font-bold text-white shadow-xl shadow-blue-600/30 transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            ><LocalizedText>{"Browse Vehicles"}</LocalizedText><ArrowRight size={17} />
            </Link>
            <Link
              href="/list-a-vehicle"
              className="inline-flex h-12 items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-7 text-sm font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Play size={15} fill="currentColor" /><LocalizedText>{"List Your Vehicle"}</LocalizedText></Link>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="px-5 py-14 sm:px-8 sm:py-20 lg:py-28">
        <SectionHeading
          eyebrow="Our Journey"
          title={
            <><LocalizedText>{"Built for the Gulf,"}</LocalizedText><br /><LocalizedText>{"By People Who Know It"}</LocalizedText></>
          }
        />

        {/* Mobile: line on the left. md+: alternating cards around a centre line. */}
        <div className="relative mx-auto mt-10 max-w-3xl sm:mt-14 md:max-w-4xl lg:mt-20">
          <div
            aria-hidden="true"
            className="absolute start-5 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-blue-100 via-blue-100 to-transparent md:start-1/2"
          />

          <div className="space-y-6 sm:space-y-8 md:space-y-12">
            {journeyItems.map((item, index) => (
              <div
                key={`${item.title}-${index}`}
                className="relative ps-14 md:grid md:grid-cols-[1fr_44px_1fr] md:items-center md:gap-x-8 md:ps-0"
              >
                {/* Number */}
                <span className="absolute start-0 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-xs font-black text-white shadow-lg shadow-blue-600/35 ring-4 ring-white md:static md:col-start-2 md:row-start-1 md:h-11 md:w-11 md:shadow-xl md:ring-8">
                  {String(index + 1).padStart(2, "0")}
                </span>

                {/* Card */}
                <article
                  className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 md:row-start-1 md:p-6 lg:p-7 ${
                    index % 2 === 0 ? "md:col-start-1" : "md:col-start-3"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
                    {item.badge ? (
                      <span className="rounded-full bg-blue-50 px-3.5 py-1 text-sm font-black text-blue-600 sm:px-4 sm:py-1.5">
                        {item.badge}
                      </span>
                    ) : null}
                    <h3 className="min-w-0 break-words text-base font-black leading-snug text-slate-950 sm:text-lg">
                      <LocalizedText>{item.title}</LocalizedText>
                    </h3>
                  </div>
                  <p className="mt-3 text-sm font-medium leading-6 text-slate-500 sm:mt-5 sm:leading-7">
                    <LocalizedText>{item.text}</LocalizedText>
                  </p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-slate-50 px-5 py-14 sm:px-8 sm:py-20 lg:py-24">
        <SectionHeading eyebrow="What Drives Us" title="Mission & Vision" />
        <div className="mx-auto mt-10 grid max-w-7xl gap-5 sm:mt-14 sm:gap-8 lg:mt-16 lg:grid-cols-2">
          <article className="rounded-2xl bg-gradient-to-br from-blue-800 via-blue-950 to-[#111] p-6 text-white sm:rounded-3xl sm:p-9 lg:p-12">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-white sm:h-14 sm:w-14">
              <Target size={25} />
            </span>
            <p className="mt-7 text-[11px] font-black uppercase tracking-[0.2em] text-blue-200 sm:mt-10 sm:text-xs sm:tracking-[0.28em]"><LocalizedText>{"Our Mission"}</LocalizedText></p>
            <h3 className="mt-3 max-w-xl text-xl font-black leading-tight min-[380px]:text-2xl sm:mt-5 sm:text-3xl"><LocalizedText>{"Empowering Every Automotive Transaction"}</LocalizedText></h3>
            <p className="mt-5 text-[15px] leading-7 text-blue-100/80 sm:mt-8 sm:text-base sm:leading-8"><LocalizedText>{"To simplify the automotive marketplace by delivering an innovative, trusted, and customer-focused platform that enables individuals and businesses to connect, trade, and grow with confidence."}</LocalizedText></p>
          </article>

          <article className="rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 p-6 text-white sm:rounded-3xl sm:p-9 lg:p-12">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-white sm:h-14 sm:w-14">
              <Eye size={25} />
            </span>
            <p className="mt-7 text-[11px] font-black uppercase tracking-[0.2em] text-blue-100 sm:mt-10 sm:text-xs sm:tracking-[0.28em]"><LocalizedText>{"Our Vision"}</LocalizedText></p>
            <h3 className="mt-3 max-w-xl text-xl font-black leading-tight min-[380px]:text-2xl sm:mt-5 sm:text-3xl"><LocalizedText>{"The Region's Most Trusted Auto Platform"}</LocalizedText></h3>
            <p className="mt-5 text-[15px] leading-7 text-blue-50/90 sm:mt-8 sm:text-base sm:leading-8"><LocalizedText>{"To create the Gulf's most connected and trusted automotive ecosystem, where buyers, sellers, dealerships, rental companies, and automotive businesses thrive together through innovation, transparency, and opportunity."}</LocalizedText></p>
          </article>
        </div>
      </section>

      {/* Core Values */}
      <section className="border-t border-slate-200 bg-slate-50 px-5 py-14 sm:px-8 sm:py-20 lg:py-24">
        <SectionHeading eyebrow="Why Choose Us" title="Our Core Values" wide><LocalizedText>{"GulfInCart is purpose-built for the Gulf's unique vehicle and equipment market."}</LocalizedText></SectionHeading>

        {/* 2 per row on mobile (stacked), 2 per row horizontal on sm, 3 on lg */}
        <div className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-3 sm:mt-12 sm:gap-5 lg:mt-14 lg:grid-cols-3">
          {coreValues.map((value) => {
            const Icon = value.icon;

            return (
              <article
                key={value.title}
                className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm min-[400px]:p-4 sm:flex-row sm:gap-5 sm:p-6"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 sm:h-11 sm:w-11">
                  <Icon size={21} />
                </span>
                <div className="min-w-0">
                  <h3 className="break-words text-[15px] font-black text-slate-950 sm:text-base">
                    <LocalizedText>{value.title}</LocalizedText>
                  </h3>
                  <p className="mt-1.5 break-words text-[12.5px] font-medium leading-5 text-slate-500 sm:mt-2 sm:text-sm sm:leading-6">
                    <LocalizedText>{value.text}</LocalizedText>
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
