import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "@/components/common/CountryLink";
import { Fragment } from "react";
import { getVisibleSearchPages, searchPageHref } from "./pagination";

const focusClass =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2454ef]";
const arrowClass =
  "inline-flex size-10 items-center justify-center rounded-full border sm:size-11";
const pageClass =
  "inline-flex h-10 items-center justify-center rounded-full px-1 sm:px-2";

function PaginationArrow({ href, label, Icon }) {
  const icon = <Icon size={18} strokeWidth={2} aria-hidden="true" />;

  if (!href) {
    return (
      <span aria-hidden="true" className={`${arrowClass} border-[#eef1f6] text-[#aeb9c8]`}>
        {icon}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={`${arrowClass} ${focusClass} border-[#dce4f0] bg-white text-[#243b64] transition-colors hover:border-[#b7c9ed] hover:bg-[#f3f7ff] hover:text-[#2454ef]`}
    >
      {icon}
    </Link>
  );
}

export default function SearchPagination({ path, filters, page, totalPages, language, t }) {
  if (totalPages <= 1) return null;

  const href = (number) => searchPageHref(path, filters, number, language);
  const pages = getVisibleSearchPages(page, totalPages);

  return (
    <nav
      aria-label={language === "ar" ? "صفحات النتائج" : "Search result pages"}
      className="mb-5 mt-7 border-t border-[#e5ebf3] pt-5 sm:mt-9 sm:pt-6"
    >
      <ul className="flex flex-wrap items-center justify-center gap-y-1.5 text-sm font-semibold tabular-nums min-[380px]:gap-x-0.5 sm:gap-x-2">
        <li className="min-[380px]:me-1 sm:me-2">
          <PaginationArrow href={page > 1 ? href(page - 1) : undefined} label={t("Previous")} Icon={ChevronLeft} />
        </li>
        {pages.map((number, index) => (
          <Fragment key={number}>
            {index > 0 && number - pages[index - 1] > 1 && (
              <li aria-hidden="true" className="text-sm text-[#6c7b92] min-[380px]:px-0.5 sm:px-1">…</li>
            )}
            <li>
              {number === page ? (
                <span
                  aria-current="page"
                  aria-label={`${t("Page")} ${number}`}
                  className={`${pageClass} min-w-10! bg-[#17366d] text-white`}
                >
                  {number}
                </span>
              ) : (
                <Link
                  href={href(number)}
                  aria-label={`${t("Page")} ${number}`}
                  className={`${pageClass} ${focusClass} min-w-8! text-[#465772] transition-colors hover:bg-[#edf3ff] hover:text-[#2454ef] sm:min-w-10!`}
                >
                  {number}
                </Link>
              )}
            </li>
          </Fragment>
        ))}
        <li className="min-[380px]:ms-1 sm:ms-2">
          <PaginationArrow href={page < totalPages ? href(page + 1) : undefined} label={t("Next")} Icon={ChevronRight} />
        </li>
      </ul>
    </nav>
  );
}
