"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { SERVICE_COUNTRIES } from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";

const LocationImage = ({ src, alt }) => {
  return (
    <div
      aria-label={alt}
      className="h-14 w-full overflow-hidden rounded-md bg-slate-100 bg-cover bg-center"
      role="img"
      style={{ backgroundImage: `url(${src})` }}
    />
  );
};

const LocationSelectorModal = () => {
  const { st } = useLanguage();
  const {
    closeLocationModal,
    isLocationModalOpen,
    isLocationRequired,
    selectedCity,
    selectedCountry,
    setSelectedLocation,
  } = useLocation();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredCountries = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    if (!normalizedSearch) return SERVICE_COUNTRIES;

    return SERVICE_COUNTRIES.map((country) => {
      const countryMatches = country.name.toLowerCase().includes(normalizedSearch);
      const matchingCities = country.cities.filter((city) =>
        city.name.toLowerCase().includes(normalizedSearch)
      );

      if (countryMatches) return country;
      if (!matchingCities.length) return null;

      return {
        ...country,
        cities: matchingCities,
      };
    }).filter(Boolean);
  }, [searchTerm]);

  if (!isLocationModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/55 px-2 py-2 sm:px-4 sm:py-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-modal-title"
        className="mx-auto flex h-[calc(100dvh-16px)] w-full max-w-[806px] flex-col overflow-hidden rounded-lg bg-white shadow-2xl sm:h-auto sm:max-h-[calc(100vh-32px)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2
              id="location-modal-title"
              className="text-lg font-bold text-slate-950 sm:text-2xl"
            >
              {st("Select your city")}
            </h2>
            {isLocationRequired && (
              <p className="mt-1.5 text-xs text-slate-500">
                {st("Please choose a service location to continue.")}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={closeLocationModal}
            disabled={isLocationRequired && !selectedCountry}
            className="rounded-md p-1.5 text-slate-950 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={st("Close location selector")}
          >
            <X size={22} />
          </button>
        </div>

        <div className="border-b border-slate-100 px-4 py-3 sm:px-6">
          <label className="flex h-9 items-center gap-2 rounded-md border border-slate-300 px-3 text-slate-400 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-50">
            <Search size={16} />
            <span className="sr-only">{st("Search city")}</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={st("Search for your city")}
              className="w-full bg-transparent text-xs text-slate-950 outline-none placeholder:text-slate-400"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {filteredCountries.length ? (
            <div className="space-y-5 pb-5">
              {filteredCountries.map((country) => (
                <section key={country.iso2}>
                  <h3 className="text-base font-bold text-slate-800">
                    {st(country.name)}
                  </h3>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-3 min-[420px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
                    {country.cities.map((city) => {
                      const isSelected =
                        selectedCountry?.iso2 === country.iso2 &&
                        selectedCity?.name === city.name;

                      return (
                        <button
                          key={`${country.iso2}-${city.name}`}
                          type="button"
                          onClick={() => setSelectedLocation(country, city)}
                          className={`rounded-md p-1 text-center ${
                            isSelected
                              ? "bg-blue-50 ring-2 ring-blue-600"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <LocationImage src={city.imageUrl} alt={st(city.name)} />
                          <span className="mt-1.5 block min-h-7 text-[11px] font-bold leading-3 text-slate-800">
                            {st(city.name)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs font-medium text-slate-500">
              {st("No service location found.")}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default LocationSelectorModal;
