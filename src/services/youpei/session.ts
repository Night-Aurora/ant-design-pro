import type { StoredSession } from './types';

const SESSION_KEY = 'youpei_admin_session_v1';
const API_BASE_KEY = 'youpei_admin_api_base_v1';

declare const __YOUPEI_API_BASE__: string | undefined;

export function getDefaultApiBase(): string {
  try {
    const saved = window.localStorage.getItem(API_BASE_KEY);
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof __YOUPEI_API_BASE__ === 'string' && __YOUPEI_API_BASE__) {
    return __YOUPEI_API_BASE__;
  }
  return '';
}

export function saveApiBase(apiBase: string): void {
  try {
    const trimmed = apiBase.trim().replace(/\/+$/, '');
    if (trimmed) {
      window.localStorage.setItem(API_BASE_KEY, trimmed);
    } else {
      window.localStorage.removeItem(API_BASE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed || !parsed.mode || !parsed.admin?.username) {
      return null;
    }
    if (parsed.mode === 'api' && (!parsed.token || !parsed.apiBase)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    if (session.apiBase) {
      saveApiBase(session.apiBase);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isSafeRedirectPath(path: string | null | undefined): path is string {
  if (!path) return false;
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (path.startsWith('/user/login')) return false;
  return true;
}

export function getRedirectFromSearch(search: string): string | null {
  const params = new URLSearchParams(search);
  const redirect = params.get('redirect');
  return isSafeRedirectPath(redirect) ? redirect : null;
}

export function buildLoginUrl(currentPathname: string, currentSearch = ''): string {
  const full = `${currentPathname}${currentSearch}`;
  if (!isSafeRedirectPath(full)) {
    return '/user/login';
  }
  const params = new URLSearchParams({ redirect: full });
  return `/user/login?${params.toString()}`;
}
