"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


import { Download, Hash, Info, Printer } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

const renderBlock = (block, index) => {
  if (block.type === "list") {
    return (
      <ul key={index} className="space-y-2 pl-4">
        {block.items.map((item) => (
          <li key={item} className="list-disc pl-1 marker:text-[#6e84a3]">
            {item}
          </li>
        ))}
      </ul>
    );
  }

  if (block.type === "spacer") {
    return <div key={index} className="h-5" aria-hidden="true" />;
  }

  return <p key={index}><LocalizedText>{block.text}</LocalizedText></p>;
};

const slugifyFileName = (value) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const formatBlockForDownload = (block) => {
  if (block.type === "list") {
    return block.items.map((item) => `- ${item}`).join("\n");
  }

  if (block.type === "spacer") {
    return "";
  }

  return block.text || "";
};

const buildDownloadText = (document) => {
  const sections = document.sections
    .map((section, index) => {
      const body = section.content
        .map(formatBlockForDownload)
        .filter(Boolean)
        .join("\n\n");

      return `${index + 1}. ${section.title}\n\n${body}`;
    })
    .join("\n\n");

  return [document.title, document.updatedAt, sections].filter(Boolean).join("\n\n") + "\n";
};

const LegalDocumentPage = ({ document: sourceDocument }) => {
  const { st, language } = useLanguage();
  const document = useMemo(() => ({
    ...sourceDocument,
    title: st(sourceDocument.title),
    updatedAt: st(sourceDocument.updatedAt),
    sections: sourceDocument.sections.map((section) => ({
      ...section,
      title: st(section.title),
      navTitle: section.navTitle ? st(section.navTitle) : undefined,
      content: section.content.map((block) => ({
        ...block,
        text: st(block.text),
        items: block.items?.map(st),
      })),
    })),
  }), [sourceDocument, st]);
  const pageRef = useRef(null);
  const sectionRefs = useRef([]);
  const [readProgress, setReadProgress] = useState(0);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const sectionCount = document.sections.length;

  const handleDownload = () => {
    const fileName = `${slugifyFileName(sourceDocument.title) || "legal-document"}-${language}.txt`;
    const fileContent = buildDownloadText(document);
    const blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");

    link.href = url;
    link.download = fileName;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    let animationFrame = 0;

    const updateReadingState = () => {
      const pageElement = pageRef.current;

      if (!pageElement) {
        return;
      }

      const viewportHeight = window.innerHeight || 1;
      const pageTop = pageElement.offsetTop;
      const pageBottom = pageTop + pageElement.scrollHeight;
      const maxScroll = Math.max(pageBottom - viewportHeight - pageTop, 1);
      const currentScroll = Math.min(
        Math.max(window.scrollY - pageTop, 0),
        maxScroll,
      );
      const nextProgress = Math.round((currentScroll / maxScroll) * 100);

      setReadProgress(nextProgress);

      const activationLine = window.scrollY + 170;
      const nextActiveIndex = sectionRefs.current.reduce(
        (activeIndex, sectionElement, index) => {
          if (!sectionElement) {
            return activeIndex;
          }

          return sectionElement.offsetTop <= activationLine
            ? index
            : activeIndex;
        },
        0,
      );

      setActiveSectionIndex(nextActiveIndex);
    };

    const requestUpdate = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(updateReadingState);
    };

    updateReadingState();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, [document.sections]);

  return (
    <div ref={pageRef} className="bg-[#f5f8fb] text-[#6e84a3]">
      <section className="bg-gradient-to-br from-[#101c36] via-[#203b72] to-[#2454e3] px-4 py-20 text-center sm:py-24 lg:py-28">
        <div className="mx-auto max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#70a0ff]">
            <Hash size={12} strokeWidth={2.4} /><LocalizedText>{"Legal"}</LocalizedText></div>
          <h1 className="mt-6 break-words text-3xl font-extrabold leading-tight text-white sm:text-5xl lg:text-[56px]">
            <LocalizedText>{document.title}</LocalizedText>
          </h1>
          {document.updatedAt ? (
            <p className="mt-5 text-base font-medium text-white/35">
              {document.updatedAt}
            </p>
          ) : null}
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8 lg:py-16">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-[#dce5ef] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#1d2733]"><LocalizedText>{"Contents"}</LocalizedText></h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label={`Download ${document.title}`}
                  onClick={handleDownload}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f2f7fe] text-[#7c95af] hover:bg-blue-50 hover:text-blue-600"
                >
                  <Download size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Print document"
                  onClick={() => window.print()}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f2f7fe] text-[#7c95af] hover:bg-blue-50 hover:text-blue-600"
                >
                  <Printer size={14} />
                </button>
              </div>
            </div>

            <div
              className="mt-5 h-1 overflow-hidden rounded-full bg-[#e1e7ef]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={readProgress}
              aria-label="Reading progress"
            >
              <div
                className="h-full rounded-full bg-blue-600 transition-[width] duration-150 ease-out"
                style={{ width: `${readProgress}%` }}
              />
            </div>
            <p className="mt-4 text-[11px] font-bold text-[#9cafc3]">
              {readProgress}<LocalizedText>{"% read"}</LocalizedText></p>

            <nav className="mt-4 space-y-1">
              {document.sections.map((section, index) => (
                <a
                  key={`${section.title}-${index}`}
                  href={`#section-${index + 1}`}
                  className={`grid min-h-8 grid-cols-[34px_minmax(0,1fr)] items-center rounded-xl px-3 text-[11px] font-extrabold ${
                    index === activeSectionIndex
                      ? "bg-[#edf5ff] text-blue-600"
                      : "text-[#6e84a3] hover:bg-[#f5f9ff] hover:text-blue-600"
                  }`}
                >
                  <span className="text-[10px]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="truncate">{section.navTitle || section.title}</span>
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <div className="space-y-8">
          {document.sections.map((section, index) => (
            <section
              key={`${section.title}-${index}`}
              id={`section-${index + 1}`}
              ref={(element) => {
                sectionRefs.current[index] = element;
              }}
              className="scroll-mt-28 rounded-2xl border border-[#dce5ef] bg-white px-4 py-6 shadow-sm sm:px-9 sm:py-8 lg:px-10"
            >
              <div className="flex items-start gap-3 border-b border-[#dfe7f0] pb-5 sm:items-center">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#edf5ff] text-blue-600">
                  <Hash size={14} strokeWidth={2.5} />
                </span>
                <h2 className="min-w-0 break-words text-xl font-extrabold leading-tight text-[#101722] sm:text-2xl">
                  <LocalizedText>{section.title}</LocalizedText>
                </h2>
              </div>

              <div className="mt-7 space-y-2 text-[15px] font-medium leading-8 text-[#6e84a3]">
                {section.content.map(renderBlock)}
              </div>
            </section>
          ))}

          <p className="sr-only">{language === "ar" ? `عدد أقسام هذا المستند: ${sectionCount}.` : `This document contains ${sectionCount} sections.`}</p>
        </div>
      </section>
    </div>
  );
};

export default LegalDocumentPage;
