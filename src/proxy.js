import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createContentSecurityPolicy } from "./config/contentSecurityPolicy.js";
import { getBrowseCountry, usesUrlLanguage } from "./utils/countryRouting";

export function proxy(request) {
  const requestHeaders = new Headers(request.headers);
  // Never accept externally supplied routing context.
  requestHeaders.delete("x-gic-country");
  requestHeaders.delete("x-gic-language");
  requestHeaders.delete("x-gic-seo-resource");
  const pathname = request.nextUrl.pathname;
  // Overwrite client-supplied context; layouts cannot read the route directly.
  requestHeaders.set("x-gic-pathname", pathname);
  if (/^\/(listing|seller)\/[a-zA-Z0-9-]+$/.test(pathname)) {
    requestHeaders.set("x-gic-seo-resource", pathname);
  }
  if (usesUrlLanguage(pathname)) {
    const country = getBrowseCountry(pathname);
    if (country) requestHeaders.set("x-gic-country", country.code);
    requestHeaders.set("x-gic-language", request.nextUrl.searchParams.get("lang") === "ar" ? "ar" : "en");
  }
  const policy = createContentSecurityPolicy(randomBytes(16).toString("base64"));
  // Next.js reads the request policy to nonce its generated scripts.
  requestHeaders.set("Content-Security-Policy", policy);
  return NextResponse.next({
    request: { headers: requestHeaders },
    headers: {
      "Content-Security-Policy": policy,
      // A response containing a nonce must never be reused for another page load.
      "Cache-Control": "private, no-store",
    },
  });
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
