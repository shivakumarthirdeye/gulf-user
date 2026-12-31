"use client";

import { useEffect, useRef } from "react";

import { useLanguage } from "@/context/LanguageContext";
import { translateStaticText } from "@/i18n/staticTranslations";

const TEXT_NODE = 3;
const ATTRIBUTE_NAMES = ["aria-label", "placeholder", "title", "alt"];
const SKIP_TEXT_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);
const SKIP_ATTRIBUTE_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE"]);
const attributeTranslations = new WeakMap();

const getRoot = () => document.body;

const translateNode = (node, language) => {
  if (!node || node.nodeType !== TEXT_NODE) {
    return;
  }

  const parent = node.parentElement;

  if (!parent || SKIP_TEXT_TAGS.has(parent.tagName)) {
    return;
  }

  if (
    !node.__gicOriginalText ||
    (node.nodeValue !== node.__gicOriginalText &&
      node.nodeValue !== node.__gicLastTranslatedText)
  ) {
    node.__gicOriginalText = node.nodeValue;
  }

  const nextValue =
    language === "ar" ? translateStaticText(language, node.__gicOriginalText) : node.__gicOriginalText;

  if (node.nodeValue !== nextValue) {
    node.nodeValue = nextValue;
  }

  node.__gicLastTranslatedText = nextValue;
};

const translateAttributes = (element, language) => {
  if (!element || element.nodeType !== 1 || SKIP_ATTRIBUTE_TAGS.has(element.tagName)) {
    return;
  }

  ATTRIBUTE_NAMES.forEach((attributeName) => {
    if (!element.hasAttribute(attributeName)) {
      return;
    }

    const current = element.getAttribute(attributeName);
    const translations = attributeTranslations.get(element);
    const previous = translations?.[attributeName];
    const original = previous && current === previous.translated ? previous.original : current;

    const nextValue = language === "ar" ? translateStaticText(language, original) : original;

    if (current !== nextValue) {
      element.setAttribute(attributeName, nextValue);
    }

    if (nextValue !== original) {
      const record = translations || {};
      record[attributeName] = { original, translated: nextValue };
      if (!translations) attributeTranslations.set(element, record);
    } else if (previous) {
      delete translations[attributeName];
    }
  });
};

const translateTree = (root, language) => {
  if (!root) {
    return;
  }

  translateAttributes(root, language);

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let current = walker.nextNode();

  while (current) {
    if (current.nodeType === TEXT_NODE) {
      translateNode(current, language);
    } else {
      translateAttributes(current, language);
    }

    current = walker.nextNode();
  }
};

const StaticTextLocalizer = () => {
  const { language } = useLanguage();
  const hasLocalized = useRef(false);

  useEffect(() => {
    // English pages already render their original text. Only visit the DOM
    // in English if it may contain text that needs to be restored.
    if (language === "en" && !hasLocalized.current) return;
    hasLocalized.current = true;

    let frame = 0;
    const applyTranslations = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => translateTree(getRoot(), language));
    };

    applyTranslations();

    const observer = new MutationObserver(applyTranslations);
    observer.observe(getRoot(), {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTE_NAMES,
    });

    window.addEventListener("gic-language-change", applyTranslations);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("gic-language-change", applyTranslations);
    };
  }, [language]);

  return null;
};

export default StaticTextLocalizer;
