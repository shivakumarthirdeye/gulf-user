"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { countryBrowseHref, getBrowseCountry, getRouteCountry, isBrowsePath, stripCountryPrefix } from "@/utils/countryRouting";

import {
  findServiceCountryByIso,
  findServiceCity,
  getDefaultCityForCountry,
  getServiceCountryCode,
} from "@/constants/serviceLocations";
import { updateCurrentUserLocationApi } from "@/modules/auth/api/authApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { detectServiceLocation } from "@/utils/detectServiceCountry";
import {
  getStoredServiceLocation,
  setStoredServiceLocation,
} from "@/utils/locationStorage";

const LocationContext = createContext(null);

const buildLocation = (country, city) => ({
  country: {
    name: country.name,
    iso2: country.iso2,
    slug: country.slug,
    imageUrl: country.imageUrl,
  },
  city: city
    ? {
        name: city.name,
        imageUrl: city.imageUrl,
      }
    : null,
});

export const LocationProvider = ({ children, initialCountryIso }) => {
  const router = useRouter();
  const pathname = usePathname();
  const routeCountryIso = getRouteCountry(pathname)?.code;
  const routeCountry = findServiceCountryByIso(routeCountryIso?.toUpperCase());
  const browseCountry = findServiceCountryByIso(getBrowseCountry(pathname)?.code);
  const { isLoading: isAuthLoading, refreshUser, user } = useAuth();
  const [storedSelectedLocation, setSelectedLocationState] = useState(() => {
    const country = findServiceCountryByIso(initialCountryIso?.toUpperCase());
    return country ? buildLocation(country, null) : null;
  });
  const selectedLocation = useMemo(() => browseCountry
    ? buildLocation(browseCountry, storedSelectedLocation?.country?.iso2 === browseCountry.iso2 ? storedSelectedLocation.city : null)
    : storedSelectedLocation, [browseCountry, storedSelectedLocation]);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isLocationRequired, setIsLocationRequired] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(true);

  const syncUserCurrentLocation = useCallback(
    async (location) => {
      if (!user || !location?.country?.iso2 || !location?.city?.name) return;

      try {
        await updateCurrentUserLocationApi({
          countryIso: location.country.iso2,
          countryCode: getServiceCountryCode(location.country.iso2),
          city: location.city.name,
        });
        await refreshUser();
      } catch (error) {
        console.error("Failed to sync current city:", error);
      }
    },
    [refreshUser, user],
  );

  const saveSelectedLocation = useCallback((country, city) => {
    const nextCity = city || getDefaultCityForCountry(country);
    const nextLocation = buildLocation(country, nextCity);

    setSelectedLocationState(nextLocation);
    setStoredServiceLocation(nextLocation);
    setIsLocationRequired(false);
    setIsLocationModalOpen(false);
    if (isBrowsePath(stripCountryPrefix(pathname))) {
      router.push(countryBrowseHref(pathname, window.location.search, country.iso2));
    } else {
      router.refresh();
    }
    syncUserCurrentLocation(nextLocation);
  }, [pathname, router, syncUserCurrentLocation]);

  const openLocationModal = useCallback(() => {
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    if (!selectedLocation && !isBrowsePath(stripCountryPrefix(pathname))) return;

    setIsLocationModalOpen(false);
  }, [pathname, selectedLocation]);

  useEffect(() => {
    if (!routeCountry) return;
    // Remember an explicit country visit for subsequent detail-page navigation.
    const saved = getStoredServiceLocation();
    const location = buildLocation(routeCountry, saved?.country?.iso2 === routeCountry.iso2 ? saved.city : null);
    setStoredServiceLocation(location);
    queueMicrotask(() => setSelectedLocationState(location));
  }, [routeCountry]);

  useEffect(() => {
    let isMounted = true;

    const restoreLocation = async () => {
      if (routeCountryIso) {
        setIsDetectingLocation(false);
        setIsLocationRequired(false);
        setIsLocationModalOpen(false);
        return;
      }
      const storedLocation = getStoredServiceLocation();

      if (findServiceCountryByIso(storedLocation?.country?.iso2)) {
        if (isMounted) {
          setSelectedLocationState(storedLocation);
          setStoredServiceLocation(storedLocation);
          setIsDetectingLocation(false);
          if (isBrowsePath(pathname)) {
            router.replace(countryBrowseHref(pathname, window.location.search, storedLocation.country.iso2));
          }
        }

        return;
      }

      try {
        const detected = await detectServiceLocation();

        if (!isMounted) return;

        if (detected) {
          const location = buildLocation(detected.country, detected.city);
          setSelectedLocationState(location);
          setStoredServiceLocation(location);
          if (isBrowsePath(pathname)) {
            router.replace(countryBrowseHref(pathname, window.location.search, detected.country.iso2));
          }
        } else {
          if (isBrowsePath(pathname)) setSelectedLocationState(buildLocation(findServiceCountryByIso("BH"), null));
          setIsLocationRequired(!isBrowsePath(stripCountryPrefix(pathname)));
          setIsLocationModalOpen(true);
        }
      } catch {
        if (isMounted) {
          if (isBrowsePath(pathname)) setSelectedLocationState(buildLocation(findServiceCountryByIso("BH"), null));
          setIsLocationRequired(!isBrowsePath(stripCountryPrefix(pathname)));
          setIsLocationModalOpen(true);
        }
      } finally {
        if (isMounted) {
          setIsDetectingLocation(false);
        }
      }
    };

    restoreLocation();

    return () => {
      isMounted = false;
    };
  }, [pathname, router, routeCountryIso]);

  useEffect(() => {
    if (routeCountryIso || isBrowsePath(pathname)) return;
    if (isAuthLoading || !user?.currentCountryIso || !user?.currentCity) return;

    const accountCountry = findServiceCountryByIso(user.currentCountryIso);
    const accountCity = findServiceCity(user.currentCountryIso, user.currentCity);

    if (!accountCountry || !accountCity) return;

    const alreadySelected =
      selectedLocation?.country?.iso2 === accountCountry.iso2 &&
      selectedLocation?.city?.name === accountCity.name;

    if (alreadySelected) return;

    const nextLocation = buildLocation(accountCountry, accountCity);

    queueMicrotask(() => {
      setSelectedLocationState(nextLocation);
      setStoredServiceLocation(nextLocation);
    });
  }, [
    isAuthLoading,
    selectedLocation?.city?.name,
    selectedLocation?.country?.iso2,
    user?.currentCity,
    user?.currentCountryIso,
    routeCountryIso,
    pathname,
  ]);

  useEffect(() => {
    if (
      isAuthLoading ||
      !user ||
      !selectedLocation?.country?.iso2 ||
      !selectedLocation?.city?.name ||
      user.currentCountryIso ||
      user.currentCity
    ) {
      return;
    }

    syncUserCurrentLocation(selectedLocation);
  }, [
    isAuthLoading,
    selectedLocation,
    syncUserCurrentLocation,
    user,
  ]);

  const value = useMemo(
    () => ({
      selectedCountry: selectedLocation?.country || null,
      selectedCity: selectedLocation?.city || null,
      selectedLocation,
      isDetectingLocation,
      isLocationModalOpen,
      isLocationRequired,
      setSelectedLocation: saveSelectedLocation,
      openLocationModal,
      closeLocationModal,
    }),
    [
      closeLocationModal,
      isDetectingLocation,
      isLocationModalOpen,
      isLocationRequired,
      openLocationModal,
      saveSelectedLocation,
      selectedLocation,
    ]
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);

  if (!context) {
    throw new Error("useLocation must be used within a LocationProvider");
  }

  return context;
};
