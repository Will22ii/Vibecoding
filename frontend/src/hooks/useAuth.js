/**
 * useAuth — single source of truth for auth state (Supabase session + profile role).
 * Use this instead of reading localStorage for role; RLS enforces data security.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import * as authService from '../services/authService';

const ADMIN_REFETCH_THROTTLE_MS = 3000;

export function useAuth() {
  const { pathname } = useLocation();
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const lastAdminRefetchAt = useRef(0);

  const refetchRole = useCallback(async () => {
    const r = await authService.getRole();
    setRole(r ?? null);
    if (r) authService.setRole(r);
    return r ?? null;
  }, []);

  useEffect(() => {
    if (!supabase) {
      const fallbackRole = authService.getRoleSync();
      setRole(fallbackRole || null);
      setUser(fallbackRole ? { id: 'dev', email: '' } : null);
      setLoading(false);
      return;
    }

    let mounted = true;

    const updateAuth = async (session) => {
      if (!mounted) return;
      if (!session?.user) {
        setUser(null);
        setRole(null);
        setLoading(false);
        return;
      }
      setUser(session.user);
      const r = await authService.getRole();
      if (mounted) {
        setRole(r ?? null);
        if (r) authService.setRole(r);
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => updateAuth(session));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      updateAuth(session);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  // Admin 경로 진입 시 역할을 서버에서 한 번 더 불러옴 (쓰로틀 적용으로 중복 요청 감소)
  useEffect(() => {
    if (!pathname.startsWith('/admin') || !user?.id || !supabase) return;
    const now = Date.now();
    if (now - lastAdminRefetchAt.current < ADMIN_REFETCH_THROTTLE_MS) return;
    lastAdminRefetchAt.current = now;
    refetchRole();
  }, [pathname, user?.id, refetchRole]);

  return { user, role, loading, refetchRole };
}
