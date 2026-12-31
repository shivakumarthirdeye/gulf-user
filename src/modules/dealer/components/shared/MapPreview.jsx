"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// English-labeled OSM tiles via Wikimedia's tile server. Standard OSM tiles
// (openstreetmap.org/export/embed.html, which this replaces) bake labels
// into the raster image server-side using each region's local-language
// "name" tag — there's no language param for that embed. Wikimedia's
// "osm-intl" layer is a separate render that supports ?lang=en to force
// English labels globally (falls back to the local name where no English
// name exists in OSM data).
const TILE_URL = "https://{s}.maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png?lang=en";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, ' +
  '<a href="https://wikimediafoundation.org/wiki/Maps_Terms_of_Use">Wikimedia</a>';

export default function MapPreview({ lat, lng, zoom = 15, className = "" }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  // Create the map once on mount
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      // Leaflet's default marker icon paths break under most bundlers
      // (webpack/Turbopack rewrite the asset URLs) — point explicitly at
      // the CDN copies instead of relying on the bundled defaults.
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current, {
        center: [lat, lng],
        zoom,
        scrollWheelZoom: false,
      });

      L.tileLayer(TILE_URL, {
        subdomains: ["a", "b", "c"],
        maxZoom: 19,
        attribution: TILE_ATTRIBUTION,
      }).addTo(map);

      markerRef.current = L.marker([lat, lng]).addTo(map);
      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center + move the marker whenever coordinates change, without
  // tearing down and recreating the whole map instance.
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    mapRef.current.setView([lat, lng], zoom);
    markerRef.current.setLatLng([lat, lng]);
  }, [lat, lng, zoom]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ minHeight: 160 }}
    />
  );
}