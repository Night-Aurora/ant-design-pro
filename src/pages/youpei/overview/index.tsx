import { Column } from '@ant-design/plots';
import { PageContainer, StatisticCard } from '@ant-design/pro-components';
import { history, useAccess } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Col,
  message,
  Row,
  Segmented,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchReport,
  fetchSummary,
  fetchTrend,
  fetchWorkspaceData,
  getEffectiveToday,
} from '@/services/youpei/api';
import {
  computeOverview,
  formatFen,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from '@/services/youpei/overview';
import type {
  ClientOrg,
  DailyTrendItem,
  OrderStatusKey,
  OverviewStats,
  ReportRow,
  WorkerItem,
  WorkOrderRow,
} from '@/services/youpei/types';

type ViewMode = 'orders' | 'reports';
type ReportGroup = 'daily' | 'Org' | 'Worker' | 'Category';

const AMOUNT_ITEMS: Array<{ key: keyof OverviewStats; label: string }> = [
  { key: 'month_receivable_fen', label: '本月应收' },
  { key: 'month_company_retained_fen', label: '本月公司留存' },
  { key: 'settled_receivable_fen', label: '已核销应收' },
  { key: 'unsettled_receivable_fen', label: '未核销应收' },
  { key: 'pending_worker_fee_fen', label: '待付工费' },
  { key: 'pending_split_fen', label: '待分账工费' },
];

const OverviewPage: React.FC = () => {
  const access = useAccess();
  const [view, setView] = useState<ViewMode>(
    access.canOrders ? 'orders' : 'reports',
  );
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<WorkOrderRow[]>([]);
  const [clients, setClients] = useState<ClientOrg[]>([]);
  const [workers, setWorkers] = useState<WorkerItem[]>([]);
  const [summary, setSummary] = useState<OverviewStats | null>(null);
  const [summaryError, setSummaryError] = useState<string>('');

  const [reportGroup, setReportGroup] = useState<ReportGroup>('daily');
  const [reportLoading, setReportLoading] = useState(false);
  const [dailyRows, setDailyRows] = useState<DailyTrendItem[]>([]);
  const [groupRows, setGroupRows] = useState<ReportRow[]>([]);
  const [reportError, setReportError] = useState<string>('');

  const today = getEffectiveToday();

  const loadBase = useCallback(async () => {
    setLoading(true);
    setSummaryError('');
    try {
      const [workspaceResult, summaryResult] = await Promise.allSettled([
        fetchWorkspaceData({
          canOrders: access.canOrders,
          canClients: access.canClients,
          canWorkers: access.canWorkers,
        }),
        fetchSummary(),
      ]);

      if (workspaceResult.status === 'fulfilled') {
        setOrders(workspaceResult.value.orders);
        setClients(workspaceResult.value.clients);
        setWorkers(workspaceResult.value.workers);
      } else {
        message.error(workspaceResult.reason?.message || '工单与档案加载失败');
      }

      if (summaryResult.status === 'fulfilled') {
        setSummary(summaryResult.value);
      } else {
        setSummaryError(summaryResult.reason?.message || '经营汇总读取失败');
      }
    } finally {
      setLoading(false);
    }
  }, [access.canOrders, access.canClients, access.canWorkers]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const loadReportData = useCallback(async () => {
    if (!summary) return;
    setReportLoading(true);
    setReportError('');
    try {
      if (reportGroup === 'daily') {
        const rows = await fetchTrend(today);
        setDailyRows(rows);
      } else {
        const rows = await fetchReport(reportGroup);
        setGroupRows(rows);
      }
    } catch (err: any) {
      setReportError(err?.message || '经营报表读取失败');
    } finally {
      setReportLoading(false);
    }
  }, [summary, reportGroup, today]);

  useEffect(() => {
    if (view === 'reports' || !access.canOrders) {
      loadReportData();
    }
  }, [view, access.canOrders, loadReportData]);

  const metrics = useMemo(
    () => computeOverview(orders, today),
    [orders, today],
  );

  const clientNameMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c.name])),
    [clients],
  );
  const workerNameMap = useMemo(
    () => new Map(workers.map((w) => [w.id, w.name])),
    [workers],
  );

  const chartData = useMemo(
    () =>
      metrics.days.flatMap((d) => [
        { date: d.date.slice(5), type: '预约工单', count: d.booked },
        { date: d.date.slice(5), type: '新建工单', count: d.created },
      ]),
    [metrics.days],
  );

  const goOrders = (query?: Record<string, string>) => {
    if (!access.canOrders) return;
    const params = new URLSearchParams(query);
    const search = params.toString();
    history.push(search ? `/orders?${search}` : '/orders');
  };

  return (
    <PageContainer
      title="数据概览"
      subTitle={`统计基准日（北京时间）：${today}`}
      extra={[
        access.canOrders ? (
          <Segmented
            key="switch"
            value={view}
            onChange={(val) => setView(val as ViewMode)}
            options={[
              { label: '工单图表', value: 'orders' },
              { label: '经营报表', value: 'reports' },
            ]}
          />
        ) : null,
        <Button key="refresh" onClick={loadBase} loading={loading}>
          刷新数据
        </Button>,
      ]}
    >
      <Spin spinning={loading}>
        {view === 'orders' && access.canOrders ? (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} lg={6}>
                <StatisticCard
                  hoverable
                  onClick={() => goOrders({ date: 'today' })}
                  statistic={{
                    title: '今日工单（新建 ∪ 预约）',
                    value: metrics.total,
                    description: `当日新建且预约重叠 ${metrics.overlap} 单`,
                  }}
                />
              </Col>
              {metrics.today.slice(0, 3).map((item) => (
                <Col xs={24} sm={12} lg={6} key={item.state}>
                  <StatisticCard
                    hoverable
                    onClick={() =>
                      goOrders({ date: 'today', state: item.state })
                    }
                    statistic={{
                      title: `今日${item.state}`,
                      value: item.count,
                      description: `占今日 ${item.percent}`,
                    }}
                  />
                </Col>
              ))}
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} lg={15}>
                <Card
                  title="近 7 日工单趋势（按预约日 / 新建日）"
                  extra={
                    <Button type="link" onClick={() => goOrders()}>
                      进入工单管理
                    </Button>
                  }
                >
                  <Column
                    data={chartData}
                    xField="date"
                    yField="count"
                    colorField="type"
                    group
                    height={300}
                    scale={{ color: { range: ['#2563eb', '#10b981'] } }}
                  />
                </Card>
              </Col>
              <Col xs={24} lg={9}>
                <Card title="全时段工单状态分布">
                  <Table
                    size="small"
                    pagination={false}
                    rowKey="state"
                    dataSource={metrics.all}
                    columns={[
                      {
                        title: '状态',
                        dataIndex: 'state',
                        render: (state: string) => (
                          <Tag color={ORDER_STATUS_COLORS[state]}>{state}</Tag>
                        ),
                      },
                      {
                        title: '工单数',
                        dataIndex: 'count',
                        align: 'right',
                      },
                      {
                        title: '操作',
                        align: 'right',
                        render: (_, row) => (
                          <Button
                            type="link"
                            size="small"
                            onClick={() => goOrders({ state: row.state })}
                          >
                            查看
                          </Button>
                        ),
                      },
                    ]}
                  />
                </Card>
              </Col>
            </Row>
          </Space>
        ) : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {summaryError && (
              <Alert
                type="error"
                showIcon
                message={summaryError}
                action={
                  <Button size="small" onClick={loadBase}>
                    重试
                  </Button>
                }
              />
            )}

            {summary && (
              <>
                <Card
                  title="经营汇总"
                  extra={
                    <Typography.Text type="secondary">
                      金额单位：元 · 本月按北京时间统计
                    </Typography.Text>
                  }
                >
                  <Row gutter={[16, 16]}>
                    {AMOUNT_ITEMS.map((item) => (
                      <Col xs={12} sm={8} lg={4} key={item.key}>
                        <StatisticCard
                          statistic={{
                            title: item.label,
                            value: formatFen(summary[item.key] as number),
                          }}
                          style={{ background: '#f8fafc', borderRadius: 8 }}
                        />
                      </Col>
                    ))}
                  </Row>

                  <div style={{ marginTop: 20 }}>
                    <Typography.Text
                      strong
                      style={{ display: 'block', marginBottom: 8 }}
                    >
                      各状态工单数量
                    </Typography.Text>
                    <Row gutter={[8, 8]}>
                      {(
                        Object.entries(ORDER_STATUS_LABELS) as Array<
                          [OrderStatusKey, string]
                        >
                      ).map(([key, label]) => (
                        <Col xs={8} sm={6} md={4} lg={3} key={key}>
                          <Card size="small" style={{ textAlign: 'center' }}>
                            <Tag color={ORDER_STATUS_COLORS[label]}>
                              {label}
                            </Tag>
                            <div
                              style={{
                                fontSize: 20,
                                fontWeight: 600,
                                marginTop: 6,
                              }}
                            >
                              {summary.order_counts?.[key] ?? 0}
                            </div>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  </div>
                </Card>

                <Card
                  title="经营报表"
                  extra={
                    <Segmented
                      value={reportGroup}
                      onChange={(val) => setReportGroup(val as ReportGroup)}
                      options={[
                        { label: '近七日趋势', value: 'daily' },
                        { label: '按客户单位', value: 'Org' },
                        { label: '按维修师傅', value: 'Worker' },
                        { label: '按服务分类', value: 'Category' },
                      ]}
                    />
                  }
                >
                  {reportError && (
                    <Alert
                      type="error"
                      showIcon
                      message={reportError}
                      style={{ marginBottom: 16 }}
                      action={
                        <Button size="small" onClick={loadReportData}>
                          重试
                        </Button>
                      }
                    />
                  )}
                  {reportGroup === 'daily' ? (
                    <Table
                      rowKey="date"
                      loading={reportLoading}
                      pagination={false}
                      dataSource={dailyRows}
                      columns={[
                        { title: '日期（北京时间）', dataIndex: 'date' },
                        {
                          title: '当日新建',
                          dataIndex: 'order_count',
                          align: 'right',
                        },
                        {
                          title: '当日实际完工',
                          dataIndex: 'actual_completed_count',
                          align: 'right',
                        },
                      ]}
                    />
                  ) : (
                    <Table
                      rowKey={(row) =>
                        row.org_id || row.worker_id || row.category_id || ''
                      }
                      loading={reportLoading}
                      pagination={{ pageSize: 10 }}
                      dataSource={groupRows}
                      columns={[
                        {
                          title:
                            reportGroup === 'Org'
                              ? '客户单位'
                              : reportGroup === 'Worker'
                                ? '维修师傅'
                                : '服务分类',
                          render: (_, row) => {
                            if (reportGroup === 'Org') {
                              return (
                                clientNameMap.get(row.org_id || '') ||
                                row.org_id
                              );
                            }
                            if (reportGroup === 'Worker') {
                              return (
                                workerNameMap.get(row.worker_id || '') ||
                                row.worker_id
                              );
                            }
                            return row.category_name || row.category_id;
                          },
                        },
                        {
                          title: '工单数',
                          dataIndex: 'order_count',
                          align: 'right',
                        },
                        {
                          title: '完工数',
                          dataIndex: 'completed_count',
                          align: 'right',
                        },
                        {
                          title: '完单率',
                          dataIndex: 'completion_rate_bps',
                          align: 'right',
                          render: (bps: number) =>
                            `${((bps ?? 0) / 100).toFixed(2)}%`,
                        },
                        {
                          title: '完工金额（元）',
                          dataIndex: 'completed_amount_fen',
                          align: 'right',
                          render: (fen: number) => formatFen(fen),
                        },
                      ]}
                    />
                  )}
                </Card>
              </>
            )}
          </Space>
        )}
      </Spin>
    </PageContainer>
  );
};

export default OverviewPage;
