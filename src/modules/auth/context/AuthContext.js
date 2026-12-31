"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  getCurrentUserApi,
  loginUserApi,
  logoutUserApi,
  refreshTokenApi,
  registerUserApi,
} from "@/modules/auth/api/authApi";
import {
  clearLoggedOutMarker,
  getAccessToken,
  markLoggedOut,
  removeAccessToken,
  wasLoggedOut,
} from "@/utils/tokenStorage";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const authVersionRef = useRef(0);

  const beginAuthOperation = useCallback(() => {
    authVersionRef.current += 1;
    return authVersionRef.current;
  }, []);

  const isCurrentAuthOperation = useCallback((version) => {
    return authVersionRef.current === version;
  }, []);

  const refreshUser = useCallback(async () => {
    const authVersion = beginAuthOperation();

    try {
      const currentUser = await getCurrentUserApi();

      if (isCurrentAuthOperation(authVersion)) {
        setUser(currentUser || null);
      }

      return currentUser;
    } finally {
      if (isCurrentAuthOperation(authVersion)) {
        setIsLoading(false);
      }
    }
  }, [beginAuthOperation, isCurrentAuthOperation]);

  const login = useCallback(
    async (credentials) => {
      const authVersion = beginAuthOperation();

      try {
        const result = await loginUserApi(credentials);
        clearLoggedOutMarker();
        const currentUser = result.user || (await getCurrentUserApi());

        if (isCurrentAuthOperation(authVersion)) {
          setUser(currentUser || null);
        }

        return currentUser;
      } finally {
        if (isCurrentAuthOperation(authVersion)) {
          setIsLoading(false);
        }
      }
    },
    [beginAuthOperation, isCurrentAuthOperation]
  );

  const register = useCallback(
    async (formData) => {
      const authVersion = beginAuthOperation();

      try {
        const result = await registerUserApi(formData);

        clearLoggedOutMarker();
        removeAccessToken();

        if (isCurrentAuthOperation(authVersion)) {
          setUser(null);
        }

        return result.user || null;
      } finally {
        if (isCurrentAuthOperation(authVersion)) {
          setIsLoading(false);
        }
      }
    },
    [beginAuthOperation, isCurrentAuthOperation]
  );

  const logout = useCallback(async () => {
    const authVersion = beginAuthOperation();

    try {
      await logoutUserApi();
    } finally {
      markLoggedOut();
      removeAccessToken();

      if (isCurrentAuthOperation(authVersion)) {
        setUser(null);
        setIsLoading(false);
      }
    }
  }, [beginAuthOperation, isCurrentAuthOperation]);

  useEffect(() => {
    let isMounted = true;
    const restoreVersion = authVersionRef.current;

    const restoreSession = async () => {
      try {
        const currentUrl = new URL(window.location.href);

        // Dealer logout clears the shared cookie; clear this origin's token too.
        if (currentUrl.searchParams.get("dealerLogout") === "1") {
          markLoggedOut();
          removeAccessToken();
          currentUrl.searchParams.delete("dealerLogout");
          window.history.replaceState(window.history.state, "", currentUrl.toString());
        }

        const accessToken = getAccessToken();

        if (!accessToken && wasLoggedOut()) {
          setUser(null);
          return;
        }

        if (!accessToken && !(await refreshTokenApi())) return;

        const currentUser = await getCurrentUserApi();

        if (isMounted && isCurrentAuthOperation(restoreVersion)) {
          setUser(currentUser || null);
        }
      } catch {
        if (isMounted && isCurrentAuthOperation(restoreVersion)) {
          removeAccessToken();
          setUser(null);
        }
      } finally {
        if (isMounted && isCurrentAuthOperation(restoreVersion)) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [isCurrentAuthOperation]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [isLoading, login, logout, refreshUser, register, user]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};
