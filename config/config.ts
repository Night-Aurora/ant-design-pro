import { join } from 'node:path';
import { defineConfig } from '@umijs/max';
import defaultSettings from './defaultSettings';
import proxy from './proxy';
import routes from './routes';

const { UMI_ENV = 'dev' } = process.env;

export default defineConfig({
  alias: {
    '@root': join(__dirname, '..'),
  },
  history: {
    type: 'hash',
  },
  hash: true,
  publicPath: process.env.NODE_ENV === 'production' ? './' : '/',
  routes,
  ignoreMomentLocale: true,
  proxy: proxy[UMI_ENV as keyof typeof proxy],
  fastRefresh: true,
  model: {},
  initialState: {},
  title: '优配空调维修运营后台',
  layout: {
    locale: false,
    ...defaultSettings,
  },
  moment2dayjs: {
    preset: 'antd',
    plugins: ['duration', 'relativeTime'],
  },
  locale: {
    default: 'zh-CN',
    antd: true,
    baseNavigator: false,
  },
  antd: {
    appConfig: {},
    configProvider: {
      theme: {
        token: {
          colorPrimary: '#2563eb',
          borderRadius: 8,
        },
      },
    },
  },
  request: {},
  reactQuery: {},
  access: {},
  tailwindcss: {},
  mock: false,
  utoopack: {
    devServer: {
      dynamicHmrChunkLists: true,
      lazyDynamicImports: true,
    },
  },
  define: {
    'process.env.CI': process.env.CI,
    __YOUPEI_API_BASE__: JSON.stringify(process.env.YOUPEI_API_BASE || ''),
    __APP_VERSION__: JSON.stringify(require('./../package.json').version),
  },
});
