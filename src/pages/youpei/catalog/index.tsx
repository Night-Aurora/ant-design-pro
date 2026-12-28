import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useAccess } from '@umijs/max';
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  message,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchCatalogRecords, saveCatalogEntry } from '@/services/youpei/api';
import { formatFen } from '@/services/youpei/overview';
import type {
  CatalogCategory,
  CatalogItem,
  CatalogVariant,
  Occupation,
} from '@/services/youpei/types';

type CatalogKind = 'category' | 'item' | 'variant';

const CatalogPage: React.FC = () => {
  const access = useAccess();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<CatalogKind>('category');
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [variants, setVariants] = useState<CatalogVariant[]>([]);
  const [occupations, setOccupations] = useState<Occupation[]>([]);

  const [filterCatId, setFilterCatId] = useState<string>('');
  const [filterItemId, setFilterItemId] = useState<string>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState<CatalogKind>('category');
  const [editingRow, setEditingRow] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCatalogRecords(access.canWorkers);
      setCategories(res.category);
      setItems(res.item);
      setVariants(res.variant);
      setOccupations(res.occupations);
    } catch (err: any) {
      message.error(err?.message || '服务目录加载失败');
    } finally {
      setLoading(false);
    }
  }, [access.canWorkers]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories],
  );
  const itemNameMap = useMemo(
    () => new Map(items.map((i) => [i._id, i.name])),
    [items],
  );
  const occupationNameMap = useMemo(
    () => new Map(occupations.map((o) => [o.code, o.name])),
    [occupations],
  );

  const visibleItems = useMemo(
    () =>
      filterCatId ? items.filter((i) => i.category_id === filterCatId) : items,
    [items, filterCatId],
  );

  const visibleVariants = useMemo(
    () =>
      filterItemId
        ? variants.filter((v) => v.item_id === filterItemId)
        : variants,
    [variants, filterItemId],
  );

  const openModal = (kind: CatalogKind, row?: any) => {
    setModalKind(kind);
    setEditingRow(row ?? null);
    form.resetFields();

    if (kind === 'category') {
      form.setFieldsValue({
        name: row?.name ?? '',
        sortOrder: row?.sort_order ?? 0,
        status: row?.status ?? 'active',
      });
    } else if (kind === 'item') {
      form.setFieldsValue({
        categoryId: row?.category_id ?? (filterCatId || undefined),
        name: row?.name ?? '',
        description: row?.description ?? '',
        coverImage: row?.cover_image ?? '',
        detailImagesText: (row?.detail_images ?? []).join('\n'),
        sortOrder: row?.sort_order ?? 0,
        status: row?.status ?? 'active',
      });
    } else {
      form.setFieldsValue({
        itemId: row?.item_id ?? (filterItemId || undefined),
        name: row?.name ?? '',
        baseFeeFen: row?.base_fee_fen ?? 0,
        inspectionFeeFen: row?.inspection_fee_fen ?? 0,
        requiredOccupations: row?.required_occupations ?? [],
        requiredOccupationsText: (row?.required_occupations ?? []).join('\n'),
        requiredOccupationsMode: row?.required_occupations_mode ?? 'all',
        status: row?.status ?? 'active',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      let payload: Record<string, any> = {
        op: editingRow ? 'update' : 'create',
        ...(editingRow ? { id: editingRow._id } : {}),
        name: values.name.trim(),
        status: values.status,
      };

      if (modalKind === 'category') {
        payload.sortOrder = values.sortOrder ?? 0;
      } else if (modalKind === 'item') {
        payload = {
          ...payload,
          categoryId: values.categoryId,
          description: (values.description ?? '').trim(),
          coverImage: (values.coverImage ?? '').trim(),
          detailImages: (values.detailImagesText ?? '')
            .split('\n')
            .map((s: string) => s.trim())
            .filter(Boolean),
          sortOrder: values.sortOrder ?? 0,
        };
      } else {
        const occCodes = occupations.length
          ? (values.requiredOccupations ?? [])
          : (values.requiredOccupationsText ?? '')
              .split('\n')
              .map((s: string) => s.trim())
              .filter(Boolean);
        payload = {
          ...payload,
          itemId: values.itemId,
          baseFeeFen: values.baseFeeFen ?? 0,
          inspectionFeeFen: values.inspectionFeeFen ?? 0,
          requiredOccupations: occCodes,
          requiredOccupationsMode: values.requiredOccupationsMode ?? 'all',
        };
      }

      await saveCatalogEntry(modalKind, payload);
      message.success(editingRow ? '已保存修改' : '已新增目录项');
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (
    kind: CatalogKind,
    row: { _id: string; status: string },
  ) => {
    const isActive = row.status === 'active';
    try {
      await saveCatalogEntry(
        kind,
        isActive
          ? { op: 'delete', id: row._id }
          : { op: 'update', id: row._id, status: 'active' },
      );
      message.success(isActive ? '已下架/停用' : '已重新上架');
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '状态切换失败');
    }
  };

  const kindLabel: Record<CatalogKind, string> = {
    category: '服务分类',
    item: '服务项目',
    variant: '服务规格',
  };

  return (
    <PageContainer
      title="服务目录管理"
      subTitle="按分类 → 服务项目 → 服务规格三级维护；费用按整数分录入，列表按元展示"
      extra={[
        <Button
          key="add"
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openModal(activeTab)}
        >
          新增{kindLabel[activeTab]}
        </Button>,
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
      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as CatalogKind)}
          items={[
            {
              key: 'category',
              label: `服务分类（${categories.length}）`,
              children: (
                <Table
                  rowKey="_id"
                  loading={loading}
                  dataSource={categories}
                  pagination={{ pageSize: 10 }}
                  columns={[
                    { title: '分类名称', dataIndex: 'name' },
                    { title: '排序值', dataIndex: 'sort_order', width: 100 },
                    {
                      title: '状态',
                      dataIndex: 'status',
                      width: 100,
                      render: (s: string) => (
                        <Tag color={s === 'active' ? 'green' : 'default'}>
                          {s === 'active' ? '启用' : '停用'}
                        </Tag>
                      ),
                    },
                    {
                      title: '操作',
                      width: 220,
                      render: (_, row) => (
                        <Space>
                          <Button
                            type="link"
                            size="small"
                            onClick={() => openModal('category', row)}
                          >
                            编辑
                          </Button>
                          <Button
                            type="link"
                            size="small"
                            onClick={() => {
                              setFilterCatId(row._id);
                              setActiveTab('item');
                            }}
                          >
                            查看项目
                          </Button>
                          <Popconfirm
                            title={
                              row.status === 'active'
                                ? '确定停用该分类？'
                                : '确定恢复启用该分类？'
                            }
                            onConfirm={() => handleToggle('category', row)}
                          >
                            <Button
                              type="link"
                              size="small"
                              danger={row.status === 'active'}
                            >
                              {row.status === 'active' ? '停用' : '恢复'}
                            </Button>
                          </Popconfirm>
                        </Space>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'item',
              label: `服务项目（${items.length}）`,
              children: (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <Select
                      allowClear
                      placeholder="按所属分类筛选"
                      style={{ width: 240 }}
                      value={filterCatId || undefined}
                      onChange={(v) => setFilterCatId(v || '')}
                      options={categories.map((c) => ({
                        label: c.name,
                        value: c._id,
                      }))}
                    />
                  </div>
                  <Table
                    rowKey="_id"
                    loading={loading}
                    dataSource={visibleItems}
                    pagination={{ pageSize: 10 }}
                    columns={[
                      { title: '项目名称', dataIndex: 'name', width: 200 },
                      {
                        title: '所属分类',
                        dataIndex: 'category_id',
                        width: 140,
                        render: (id: string) => categoryNameMap.get(id) || id,
                      },
                      {
                        title: '说明',
                        dataIndex: 'description',
                        ellipsis: true,
                        render: (v: string) => v || '—',
                      },
                      { title: '排序', dataIndex: 'sort_order', width: 80 },
                      {
                        title: '状态',
                        dataIndex: 'status',
                        width: 90,
                        render: (s: string) => (
                          <Tag color={s === 'active' ? 'green' : 'default'}>
                            {s === 'active' ? '启用' : '停用'}
                          </Tag>
                        ),
                      },
                      {
                        title: '操作',
                        width: 220,
                        render: (_, row) => (
                          <Space>
                            <Button
                              type="link"
                              size="small"
                              onClick={() => openModal('item', row)}
                            >
                              编辑
                            </Button>
                            <Button
                              type="link"
                              size="small"
                              onClick={() => {
                                setFilterItemId(row._id);
                                setActiveTab('variant');
                              }}
                            >
                              查看规格
                            </Button>
                            <Popconfirm
                              title={
                                row.status === 'active'
                                  ? '确定下架该项目？'
                                  : '确定重新上架该项目？'
                              }
                              onConfirm={() => handleToggle('item', row)}
                            >
                              <Button
                                type="link"
                                size="small"
                                danger={row.status === 'active'}
                              >
                                {row.status === 'active' ? '下架' : '上架'}
                              </Button>
                            </Popconfirm>
                          </Space>
                        ),
                      },
                    ]}
                  />
                </>
              ),
            },
            {
              key: 'variant',
              label: `服务规格（${variants.length}）`,
              children: (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <Select
                      allowClear
                      placeholder="按所属服务项目筛选"
                      style={{ width: 260 }}
                      value={filterItemId || undefined}
                      onChange={(v) => setFilterItemId(v || '')}
                      options={items.map((i) => ({
                        label: i.name,
                        value: i._id,
                      }))}
                    />
                  </div>
                  <Table
                    rowKey="_id"
                    loading={loading}
                    dataSource={visibleVariants}
                    pagination={{ pageSize: 10 }}
                    columns={[
                      { title: '规格名称', dataIndex: 'name', width: 200 },
                      {
                        title: '所属项目',
                        dataIndex: 'item_id',
                        width: 180,
                        render: (id: string) => itemNameMap.get(id) || id,
                      },
                      {
                        title: '基础服务费',
                        dataIndex: 'base_fee_fen',
                        align: 'right',
                        width: 120,
                        render: (fen: number) => formatFen(fen),
                      },
                      {
                        title: '上门检测费',
                        dataIndex: 'inspection_fee_fen',
                        align: 'right',
                        width: 120,
                        render: (fen: number) => formatFen(fen),
                      },
                      {
                        title: '职业资质要求',
                        render: (_, row) => {
                          const codes = row.required_occupations ?? [];
                          if (!codes.length)
                            return (
                              <Typography.Text type="secondary">
                                无限制
                              </Typography.Text>
                            );
                          return (
                            <Space wrap size={4}>
                              <Tag color="blue">
                                {row.required_occupations_mode === 'any'
                                  ? '满足任一'
                                  : '全部满足'}
                              </Tag>
                              {codes.map((code) => (
                                <Tag key={code}>
                                  {occupationNameMap.get(code) || code}
                                </Tag>
                              ))}
                            </Space>
                          );
                        },
                      },
                      {
                        title: '状态',
                        dataIndex: 'status',
                        width: 90,
                        render: (s: string) => (
                          <Tag color={s === 'active' ? 'green' : 'default'}>
                            {s === 'active' ? '启用' : '停用'}
                          </Tag>
                        ),
                      },
                      {
                        title: '操作',
                        width: 150,
                        render: (_, row) => (
                          <Space>
                            <Button
                              type="link"
                              size="small"
                              onClick={() => openModal('variant', row)}
                            >
                              编辑
                            </Button>
                            <Popconfirm
                              title={
                                row.status === 'active'
                                  ? '确定下架该规格？'
                                  : '确定重新上架该规格？'
                              }
                              onConfirm={() => handleToggle('variant', row)}
                            >
                              <Button
                                type="link"
                                size="small"
                                danger={row.status === 'active'}
                              >
                                {row.status === 'active' ? '下架' : '上架'}
                              </Button>
                            </Popconfirm>
                          </Space>
                        ),
                      },
                    ]}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={`${editingRow ? '编辑' : '新增'}${kindLabel[modalKind]}`}
        open={modalOpen}
        confirmLoading={saving}
        onOk={handleSave}
        onCancel={() => !saving && setModalOpen(false)}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          {modalKind === 'item' && (
            <Form.Item
              name="categoryId"
              label="所属服务分类"
              rules={[{ required: true, message: '请选择服务分类' }]}
            >
              <Select
                options={categories.map((c) => ({
                  label: c.name,
                  value: c._id,
                }))}
              />
            </Form.Item>
          )}

          {modalKind === 'variant' && (
            <Form.Item
              name="itemId"
              label="所属服务项目"
              rules={[{ required: true, message: '请选择服务项目' }]}
            >
              <Select
                options={items.map((i) => ({ label: i.name, value: i._id }))}
              />
            </Form.Item>
          )}

          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input />
          </Form.Item>

          {modalKind !== 'variant' && (
            <Form.Item name="sortOrder" label="排序值（数字越小越靠前）">
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          )}

          {modalKind === 'item' && (
            <>
              <Form.Item name="description" label="项目说明">
                <Input.TextArea rows={2} />
              </Form.Item>
              <Form.Item name="coverImage" label="封面图文件 ID / URL">
                <Input placeholder="可选" />
              </Form.Item>
              <Form.Item name="detailImagesText" label="详情图（每行一个）">
                <Input.TextArea
                  rows={2}
                  placeholder="可选，每行填写一个文件 ID 或 URL"
                />
              </Form.Item>
            </>
          )}

          {modalKind === 'variant' && (
            <>
              <Space style={{ display: 'flex' }} size={16}>
                <Form.Item
                  name="baseFeeFen"
                  label="基础服务费（单位：分）"
                  style={{ flex: 1 }}
                  rules={[{ required: true, message: '请输入整数分' }]}
                >
                  <InputNumber
                    min={0}
                    precision={0}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
                <Form.Item
                  name="inspectionFeeFen"
                  label="上门检测费（单位：分）"
                  style={{ flex: 1 }}
                  rules={[{ required: true, message: '请输入整数分' }]}
                >
                  <InputNumber
                    min={0}
                    precision={0}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Space>

              {occupations.length ? (
                <Form.Item name="requiredOccupations" label="所需职业资质">
                  <Select
                    mode="multiple"
                    allowClear
                    placeholder="不选表示无资质门槛"
                    options={occupations.map((o) => ({
                      label: `${o.name}（${o.code}）`,
                      value: o.code,
                    }))}
                  />
                </Form.Item>
              ) : (
                <Form.Item
                  name="requiredOccupationsText"
                  label="所需职业代码（每行一个）"
                  extra="当前账号无师傅审核权限，未能加载职业字典，可直接填写职业代码。"
                >
                  <Input.TextArea rows={2} placeholder="例如：HVAC_REPAIR" />
                </Form.Item>
              )}

              <Form.Item name="requiredOccupationsMode" label="资质匹配方式">
                <Select
                  options={[
                    { label: '须满足全部资质（all）', value: 'all' },
                    { label: '满足任一资质即可（any）', value: 'any' },
                  ]}
                />
              </Form.Item>
            </>
          )}

          <Form.Item name="status" label="状态">
            <Select
              options={[
                { label: '启用', value: 'active' },
                { label: '停用', value: 'disabled' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default CatalogPage;
