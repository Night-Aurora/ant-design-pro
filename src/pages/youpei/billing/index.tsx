import { AccountBookOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Card, Result, Tag, Typography } from 'antd';
import React from 'react';

const BillingPage: React.FC = () => (
  <PageContainer title="财务结算">
    <Card>
      <Result
        icon={<AccountBookOutlined style={{ color: '#2563eb' }} />}
        title="财务结算与分账（二期开发预留）"
        subTitle="当前已完成菜单与 billing:manage 权限校验，后续将对接 fn-billing 云函数。"
        extra={
          <div style={{ textAlign: 'left', maxWidth: 520, margin: '0 auto' }}>
            <Typography.Paragraph>
              <Tag color="blue">规划功能</Tag>
            </Typography.Paragraph>
            <ul>
              <li>客户单位月结 / 季结应收对账单生成与核销</li>
              <li>维修师傅工费分账比例配置与应付结算单</li>
              <li>手工调账（orgLedger / workerLedger）与回款记录</li>
            </ul>
          </div>
        }
      />
    </Card>
  </PageContainer>
);

export default BillingPage;
