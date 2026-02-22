/**
 * Auth service — Supabase Auth + profiles (role).
 * Security is enforced by RLS; role is for UI and route guards only.
 * Do not rely on client-side role for data protection; RLS enforces server-side.
 */

import { supabase } from '../supabaseClient';

export const ROLES = {
  ADMIN: 'admin',
  CUSTOMER: 'customer',
};

const ROLE_KEY = 'shuttlebus_role';

function ensureSupabase() {
  if (!supabase) throw new Error('Supabase client not configured');
}

/**
 * Get current session. Returns null if not configured or not signed in.
 */
export async function getSession() {
  if (!supabase) return null;
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

/**
 * Get current user (from session).
 */
export async function getUser() {
  const session = await getSession();
  return session?.user ?? null;
}

// 짧은 시간 동안 getRole 실패 시 재요청 방지 (500 등으로 연속 실패 시 콘솔/네트워크 스팸 감소)
const ROLE_ERROR_COOLDOWN_MS = 8000;
let lastRoleErrorAt = 0;
let lastRoleErrorUserId = null;

/**
 * Get role from profiles table for current user. Returns null if no session or no profile.
 * Role is normalized (trim + lowercase) for consistent comparison.
 * On server error (e.g. 500), avoids repeated requests for a short cooldown.
 */
export async function getRole() {
  const session = await getSession();
  if (!session?.user?.id) return null;
  ensureSupabase();
  const userId = session.user.id;
  if (lastRoleErrorUserId === userId && Date.now() - lastRoleErrorAt < ROLE_ERROR_COOLDOWN_MS) {
    if (import.meta.env.DEV) console.debug('[authService.getRole] cooldown after error, skipping request');
    return null;
  }
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      lastRoleErrorAt = Date.now();
      lastRoleErrorUserId = userId;
      if (import.meta.env.DEV) {
        console.debug('[authService.getRole]', { userId, error: error?.message, code: error?.code });
      }
    } else {
      lastRoleErrorAt = 0;
      lastRoleErrorUserId = null;
    }
    if (import.meta.env.DEV && (error || data === null)) {
      console.debug('[authService.getRole]', { userId, data, error: error?.message });
    }
    const raw = data?.role ?? null;
    const normalized = raw != null ? String(raw).trim().toLowerCase() || null : null;
    if (import.meta.env.DEV && !error) {
      console.debug('[authService.getRole]', { userId, raw, normalized });
    }
    return normalized;
  } catch (e) {
    lastRoleErrorAt = Date.now();
    lastRoleErrorUserId = userId;
    if (import.meta.env.DEV) console.warn('[authService.getRole] error', e);
    return null;
  }
}

/**
 * Ensure a profile exists for the user (e.g. after first sign-in). Default role: customer.
 * Idempotent; safe to call on every login.
 */
export async function ensureProfile(userId, defaultRole = ROLES.CUSTOMER) {
  if (!userId) return null;
  ensureSupabase();
  const { data: existing } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();
  if (existing) return existing.role;
  const { data: inserted, error } = await supabase
    .from('profiles')
    .insert({ id: userId, role: defaultRole })
    .select('role')
    .single();
  if (error) {
    if (import.meta.env.DEV) console.warn('[authService] ensureProfile error', error);
    return null;
  }
  return inserted?.role ?? defaultRole;
}

/**
 * Sign in with email and password. On success, ensures profile exists and returns { user, role }.
 */
export async function signIn(email, password) {
  ensureSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { success: false, message: error.message };
  const role = await ensureProfile(data.user.id);
  return { success: true, user: data.user, role: role ?? ROLES.CUSTOMER };
}

/**
 * Sign up with email and password. Creates profile with customer role.
 */
export async function signUp(email, password, metadata = {}) {
  ensureSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: metadata },
  });
  if (error) return { success: false, message: error.message };
  const role = await ensureProfile(data.user?.id);
  return { success: true, user: data.user, role: role ?? ROLES.CUSTOMER };
}

/**
 * Sign out. Clears session; no reliance on localStorage for security.
 */
export async function logout() {
  if (supabase) await supabase.auth.signOut();
  try {
    localStorage.removeItem(ROLE_KEY);
  } catch { /* ignore */ }
}

/**
 * Legacy: set role in localStorage for backward compat only. Not used for security.
 * Prefer role from getRole() (profiles table). Use this only for dev/demo if needed.
 */
export function setRole(role) {
  try {
    if (role) localStorage.setItem(ROLE_KEY, role);
    else localStorage.removeItem(ROLE_KEY);
  } catch { /* ignore */ }
}

/**
 * Sync role to localStorage so existing UI that reads getRoleSync() still works until they use useAuth.
 */
export function getRoleSync() {
  try {
    return localStorage.getItem(ROLE_KEY) || null;
  } catch {
    return null;
  }
}

/** True if there is a session. Prefer async getSession() for accuracy. */
export async function isLoggedIn() {
  const session = await getSession();
  return !!session;
}

export async function isAdmin() {
  const role = await getRole();
  return role === ROLES.ADMIN;
}

export async function isCustomer() {
  const role = await getRole();
  return role === ROLES.CUSTOMER;
}
