import { describe, expect, it } from 'vitest';
import {
  buildLoginUrl,
  getRedirectFromSearch,
  isSafeRedirectPath,
} from '@/services/youpei/session';

describe('youpei session redirect helpers', () => {
  it('builds safe redirect login URLs for deep routes', () => {
    const url = buildLoginUrl('/orders', '?state=待派单');
    expect(url).toBe(
      '/user/login?redirect=%2Forders%3Fstate%3D%E5%BE%85%E6%B4%BE%E5%8D%95',
    );
    expect(
      getRedirectFromSearch(url.split('?')[1] ? `?${url.split('?')[1]}` : ''),
    ).toBe('/orders?state=待派单');
  });

  it('rejects unsafe external or login-loop redirects', () => {
    expect(isSafeRedirectPath('https://evil.com')).toBe(false);
    expect(isSafeRedirectPath('//evil.com')).toBe(false);
    expect(isSafeRedirectPath('/user/login')).toBe(false);
    expect(isSafeRedirectPath('/clients')).toBe(true);
  });
});
