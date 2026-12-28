import { ReloadOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Alert, Button, Card, message, Space, Table, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import { fetchWorkspaceData } from '@/services/youpei/api';
import type { WorkerItem } from '@/services/youpei/types';

const WorkersPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [workers, setWorkers] = useState<WorkerItem[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchWorkspaceData({
        canOrders: false,
        canClients: false,
        canWorkers: true,
      });
      setWorkers(data.workers);
    } catch (err: any) {
      message.error(err?.message || '师傅名录加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <PageContainer
      title="师傅管理"
      extra={[
        <Button
          key="refresh"
          icon={<ReloadOutlined />}
          onClick={loadData}
          loading={loading}
        >
          刷新
        </Button>,
      ]}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message="师傅入驻与职业资质审核（二期扩展中）"
          description="当前页面已接入师傅名录查询（用于工单派单筛选）；师傅入驻审核、职业证书图片复核与账号启停办理将在二期接入 fn-org-auth 的 worker.audit 完整流程，现阶段可继续在小程序运营端办理。"
        />

        <Card title={`师傅名录（${workers.length}）`}>
          <Table
            rowKey="id"
            loading={loading}
            dataSource={workers}
            pagination={{ pageSize: 12 }}
            columns={[
              { title: '姓名', dataIndex: 'name' },
              {
                title: '联系电话',
                dataIndex: 'phone',
                render: (v: string) => v || '—',
              },
              {
                title: '已通过职业资质',
                dataIndex: 'occupations',
                render: (codes: string[]) =>
                  codes?.length ? (
                    <Space wrap size={4}>
                      {codes.map((c) => (
                        <Tag key={c} color="blue">
                          {c}
                        </Tag>
                      ))}
                    </Space>
                  ) : (
                    '—'
                  ),
              },
              {
                title: '接单可用状态',
                dataIndex: 'active',
                render: (active: boolean) => (
                  <Tag color={active ? 'green' : 'default'}>
                    {active ? '可派单' : '不可派单'}
                  </Tag>
                ),
              },
            ]}
          />
        </Card>
      </Space>
    </PageContainer>
  );
};

export default WorkersPage;
