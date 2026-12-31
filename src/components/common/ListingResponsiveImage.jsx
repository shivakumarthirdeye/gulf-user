"use client";
/* eslint-disable @next/next/no-img-element -- consumes responsive WebP derivatives generated in S3. */

import { useCallback, useState } from "react";

export default function ListingResponsiveImage({
  src,
  variants = [],
  alt = "",
  sizes = "100vw",
  className = "",
  loading = "lazy",
  fetchPriority,
  onLoad,
  onError,
  ref,
  ...props
}) {
  const [fallbackFor, setFallbackFor] = useState(null);
  const useOriginal = fallbackFor === src;
  const sortedVariants = Array.isArray(variants)
    ? variants
      .filter((variant) => Number.isFinite(Number(variant?.width)) && variant?.url)
      .sort((first, second) => Number(first.width) - Number(second.width))
    : [];

  const handleImageRef = useCallback((image) => {
    // A responsive source can fail before React attaches the error handler.
    if (image?.complete && image.currentSrc && image.srcset && !image.naturalWidth) {
      setFallbackFor(src);
    }
    if (typeof ref === "function") return ref(image);
    if (ref) ref.current = image;
  }, [ref, src]);

  return (
    <img
      {...props}
      ref={handleImageRef}
      src={src}
      srcSet={!useOriginal && sortedVariants.length
        ? sortedVariants.map((variant) => `${variant.url} ${Number(variant.width)}w`).join(", ")
        : undefined}
      sizes={sizes}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onLoad={onLoad}
      onError={(event) => {
        if (!useOriginal) setFallbackFor(src);
        onError?.(event);
      }}
    />
  );
}
