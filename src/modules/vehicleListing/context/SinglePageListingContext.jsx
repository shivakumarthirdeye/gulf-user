"use client";

import { createContext, useContext, useLayoutEffect, useRef } from "react";

export const SinglePageListingContext = createContext(null);
export const ListingSectionContext = createContext(null);

export const useSinglePageListing = () => useContext(SinglePageListingContext);

// Reuse each section's existing validator and payload builder.
export const useRegisterListingSection = (onSave) => {
  const section = useContext(ListingSectionContext);
  const callback = useRef(onSave);
  useLayoutEffect(() => { callback.current = onSave; });
  useLayoutEffect(() => {
    if (!section) return;
    return section.register((settings) => callback.current(settings));
  }, [section]);
  return Boolean(section);
};

export const useSinglePageWizard = () => useSinglePageListing().wizard;
