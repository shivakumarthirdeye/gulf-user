export function getListingMapEmbedUrl(location) {
  const { latitude, longitude } = location || {};
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) return "";

  const delta = 0.01;
  const bounds = [
    Math.max(-180, longitude - delta),
    Math.max(-90, latitude - delta),
    Math.min(180, longitude + delta),
    Math.min(90, latitude + delta),
  ];
  const params = new URLSearchParams({
    bbox: bounds.join(","),
    layer: "mapnik",
    marker: `${latitude},${longitude}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params}`;
}

export function getSavedGoogleMapsUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return "";
  }
  if (!["http:", "https:"].includes(url.protocol) ||
      url.username || url.password || url.port) return "";

  const supported = url.hostname === "maps.app.goo.gl" ||
    (url.hostname === "goo.gl" && url.pathname.startsWith("/maps/")) ||
    url.hostname === "maps.google.com" ||
    (/^(?:www\.)?google\.(?:com|com\.bh|com\.sa|ae|com\.kw|com\.om|com\.qa)$/.test(url.hostname) &&
      /^\/maps(?:\/|$)/.test(url.pathname));
  if (!supported) return "";
  url.protocol = "https:";
  return url.href;
}
