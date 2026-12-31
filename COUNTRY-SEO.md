# Country browsing and SEO

## Admin SEO settings by country

The admin's existing country filter scopes every editable SEO field: title, description, keywords and schema type. "All Countries" edits global defaults; it does not overwrite country overrides. Selected-country forms show raw overrides. Empty country fields inherit their global counterpart. The existing global records and unique pageType index remain intact; overrides are stored under `countrySettings.<ISO>` in the same document. No data migration is required.

The storefront requests the URL country's SEO for country browsing pages. Unprefixed browsing uses Bahrain SEO. Individual listing/seller pages and their sitewide schema resolve country from the content, not visitor cookies. Other global URLs use global SEO. Configured homepage/category titles and descriptions are used verbatim. Existing item-generated titles/descriptions on detail pages retain priority; country SEO supplies their fallback text, keywords and schema type. Arabic continues through the existing translation service with country-specific translation cache paths.

SEO requests are deduplicated per page request without a persistent frontend cache, so saved settings appear on the next fresh page request. The root schema also updates during client navigation. Deploy the updated backend before the admin/storefront so country query parameters are handled before country edits become available. Deployments and live database writes are not part of the implementation checks.

Country homepages and search/category pages use `/ae`, `/sa`, `/bh`, `/kw`, `/om`, and `/qa` prefixes. Examples: `/sa`, `/ae/search/cars`, `/bh/search/motorcycles`. Country routes reuse the existing pages and APIs. Listing and seller detail pages retain their current canonical URLs.

The URL country overrides cookies, account preferences, geolocation, and conflicting query country parameters. Initial country results and listing links render on the server. Country navigation uses ordinary links, and changing location while browsing navigates to the corresponding country page. City selection remains a preference; indexed country pages represent the whole country.

Browse URLs render English by default. `?lang=ar` is the stable Arabic version, including when cookies say otherwise. The language selector updates this parameter. Country browse pages use self-referencing language canonicals: English uses the base URL and Arabic retains only `?lang=ar`. Unprefixed browsing canonicalizes to Bahrain in the selected language. Reciprocal English/Arabic region alternates remain in page HTML. Country/category filter query variations remain `noindex, follow` and canonicalize to the corresponding language's base country/category page. Pages without their own canonical inherit a server-generated canonical for the requested pathname; listing and seller pages preserve their canonical slugs.

Private/account routes, including login, registration, profile, checkout, saved vehicles and dealer setup, inherit server-rendered `noindex, follow`. Robots.txt allows crawling so Google can read these directives; authentication remains responsible for protecting private data. Private routes remain excluded from the sitemap. Sitemap dates are included only when a real database update date is available, rather than regenerated on each request.

The preferred production domain is `https://www.gulfincart.com`. The Next config redirects `gulfincart.com` to `www.gulfincart.com`, preserving paths and query parameters, in the same direction as the existing hosting redirect. The configured GulfInCart site origin is normalized to www for metadata and sitemaps. Keep www as the hosting provider's preferred domain. Confirm this on the deployed domain; local checks cannot verify hosting settings or Search Console reports.

Unprefixed browse routes remain accessible and render Bahrain content in the initial server HTML. They canonicalize to the corresponding `/bh` URL, which is also the `x-default` alternate; the sitemap lists country URLs rather than duplicate unprefixed aliases. On unprefixed browsing, a saved service location takes priority, otherwise IP detection selects a supported Gulf country and city/region (or that country's default city), saves it and replaces the URL with its country-prefixed equivalent. Explicit country URLs never auto-redirect based on IP or account location. Outside-Gulf visitors and failed/timed-out lookups stay on the requested URL with Bahrain content and the existing location modal; this fallback is not saved as a user choice. No special crawler handling is used. Footer country links expose every country. Only supported country codes and canonical category slugs are valid country routes; other values return 404.

`src/proxy.js` derives server country/language context from the request URL and removes externally supplied context headers. Keep this proxy enabled when deploying. The frontend requires a Next.js server runtime.

## Validation

- `node --test tests/*.test.mjs`: country API scoping, navigation URL preservation, reciprocal metadata, full sitemap coverage, XML serialization, error handling, and existing language checks.
- `node scripts/verifyCountryPages.mjs`: launches a temporary Next dev server and fixture API, verifies initial crawler HTML for all six countries, country homepage, conflicting cookies/headers, Arabic, filtered-page indexing, 404s and sitemap; shuts down its processes afterward. It uses temporary font response fixtures to avoid network-dependent font downloads.
- Set `SITEMAP_QA_OVERFLOW=1` when running that script to verify real `/sitemap2.xml` and `/sitemap3.xml` routes, per-file URL counts, unavailable-file 404s and discovery through `robots.txt` with 98,001 fixture listings.
- Set `LOCATION_QA_BROWSER=1` to also run headless browser checks for location detection, country URL priority, the existing modal and desktop/mobile XML styling. This uses the sibling server's `puppeteer-core` dependency and Chrome; override `LOCATION_QA_BROWSER_PATH` when needed. Optional `LOCATION_QA_SCREENSHOT` and `LOCATION_QA_MOBILE_SCREENSHOT` paths save sitemap previews.
- `npm run build`: use the real production HTTPS environment values. Local HTTP values intentionally fail production environment validation. Compilation checks can use temporary valid HTTPS example origins, but those generated artifacts are for verification only and must not be deployed.

## Deployment

Build and deploy with the real production `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL`, and dealer dashboard URL. Confirm country pages and `/sitemap.xml` on the deployed site, then submit `/sitemap.xml` in Google Search Console and inspect representative country URLs. `/sitemap.xml` is a regular URL sitemap containing the first 49,000 unique URLs. Overflow uses `/sitemap2.xml`, `/sitemap3.xml`, etc., with up to 49,000 URLs each; nonexistent files return 404. There is no sitemap index. `robots.txt` automatically advertises every currently available sitemap. Sitemap generation runs on request, so the frontend build does not require the sitemap API to be available. Country changes require no database migration.

## SEO report 2 metadata and schema

Listing titles are generated from make, model, model year (`manufacturingYear`), sale/rental purpose and the listing country. Descriptions use complete templates with actual location, aiming for 140–160 characters where practical. Long names remain intact rather than being cut mid-sentence. Special numbers and categories without a make/model use their actual identifying fields. Existing canonical paths are preserved.

Public dealer responses now include the existing business category. Dealer titles and descriptions use that category and actual location. The initial HTML includes business-specific schema independently of the admin Schema Type field; unknown business categories use LocalBusiness, while private sellers use Person. No new business data or migration is required. Deploy the backend before the storefront so existing categories are available.

The sitewide schema is an Organization named GulfInCart with a stable www identity. Every country homepage emits a WebSite referencing that Organization. Homepage titles and descriptions retain existing admin behavior. Blank or invalid manually entered schema types cannot suppress or corrupt these automatic schemas. The Homepage, Sitewide Defaults / Schema, and Dealer Profile Schema Type fields are no longer used to choose these automatic types; other sections retain their existing setting.

All Countries configures global values within each SEO section. Empty country overrides inherit from that same section. The Sitewide Defaults / Schema section supplies root metadata fallbacks; blank global text falls back to built-in site text. The admin now explains this behavior.

`node --test tests/reportSeo.test.mjs` covers all GCC countries, category fallbacks, sale/rent, Arabic, business types, canonical origins and safe JSON-LD serialization. `node scripts/verifyCountryPages.mjs` additionally checks initial HTML for listing and dealer metadata, automatic dealer schema with an empty schema setting, and all six homepage schemas with invalid manual schema settings.
