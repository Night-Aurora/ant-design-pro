import type { Settings as LayoutSettings } from '@ant-design/pro-components';
import type { RunTimeLayoutConfig } from '@umijs/max';
import { history, Link } from '@umijs/max';
import { Typography } from 'antd';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import React, { useEffect } from 'react';
import { ErrorBoundary, OfflineBanner } from '@/components';
import { YoupeiHeaderActions } from '@/components/YoupeiHeaderActions';
import { verifyStoredSession } from '@/services/youpei/api';
import { isAuthError, onAuthExpired } from '@/services/youpei/client';
import {
  buildLoginUrl,
  clearSession,
  loadSession,
} from '@/services/youpei/session';
import type { AdminProfile, SessionMode } from '@/services/youpei/types';
import defaultSettings from '../config/defaultSettings';

dayjs.extend(relativeTime);

const LOGIN_PATH = '/user/login';

export interface AppInitialState {
  settings?: Partial<LayoutSettings>;
  currentUser?: AdminProfile;
  token?: string;
  apiBase?: string;
  mode?: SessionMode;
}

export async function getInitialState(): Promise<AppInitialState> {
  const saved = loadSession();
  const { pathname, search } = history.location;

  if (!saved) {
    if (pathname !== LOGIN_PATH) {
      history.replace(buildLoginUrl(pathname, search));
    }
    return {
      settings: defaultSettings as Partial<LayoutSettings>,
    };
  }

  if (saved.mode === 'demo') {
    return {
      settings: defaultSettings as Partial<LayoutSettings>,
      currentUser: saved.admin,
      token: saved.token,
      apiBase: saved.apiBase,
      mode: 'demo',
    };
  }

  // Real API mode: validate persisted token on page refresh so expired tokens immediately redirect
  try {
    await verifyStoredSession(saved.apiBase, saved.token);
    return {
      settings: defaultSettings as Partial<LayoutSettings>,
      currentUser: saved.admin,
      token: saved.token,
      apiBase: saved.apiBase,
      mode: 'api',
    };
  } catch (error) {
    if (isAuthError(error)) {
      clearSession();
      if (pathname !== LOGIN_PATH) {
        history.replace(buildLoginUrl(pathname, search));
      }
      return {
        settings: defaultSettings as Partial<LayoutSettings>,
      };
    }
    // Temporary network issue: preserve cached session so user can retry without losing context
    return {
      settings: defaultSettings as Partial<LayoutSettings>,
      currentUser: saved.admin,
      token: saved.token,
      apiBase: saved.apiBase,
      mode: 'api',
    };
  }
}

const AuthSyncBridge: React.FC<{
  onExpired: () => void;
}> = ({ onExpired }) => {
  useEffect(() => onAuthExpired(onExpired), [onExpired]);
  return null;
};

export const layout: RunTimeLayoutConfig = ({
  initialState,
  setInitialState,
}) => {
  return {
    menuItemRender: (item, dom) => {
      if (item.path) {
        return <Link to={item.path}>{dom}</Link>;
      }
      return dom;
    },
    rightContentRender: () => <YoupeiHeaderActions />,
    footerRender: () => (
      <div style={{ textAlign: 'center', padding: '12px 0' }}>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          优配空调维修 · 运营管理后台
        </Typography.Text>
      </div>
    ),
    onPageChange: () => {
      const { pathname, search } = history.location;
      if (!initialState?.currentUser && pathname !== LOGIN_PATH) {
        history.replace(buildLoginUrl(pathname, search));
      }
    },
    ErrorBoundary,
    childrenRender: (children) => (
      <>
        <AuthSyncBridge
          onExpired={() => {
            setInitialState((prev) => ({
              ...prev,
              currentUser: undefined,
              token: undefined,
              mode: undefined,
            }));
          }}
        />
        {children}
      </>
    ),
    ...initialState?.settings,
  };
};

export function rootContainer(container: React.ReactNode) {
  return (
    <>
      <OfflineBanner />
      <ErrorBoundary>{container}</ErrorBoundary>
    </>
  );
}
