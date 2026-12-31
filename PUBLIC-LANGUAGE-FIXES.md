# Signed-out Arabic / English language fixes

Implemented 15 October 2026. Scope: user pages accessible before login, excluding forms and form validation. Existing authenticated-route access rules remain in place; pricing and account management have not been opened to guests.

## Changes

- Added 258 public Arabic messages and 216 unique legal-content translations, preserving the English source text.
- Added React-owned `LocalizedText` boundaries for public headings, informational copy, navigation, cards, comparison controls and shared section headings. Existing fallback localization remains available for legacy UI.
- Translated all 20 Terms sections and all 12 Privacy sections. Legal downloads use the same selected-language content as the page, with a language suffix in the filename.
- Added a language selector to the signed-out authentication layout. Localized its marketing/testimonial panel, footer and guest-navigation link; form fields and validation remain outside this change.
- Localized rental-price units for all six service-country currencies, relative dates, specification units, comparison counts, recommendation headings, accessibility labels and fallback metadata.
- Added Arabic versions of default advertisement creatives using responsive HTML/CSS text. Uploaded advertiser images retain their original content.
- Improved logical RTL alignment, directional arrows, public category carousel positioning, testimonial swiping, compact statistics formatting and URL readability.
- Fixed Arabic FAQ search to match the translated question/answer content. Removed a JSX fragment from the search-string construction.
- Made the homepage tolerate an unavailable statistics endpoint, consistent with its other optional API sections; an offline statistics request no longer prevents public content from rendering.

## Verification

- `node --test tests/publicLanguage.test.mjs tests/advertisementFallbacks.test.mjs`: 11 tests passed. Tests cover all added public messages, full legal paragraph coverage, English preservation, six-country rental formatting, dynamic accessibility copy, identifier preservation and Arabic relative-date grammar.
- Targeted ESLint checks passed for changed public components and translation modules.
- Production compilation passed using `next build --webpack`: all 39 generated pages completed. The environment could not fetch Google Fonts, so this compilation used temporary font responses through Next's test environment variable. No font configuration, dependencies or `.env` files were changed. A normal production build still needs access to Google Fonts.
- Live browser checks confirmed English → Arabic → English selection, cookie persistence across navigation, Arabic About/FAQ/Terms/Privacy/dealer informational pages, Career/Contact non-form text, comparison empty-state content, and the login marketing panel.
- Downloaded `terms-and-conditions-ar.txt` through the browser and inspected its Arabic content.
- HTTP checks returned Arabic `lang` and RTL `dir` for `/`, `/search`, `/career`, `/contact-us`, `/compare`, `/login`, `/register`, and a 404 route. Public content pages returned 200; the unknown route correctly returned 404.

## Verification limits

The local backend API was unavailable during browser QA. Public fallback/error states were exercised, but populated listing/seller records, live catalog menus and provider-generated content translations could not be verified end-to-end. Their existing language-aware API paths remain in place. User-entered text and uploaded advertising artwork depend on the supplied content and backend translation service; they are not rewritten as UI labels.

The browser's viewport capability did not change its actual 1280px viewport, so a separate physical/mobile-browser layout pass remains advisable. RTL source fixes and desktop browser rendering were checked; exhaustive mobile acceptance testing is not claimed.

Existing unrelated working-tree changes were preserved.
