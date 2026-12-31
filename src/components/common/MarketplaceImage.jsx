"use client";

import ListingResponsiveImage from "./ListingResponsiveImage";

export default function MarketplaceImage({ src, alt, variants, ...props }) {
  const { fill, className = "", ...imageProps } = props;
  return (
    <ListingResponsiveImage
      {...imageProps}
      src={src}
      variants={variants}
      alt={alt}
      className={`${fill ? "absolute inset-0 h-full w-full" : ""} ${className}`.trim()}
    />
  );
}
