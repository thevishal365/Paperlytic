import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { bookmarkKey } from "./use-bookmarks";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  sessionError: boolean;
  retrySession: () => void;
  signInWithGoogle: (destination?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let receivedChange = false;
    let currentId: string | undefined;

    function applyUser(next: User | null) {
      if (currentId && currentId !== next?.id) {
        queryClient.removeQueries({ queryKey: bookmarkKey(currentId), exact: true });
      }
      currentId = next?.id;
      setUser(next);
      setSessionError(false);
      setIsLoading(false);
    }

    function reportSessionError() {
      if (!active || receivedChange) return;
      applyUser(null);
      setSessionError(true);
    }

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || receivedChange) return;
        if (error) reportSessionError();
        else applyUser(data.session?.user ?? null);
      })
      .catch(reportSessionError);

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      receivedChange = true;
      applyUser(session?.user ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [attempt, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      sessionError,
      retrySession: () => {
        setIsLoading(true);
        setSessionError(false);
        setAttempt((value) => value + 1);
      },
      signInWithGoogle: async (destination = "/profile") => {
        const url = new URL(destination, window.location.origin);
        const redirect =
          url.origin === window.location.origin ? url : new URL("/profile", window.location.origin);
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: redirect.toString(), queryParams: { prompt: "select_account" } },
        });
        if (error) throw error;
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
    }),
    [isLoading, sessionError, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
