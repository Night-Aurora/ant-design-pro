import { InboxOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Card, Result, Tag, Typography } from 'antd';
import React from 'react';

const InventoryPage: React.FC = () => (
  <PageContainer title="库存管理">
    <Card>
      <Result
        icon={<InboxOutlined style={{ color: '#2563eb' }} />}
        title="库存管理（二期开发预留）"
        subTitle="当前已完成菜单与 inventory:manage 权限校验，后续将对接 fn-inventory 云函数。"
        extra={
          <div style={{ textAlign: 'left', maxWidth: 520, margin: '0 auto' }}>
            <Typography.Paragraph>
              <Tag color="blue">规划功能</Tag>
            </Typography.Paragraph>
            <ul>
              <li>配件与特殊服务项目库维护（含进价与售价）</li>
              <li>入库、盘点与库存变更流水查询</li>
              <li>工单配件预占与配货调配办理</li>
            </ul>
          </div>
        }
      />
    </Card>
  </PageContainer>
);

export default InventoryPage;
