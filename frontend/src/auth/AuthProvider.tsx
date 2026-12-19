import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiFetch, setUnauthorizedHandler } from "../api/client";
import { clearToken, dropExpiredToken, getToken, setToken } from "../api/token";
import { AuthContext, type AuthContextValue, type CurrentUser, type LoginCredentials } from "./authContext";

const ME_QUERY_KEY = ["auth", "me"];

type SessionState = {
  token: string | null;
  isSessionExpired: boolean;
};

// Reads the stored session, dropping a token that has already expired.
function getInitialSessionState(): SessionState {
  const isSessionExpired = dropExpiredToken();
  return { token: getToken(), isSessionExpired };
}

function fetchCurrentUser(): Promise<CurrentUser> {
  return apiFetch<CurrentUser>("/auth/me");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [sessionState, setSessionState] = useState<SessionState>(getInitialSessionState);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.clear();
      setSessionState({ token: null, isSessionExpired: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient]);

  const meQuery = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchCurrentUser,
    enabled: sessionState.token !== null,
    staleTime: Infinity,
  });

  const login = useCallback(
    async ({ login: loginValue, password, isRemembered }: LoginCredentials) => {
      const tokenResponse = await apiFetch<{ accessToken: string }>("/auth/login", {
        method: "POST",
        body: { login: loginValue, password },
      });
      setToken(tokenResponse.accessToken, isRemembered);
      try {
        const currentUser = await queryClient.fetchQuery({ queryKey: ME_QUERY_KEY, queryFn: fetchCurrentUser });
        setSessionState({ token: tokenResponse.accessToken, isSessionExpired: false });
        return currentUser;
      } catch (profileError) {
        clearToken();
        queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
        setSessionState({ token: null, isSessionExpired: false });
        throw profileError;
      }
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    clearToken();
    queryClient.clear();
    setSessionState({ token: null, isSessionExpired: false });
  }, [queryClient]);

  const authContextValue = useMemo<AuthContextValue>(
    () => ({
      token: sessionState.token,
      user: sessionState.token ? meQuery.data : undefined,
      userError: meQuery.error,
      isSessionExpired: sessionState.isSessionExpired,
      login,
      logout,
    }),
    [sessionState, meQuery.data, meQuery.error, login, logout],
  );

  return <AuthContext.Provider value={authContextValue}>{children}</AuthContext.Provider>;
}
