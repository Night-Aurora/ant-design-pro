import { history } from '@umijs/max';
import { message } from 'antd';
import { buildLoginUrl, clearSession, loadSession } from './session';

export class ApiError extends Error {
  code?: string;

  constructor(msg: string, code?: string, cause?: unknown) {
    super(msg);
    this.name = 'ApiError';
    this.code = code;
    if (cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = cause;
    }
  }
}

export function isAuthError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'AUTH_REQUIRED' || error.code === 'AUTH_EXPIRED')
  );
}

type AuthExpiredListener = () => void;
const authExpiredListeners = new Set<AuthExpiredListener>();
let handlingAuthExpired = false;

export function onAuthExpired(listener: AuthExpiredListener): () => void {
  authExpiredListeners.add(listener);
  return () => {
    authExpiredListeners.delete(listener);
  };
}

export function triggerAuthExpired(reason?: string): void {
  if (handlingAuthExpired) return;
  handlingAuthExpired = true;

  clearSession();
  for (const listener of authExpiredListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }

  const { pathname, search } = history.location;
  if (pathname !== '/user/login') {
    message.warning(reason || '登录状态已失效，请重新登录');
    history.replace(buildLoginUrl(pathname, search));
  }

  window.setTimeout(() => {
    handlingAuthExpired = false;
  }, 1200);
}

export interface CallOptions {
  apiBase?: string;
  token?: string | null;
  requestId?: string;
  skipAuthRedirect?: boolean;
}

export async function callCloudFunction<T = any>(
  fn: string,
  action: string,
  payload: Record<string, any> = {},
  options: CallOptions = {},
): Promise<T> {
  const session = loadSession();
  const base = (options.apiBase ?? session?.apiBase ?? '').trim().replace(/\/+$/, '');
  const token = options.token !== undefined ? options.token : session?.token ?? null;

  if (!base) {
    throw new ApiError('未配置云开发网关地址，请先在登录页填写接口地址', 'NO_API_BASE');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${base}/${fn}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action,
        payload,
        ...(options.requestId ? { requestId: options.requestId } : {}),
      }),
    });
  } catch (error) {
    throw new ApiError('无法连接后台，请检查网络和接口地址', 'NETWORK', error);
  }

  if (response.status === 401) {
    const err = new ApiError('登录状态已失效，请重新登录', 'AUTH_REQUIRED');
    if (!options.skipAuthRedirect) triggerAuthExpired(err.message);
    throw err;
  }

  if (response.status === 403) {
    throw new ApiError('无此操作权限', 'PERM_DENIED');
  }

  if (!response.ok) {
    throw new ApiError(`后台请求失败（HTTP ${response.status}）`, 'HTTP_ERROR');
  }

  let result: { ok?: boolean; data?: T; code?: string; message?: string };
  try {
    result = await response.json();
  } catch (error) {
    throw new ApiError('后台未返回有效 JSON，请检查接口地址', 'INVALID_RESPONSE', error);
  }

  if (!result.ok) {
    const err = new ApiError(result.message || '网关请求失败，请重试', result.code);
    if (
      !options.skipAuthRedirect &&
      (result.code === 'AUTH_REQUIRED' || result.code === 'AUTH_EXPIRED')
    ) {
      triggerAuthExpired(err.message);
    }
    throw err;
  }

  return result.data as T;
}

export async function listAllPages<T = any>(
  fn: string,
  action: string,
  payload: Record<string, any> = {},
  options: CallOptions = {},
): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 100;
  for (let page = 1; ; page++) {
    const data = await callCloudFunction<{ list: T[]; total: number }>(
      fn,
      action,
      { ...payload, page, pageSize },
      options,
    );
    rows.push(...(data.list ?? []));
    if (page * pageSize >= (data.total ?? 0)) {
      return rows;
    }
  }
}
