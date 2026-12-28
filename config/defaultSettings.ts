import type { ProLayoutProps } from '@ant-design/pro-components';

const Settings: ProLayoutProps & {
  logo?: string;
} = {
  navTheme: 'light',
  colorPrimary: '#2563eb',
  layout: 'mix',
  contentWidth: 'Fluid',
  fixedHeader: true,
  fixSiderbar: true,
  colorWeak: false,
  title: '优配运营后台',
  logo: './logo.svg',
  iconfontUrl: '',
  token: {
    sider: {
      colorMenuBackground: '#ffffff',
    },
  },
};

export default Settings;
