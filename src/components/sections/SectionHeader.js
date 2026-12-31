import Link from "@/components/common/CountryLink";
import { ArrowRight } from "lucide-react";
import LocalizedText from "@/components/i18n/LocalizedText";

const SectionHeader = ({
  eyebrow,
  title,
  description,
  actionHref,
  actionLabel,
  align = "left",
  className = "",
}) => {
  const isCentered = align === "center";

  return (
    <div
      className={`mb-5 flex items-end justify-between gap-4 ${
        isCentered ? "text-center" : ""
      } ${className}`}
    >
      <div className={isCentered ? "mx-auto" : ""}>
        {eyebrow ? (
          <p className="text-[12px] font-semibold uppercase leading-[16px] tracking-[1.2px] text-[#2454ef]">
            <LocalizedText>{eyebrow}</LocalizedText>
          </p>
        ) : null}
        <h2 className="mt-2 text-[30px] font-semibold leading-[37.5px] tracking-[-0.75px] text-[#222224]">
          <LocalizedText>{title}</LocalizedText>
        </h2>
        {description ? (
          <p
            className={`mt-1 text-[14px] font-normal leading-[22.75px] tracking-normal text-[#141414] ${
              isCentered ? "mx-auto max-w-[850px]" : "max-w-2xl"
            }`}
          >
            <LocalizedText>{description}</LocalizedText>
          </p>
        ) : null}
      </div>
      {actionHref && actionLabel ? (
        <Link
          href={actionHref}
          className="hidden items-center gap-2 text-sm font-bold text-blue-600 sm:flex"
        >
          <LocalizedText>{actionLabel}</LocalizedText>
          <ArrowRight size={16} />
        </Link>
      ) : null}
    </div>
  );
};

export default SectionHeader;
