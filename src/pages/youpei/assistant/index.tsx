import { RobotOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Card, Result, Tag, Typography } from 'antd';
import React from 'react';

const AssistantPage: React.FC = () => (
  <PageContainer title="AI 运营助理">
    <Card>
      <Result
        icon={<RobotOutlined style={{ color: '#2563eb' }} />}
        title="AI 运营助理（二期开发预留）"
        subTitle="后续将基于本工程内置的 @ant-design/x 聊天组件，直接对接 fn-notify-stats 运营助理与 DeepSeek 模型。"
        extra={
          <div style={{ textAlign: 'left', maxWidth: 520, margin: '0 auto' }}>
            <Typography.Paragraph>
              <Tag color="blue">规划功能</Tag>
            </Typography.Paragraph>
            <ul>
              <li>自然语言查询经营统计、待派工单与单位账务</li>
              <li>按当前管理员授权范围自动执行工单确认与调度指令</li>
              <li>保留多轮会话记录与结构化卡片回复</li>
            </ul>
          </div>
        }
      />
    </Card>
  </PageContainer>
);

export default AssistantPage;
