'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ApiError, fetchMe, fetchMyFeatures, TOKEN_KEY, type AuthUser } from '../lib/api';

type Session = { token: string; user: AuthUser; features: Record<string, boolean> };
type AdminSession = {
  session: Session | null;
  error: boolean;
  retry: () => void;
  logout: () => void;
};

const AdminSessionContext = createContext<AdminSession | null>(null);

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const currentSession = useRef<Session | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let sequence = 0;

    function updateSession(next: Session | null) {
      currentSession.current = next;
      setSession(next);
    }

    if (pathname === '/login') {
      updateSession(null);
      setError(false);
      return;
    }

    function signIn() {
      if (!active) return;
      sequence++;
      updateSession(null);
      setError(false);
      router.replace('/login');
    }

    async function verify() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { signIn(); return; }
      const check = ++sequence;
      const warm = currentSession.current?.token === token;
      if (!warm) { setError(false); updateSession(null); }
      try {
        const [user, features] = await Promise.all([fetchMe(token), fetchMyFeatures(token)]);
        if (active && sequence === check && localStorage.getItem(TOKEN_KEY) === token) {
          updateSession({ token, user, features });
        }
      } catch (problem) {
        if (!active || sequence !== check || localStorage.getItem(TOKEN_KEY) !== token) return;
        if (problem instanceof ApiError && (problem.status === 401 || problem.status === 403)) {
          localStorage.removeItem(TOKEN_KEY);
          signIn();
        } else if (!warm) {
          setError(true);
        }
      }
    }

    function storageChanged(event: StorageEvent) {
      if (event.key === TOKEN_KEY || event.key === null) void verify();
    }

    window.addEventListener('storage', storageChanged);
    window.addEventListener('atmat:session-expired', signIn);
    void verify();
    return () => {
      active = false;
      window.removeEventListener('storage', storageChanged);
      window.removeEventListener('atmat:session-expired', signIn);
    };
  }, [router, pathname, attempt]);

  function logout() {
    if (!window.dispatchEvent(new Event('atmat:before-leave', { cancelable: true }))) return;
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event('atmat:session-expired'));
  }

  const retry = () => setAttempt(value => value + 1);
  return <AdminSessionContext.Provider value={{ session, error, retry, logout }}>{children}</AdminSessionContext.Provider>;
}

export function useAdminSession() {
  const context = useContext(AdminSessionContext);
  if (!context) throw new Error('Admin pages must be rendered inside AdminSessionProvider.');
  return context;
}

export function useAdminWorkspace() {
  const { session, logout } = useAdminSession();
  if (!session) throw new Error('Admin content must be rendered with a verified session.');
  return { ...session, logout };
}
