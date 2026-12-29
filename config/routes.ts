export default [
  {
    path: '/user',
    layout: false,
    routes: [
      {
        path: '/user/login',
        name: '登录',
        component: './user/login',
      },
      {
        path: '/user',
        redirect: '/user/login',
      },
    ],
  },
  {
    path: '/overview',
    name: '数据概览',
    icon: 'dashboard',
    component: './youpei/overview',
  },
  {
    path: '/orders',
    name: '工单管理',
    icon: 'solution',
    access: 'canOrders',
    component: './youpei/orders',
  },
  {
    path: '/clients',
    name: '客户单位',
    icon: 'bank',
    access: 'canClients',
    component: './youpei/clients',
  },
  {
    path: '/catalog',
    name: '服务目录',
    icon: 'appstore',
    access: 'canCatalog',
    component: './youpei/catalog',
  },
  {
    path: '/workers',
    name: '师傅管理',
    icon: 'team',
    access: 'canWorkers',
    component: './youpei/workers',
  },
  {
    path: '/inventory',
    name: '库存管理',
    icon: 'inbox',
    access: 'canInventory',
    component: './youpei/inventory',
  },
  {
    path: '/billing',
    name: '财务结算',
    icon: 'accountBook',
    access: 'canBilling',
    component: './youpei/billing',
  },
  {
    path: '/assistant',
    name: 'AI 运营助理',
    icon: 'robot',
    component: './youpei/assistant',
  },
  {
    path: '/system',
    name: '系统设置',
    icon: 'setting',
    access: 'canSuperAdmin',
    routes: [
      {
        path: '/system',
        redirect: '/system/operators',
      },
      {
        path: '/system/operators',
        name: '运营管理员',
        component: './youpei/operators',
      },
    ],
  },
  {
    path: '/account',
    name: '个人中心',
    hideInMenu: true,
    component: './youpei/account',
  },
  {
    path: '/',
    redirect: '/overview',
  },
  {
    path: '/*',
    component: './exception/404',
  },
];
