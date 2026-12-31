import { API_BASE_URL, UI_ASSET_BASE_URL } from "./env.js";

const isDevelopment = process.env.NODE_ENV === "development";
const apiOrigin = new URL(API_BASE_URL).origin;
// Only the configured asset host (NEXT_PUBLIC_UI_ASSET_BASE_URL) is allowed; no buckets are hardcoded.
const storageOrigins = UI_ASSET_BASE_URL ? new URL(UI_ASSET_BASE_URL).origin : "";

export function createContentSecurityPolicy(nonce) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    // Next.js, React components and Leaflet use inline styles.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${storageOrigins} https://flagcdn.com https://*.maps.wikimedia.org https://unpkg.com/leaflet@1.9.4/dist/images/`,
    `media-src 'self' blob: ${storageOrigins}`,
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin} ${storageOrigins} https://ipapi.co https://nominatim.openstreetmap.org https://firebaseinstallations.googleapis.com https://fcmregistrations.googleapis.com${isDevelopment ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
    "frame-src https://www.openstreetmap.org",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
