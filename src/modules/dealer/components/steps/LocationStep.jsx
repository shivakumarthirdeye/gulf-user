"use client";

// src/modules/dealer/components/steps/LocationStep.jsx

import { useEffect, useMemo, useState } from "react";
import { MapPin, AlertCircle, Loader2 } from "lucide-react";
import axios from "axios";
import {
  GULF_COUNTRIES,
  getNormalizedLocationCity,
  getNormalizedLocationCountry,
  getNormalizedLocationState,
} from "@/modules/vehicleListing/config/gulfLocations.config";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { Field, Input, Select, StepHeading } from "../shared/FormFields";

// Validate Location Step
export function validateLocationStep(location) {
  const errors = {};

  if (!location?.address?.trim()) {
    errors.address = "Business address is required";
  }
  if (!location?.country?.trim()) {
    errors.country = "Country is required";
  }
  if (!location?.state?.trim()) {
    errors.state = "State / Governorate is required";
  }
  if (!location?.city?.trim()) {
    errors.city = "City is required";
  }

  return errors;
}

// Pulls a {lat, lng} pair directly out of the common Google Maps URL shapes
// that already embed coordinates. Returns null (not an error) when no
// coordinate pattern matches — that just means the URL is a name-only
// "place" link, and the caller falls back to geocoding the place name.
function extractCoordsFromUrl(url) {
  // @lat,lng,zoom (most common — from "Share" > copy link on a dropped pin)
  let match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  // ?q=lat,lng or &q=lat,lng
  match = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  // !3dLAT!4dLNG (embedded in "data=" param on some place URLs)
  match = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  return null;
}

// Pulls the human-readable place name out of a /maps/place/<name>/... URL,
// e.g. ".../maps/place/Abu+Dhabi,+United+Arab+Emirates" -> "Abu Dhabi, United Arab Emirates"
// Returns null if the URL isn't a /place/ URL at all (e.g. a bare goo.gl link).
function extractPlaceName(url) {
  const match = url.match(/\/maps\/place\/([^/@]+)/);
  if (!match) return null;

  try {
    return decodeURIComponent(match[1].replace(/\+/g, " "));
  } catch {
    return null;
  }
}

function parseGoogleMapsUrl(url) {
  if (!url || typeof url !== "string") return null;

  const trimmed = url.trim();

  if (/goo\.gl\/maps|maps\.app\.goo\.gl/i.test(trimmed)) {
    return { error: "short-link" };
  }

  const coords = extractCoordsFromUrl(trimmed);
  if (coords) return coords;

  const placeName = extractPlaceName(trimmed);
  if (placeName) return { needsGeocode: true, placeName };

  return { error: "unparseable" };
}

// Debounce hook — waits for the value to stop changing before returning
// the latest version, so we don't fire a geocode request on every
// keystroke while the user is still pasting/editing the link.
function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

const getServiceCountryByName = (countryName = "") => {
  const normalized = getNormalizedLocationCountry(countryName);

  return GULF_COUNTRIES.find((country) => country.name === normalized) || null;
};

const getServiceCountryFromUser = (user) => {
  const userCountryIso = String(user?.countryISO || user?.countryIso || "").toUpperCase();
  const userCountryName = getNormalizedLocationCountry(user?.country || "");

  return (
    GULF_COUNTRIES.find((country) => country.iso2 === userCountryIso) ||
    GULF_COUNTRIES.find((country) => country.name === userCountryName) ||
    null
  );
};

export default function LocationStep({ draft, updateDraft, errors = {} }) {
  const { user } = useAuth();
  const location = useMemo(() => draft?.location || {}, [draft?.location]);
  const lockedCountry = getServiceCountryFromUser(user);
  const selectedCountry = lockedCountry || getServiceCountryByName(location.country);
  const governorateOptions = selectedCountry?.governorates || [];
  const selectedGovernorateName = getNormalizedLocationState(
    location.country,
    location.state,
    location.city
  );
  const selectedGovernorate =
    governorateOptions.find((item) => item.name === selectedGovernorateName) ||
    null;
  const cityOptions = selectedGovernorate?.cities || [];
  const selectedCity = getNormalizedLocationCity(
    location.country,
    location.city,
    selectedGovernorateName
  );

  useEffect(() => {
    if (!lockedCountry || location.country === lockedCountry.name) return;

    updateDraft({
      location: {
        ...location,
        country: lockedCountry.name,
        countryIso: lockedCountry.iso2,
        state: "",
        city: "",
      },
    });
  }, [lockedCountry, location, updateDraft]);

  const update = (key, value) => {
    updateDraft({
      location: {
        ...location,
        [key]: value,
      },
    });
  };

  const handleCountryChange = (value) => {
    updateDraft({
      location: {
        ...location,
        country: value,
        countryIso:
          GULF_COUNTRIES.find((country) => country.name === value)?.iso2 || "",
        state: "",
        city: "",
      },
    });
  };

  const handleStateChange = (value) => {
    const governorate = governorateOptions.find((item) => item.name === value);

    updateDraft({
      location: {
        ...location,
        state: value,
        city: governorate?.cities?.[0] || "",
      },
    });
  };

  const handleCityChange = (value) => {
    updateDraft({
      location: {
        ...location,
        state:
          selectedGovernorateName ||
          governorateOptions.find((item) => item.cities.includes(value))?.name ||
          "",
        city: value,
      },
    });
  };

  const debouncedUrl = useDebouncedValue(location.googleMapsUrl, 500);

  const parsed = useMemo(
    () => parseGoogleMapsUrl(debouncedUrl),
    [debouncedUrl]
  );

  // Direct coordinates (from a pin-share URL) resolve instantly with no
  // network call. Name-only "place" URLs go through geocodedCoords below.
  const directCoords = parsed && !parsed.error && !parsed.needsGeocode ? parsed : null;

  const [geocodedCoords, setGeocodedCoords] = useState(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (!parsed?.needsGeocode) {
      const timer = window.setTimeout(() => {
        if (!cancelled) {
          setGeocodedCoords(null);
          setGeocodeError(false);
        }
      }, 0);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    const timer = window.setTimeout(() => {
      if (!cancelled) {
        setGeocoding(true);
        setGeocodeError(false);
      }
    }, 0);

    if (!parsed.placeName) {
      return;
    }

    axios
      .get("https://nominatim.openstreetmap.org/search", {
        params: {
          format: "json",
          limit: 1,
          q: parsed.placeName,
        },
      })
      .then((response) => {
        const results = response.data;
        if (cancelled) return;
        if (results?.[0]) {
          setGeocodedCoords({
            lat: parseFloat(results[0].lat),
            lng: parseFloat(results[0].lon),
          });
        } else {
          setGeocodedCoords(null);
          setGeocodeError(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGeocodedCoords(null);
          setGeocodeError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setGeocoding(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [parsed?.needsGeocode, parsed?.placeName]);

  const coords = directCoords || geocodedCoords;

  const embedSrc = useMemo(() => {
    if (!coords) return "";
    const { lat, lng } = coords;
    const delta = 0.01;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].join(
      "%2C"
    );
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  }, [coords]);

  return (
    <div className="p-4 sm:p-6">
        <StepHeading
          title="Contact & Location"
          description="Help customers find and reach you. Your location will appear on your showroom profile and map."
        />

        <div className="grid gap-5 md:grid-cols-2">
          {/* Business Address */}
          <div className="md:col-span-2">
            <Field label="Business Address" required error={errors.address}>
              <Input
                value={location.address || ""}
                onChange={(value) => update("address", value)}
                placeholder="Street address, building name, floor..."
              />
            </Field>
          </div>

          {/* Country */}
          <Field label="Country" required error={errors.country}>
            <Select
              value={lockedCountry?.name || location.country || ""}
              onChange={handleCountryChange}
              disabled={Boolean(lockedCountry)}
            >
              <option value="">Select Country</option>
              {GULF_COUNTRIES.map((country) => (
                <option key={country.iso2} value={country.name}>
                  {country.name}
                </option>
              ))}
            </Select>
          </Field>

          {/* State */}
          <Field label="State / Governorate" required error={errors.state}>
            <Select
              value={selectedGovernorateName || ""}
              onChange={handleStateChange}
              disabled={!selectedCountry}
            >
              <option value="">Select State / Governorate</option>
              {governorateOptions.map((governorate) => (
                <option key={governorate.name} value={governorate.name}>
                  {governorate.name}
                </option>
              ))}
            </Select>
          </Field>

          {/* City */}
          <Field label="City" required error={errors.city}>
            <Select
              value={cityOptions.includes(selectedCity) ? selectedCity : ""}
              onChange={handleCityChange}
              disabled={!selectedGovernorate}
            >
              <option value="">Select City</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </Select>
          </Field>

          {/* Google Maps */}
          <div className="md:col-span-2">
            <Field label="Maps Link">
              <Input
                value={location.googleMapsUrl || ""}
                onChange={(value) => update("googleMapsUrl", value)}
                placeholder="https://maps.google.com/..."
              />
            </Field>

            {location.googleMapsUrl && parsed?.error === "short-link" && (
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle size={13} />
                Shortened links (goo.gl/maps) can&apos;t be read directly — open
                it in your browser and paste the full expanded URL instead.
              </p>
            )}

            {location.googleMapsUrl && parsed?.error === "unparseable" && (
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle size={13} />
                Couldn&apos;t recognize this as a Maps link.
              </p>
            )}

            {geocoding && (
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                <Loader2 size={13} className="animate-spin" />
                Looking up location...
              </p>
            )}

            {geocodeError && (
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle size={13} />
                Couldn&apos;t find that place. Try a more specific link — e.g.
                drop a pin on the exact building and copy that link instead.
              </p>
            )}
          </div>
        </div>

        {/* Map Preview */}
        <div className="mt-8">
          <h3 className="mb-3 text-sm font-semibold text-slate-800">
            Map Preview
          </h3>

          {coords ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <iframe
                title="Business location map"
                className="h-56 w-full sm:h-72"
                src={embedSrc}
                loading="lazy"
              />
            </div>
          ) : (
            <div className="relative flex h-56 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50">
              <div
                className="
                  absolute inset-0 opacity-40
                  [background-image:linear-gradient(#b8d0bd_1px,transparent_1px),linear-gradient(90deg,#b8d0bd_1px,transparent_1px)]
                  [background-size:80px_50px]
                "
              />
              <MapPin className="relative z-10 text-blue-600" size={38} />
              <span className="absolute bottom-4 rounded-lg bg-white px-4 py-2 text-xs text-slate-500 shadow">
                {geocoding
                  ? "Looking up location..."
                  : "Enter Maps link to pin your location"}
              </span>
            </div>
          )}
        </div>
    </div>
  );
}
