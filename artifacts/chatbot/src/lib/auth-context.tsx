import React, { createContext, useContext, useState } from "react";
import { useGetMe, useLogout, setAuthTokenGetter } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { v4 as uuidv4 } from "uuid";

const TOKEN_KEY = "auth_token";

interface User {
  id: string;
  username: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  sessionId: string;
  logout: () => void;
  setToken: (token: string, user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const [token, setTokenState] = useState<string | null>(() => {
    const stored = sessionStorage.getItem(TOKEN_KEY);
    if (stored) setAuthTokenGetter(() => stored);
    return stored;
  });

  const { data, isLoading } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
      refetchOnWindowFocus: false,
    }
  });

  const logoutMutation = useLogout();

  const [sessionId] = useState(() => {
    const existing = sessionStorage.getItem("chat_session_id");
    if (existing) return existing;
    const newId = uuidv4();
    sessionStorage.setItem("chat_session_id", newId);
    return newId;
  });

  const setToken = (newToken: string, user: User) => {
    sessionStorage.setItem(TOKEN_KEY, newToken);
    setAuthTokenGetter(() => newToken);
    setTokenState(newToken);
  };

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
    } finally {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem("chat_session_id");
      setAuthTokenGetter(null);
      setTokenState(null);
      setLocation("/login");
    }
  };

  return (
    <AuthContext.Provider value={{
      user: token ? (data?.user ?? null) : null,
      isLoading: token ? isLoading : false,
      sessionId,
      logout: handleLogout,
      setToken,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
