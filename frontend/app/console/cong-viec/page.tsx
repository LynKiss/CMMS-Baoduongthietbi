"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  App,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EyeOutlined,
  FieldTimeOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  StopOutlined,
  ToolOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";
import {
  PaginatedResponse,
  PartRecord,
  WorkOrderRecord,
  WorkOrderStatus,
} from "@/lib/cmms-types";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";
import {
  WorkOrderStatusTag,
  WorkOrderTypeTag,
} from "@/components/console/work-order-status-tag";
import { WorkOrderDetailDrawer } from "@/components/console/work-order-detail-drawer";
import { BulkPartIssueForm } from "@/components/console/bulk-part-issue-form";

type ViewMode = "table" | "kanban";

const KANBAN_COLUMNS: { key: WorkOrderStatus; title: string; color: string }[] = [
  { key: "OPEN", title: "Đang mở", color: "#1677ff" },
  { key: "PLANNED", title: "Đã lập kế hoạch", color: "#13c2c2" },
  { key: "SCHEDULED", title: "Đã lên lịch", color: "#722ed1" },
  { key: "IN_PROGRESS", title: "Đang thực hiện", color: "#faad14" },
  { key: "COMPLETED", title: "Hoàn thành", color: "#52c41a" },
  { key: "VERIFIED", title: "Đã nghiệm thu", color: "#08979c" },
  { key: "CLOSED", title: "Đã đóng", color: "#8c8c8c" },
  { key: "CANCELLED", title: "Đã huỷ", color: "#ff4d4f" },
];

const formatVND = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0));

export default function CongViecPage() {
  const { message, modal } = App.useApp();
  const token = authStorage.getToken();
  const searchParams = useSearchParams();
  const queryWorkOrderId = searchParams.get("workOrderId");
  const queryOpenLog = searchParams.get("openLog") === "1";
  const queryOpenPart = searchParams.get("openPart") === "1";

  const [me, setMe] = useState<AuthUser | null>(null);
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([]);
  const [parts, setParts] = useState<PartRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState<WorkOrderRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [logOpen, setLogOpen] = useState(false);
  const [partOpen, setPartOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const [logForm] = Form.useForm();
  const [completeForm] = Form.useForm();
  const [updateForm] = Form.useForm();
  const [cancelForm] = Form.useForm();

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>();
  const [typeFilter, setTypeFilter] = useState<string>();
  const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
  const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  const loadList = useCallback(async () => {
    if (!token) return;
    setLoadingList(true);
    try {
      const [woResult, partResult] = await Promise.all([
        apiRequest<PaginatedResponse<WorkOrderRecord>>("/work-orders?limit=200", { token }),
        apiRequest<PaginatedResponse<PartRecord>>("/parts?limit=200", { token }),
      ]);
      setWorkOrders(woResult.data);
      setParts(partResult.data);
    } finally {
      setLoadingList(false);
    }
  }, [token]);

  const loadDetail = useCallback(
    async (id: string) => {
      if (!token) return;
      setDetailLoading(true);
      try {
        const detail = await apiRequest<WorkOrderRecord>(`/work-orders/${id}`, { token });
        setSelectedDetail(detail);
      } catch (err) {
        message.error((err as Error).message || "Không tải được chi tiết");
      } finally {
        setDetailLoading(false);
      }
    },
    [message, token]
  );

  useEffect(() => {
    if (!token) return;
    apiRequest<AuthUser>("/auth/me", { token }).then(setMe).catch(() => undefined);
    void loadList();
  }, [loadList, token]);

  useEffect(() => {
    if (!queryWorkOrderId || selectedDetail?.id === queryWorkOrderId) return;
    void loadDetail(queryWorkOrderId);
  }, [queryWorkOrderId, selectedDetail, loadDetail]);

  useEffect(() => {
    if (selectedDetail && queryOpenLog) setLogOpen(true);
    if (selectedDetail && queryOpenPart) setPartOpen(true);
  }, [selectedDetail, queryOpenLog, queryOpenPart]);

  const filtered = useMemo(
    () =>
      workOrders.filter((wo) => {
        const searchable = [wo.workOrderCode, wo.title, wo.description || "", wo.asset?.name || ""]
          .join(" ")
          .toLowerCase();
        return (
          (!keyword || matchesKeyword(searchable, keyword)) &&
          (!statusFilter || wo.status === statusFilter) &&
          (!typeFilter || wo.type === typeFilter) &&
          matchesDateRange(wo.createdAt, createdRange) &&
          matchesDateRange(wo.updatedAt, updatedRange)
        );
      }),
    [workOrders, keyword, statusFilter, typeFilter, createdRange, updatedRange]
  );

  const kpi = useMemo(() => {
    const open = workOrders.filter((wo) => wo.status === "OPEN").length;
    const inProgress = workOrders.filter((wo) => wo.status === "IN_PROGRESS").length;
    const completed = workOrders.filter((wo) => wo.status === "COMPLETED" || wo.status === "VERIFIED" || wo.status === "CLOSED").length;
    const cancelled = workOrders.filter((wo) => wo.status === "CANCELLED").length;
    const totalDowntime = workOrders.reduce((sum, wo) => sum + (wo.downtimeMinutes || 0), 0);
    const totalCost = workOrders.reduce((sum, wo) => sum + Number(wo.totalCost || 0), 0);
    const completionRate = workOrders.length
      ? Math.round((completed / workOrders.length) * 100)
      : 0;
    return { open, inProgress, completed, cancelled, totalDowntime, totalCost, completionRate };
  }, [workOrders]);

  const handleOpenDrawer = useCallback((record: WorkOrderRecord) => {
    setSelectedDetail(record);
    void loadDetail(record.id);
  }, [loadDetail]);

  const handleCloseDrawer = () => {
    setSelectedDetail(null);
  };

  const handleStart = async () => {
    if (!token || !selectedDetail) return;
    try {
      await apiRequest(`/work-orders/${selectedDetail.id}/start`, { method: "POST", token });
      message.success("Đã bắt đầu lệnh công việc");
      await loadDetail(selectedDetail.id);
      await loadList();
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  const handleConfirmCancel = () => setCancelOpen(true);
  const submitCancel = async () => {
    if (!token || !selectedDetail) return;
    const values = await cancelForm.validateFields();
    await apiRequest(`/work-orders/${selectedDetail.id}/cancel`, {
      method: "POST",
      token,
      body: { reason: values.reason },
    });
    message.success("Đã huỷ lệnh công việc");
    cancelForm.resetFields();
    setCancelOpen(false);
    await loadDetail(selectedDetail.id);
    await loadList();
  };

  const openComplete = () => {
    if (!selectedDetail) return;
    completeForm.setFieldsValue({
      laborCost: Number(selectedDetail.laborCost || 0),
      resolutionSummary: selectedDetail.resolutionSummary || "",
      failureMode: selectedDetail.failureMode || "",
      causeCode: selectedDetail.causeCode || "",
      remedyCode: selectedDetail.remedyCode || "",
      downtimeCategory: selectedDetail.downtimeCategory || "",
      severity: selectedDetail.severity || undefined,
    });
    setCompleteOpen(true);
  };

  const handleVerify = async () => {
    if (!token || !selectedDetail) return;
    await apiRequest(`/work-orders/${selectedDetail.id}/verify`, { method: "POST", token, body: {} });
    message.success("Đã nghiệm thu lệnh công việc");
    await loadDetail(selectedDetail.id);
    await loadList();
  };

  const handleCloseWorkOrder = async () => {
    if (!token || !selectedDetail) return;
    await apiRequest(`/work-orders/${selectedDetail.id}/close`, { method: "POST", token, body: {} });
    message.success("Đã đóng lệnh công việc");
    await loadDetail(selectedDetail.id);
    await loadList();
  };

  const submitComplete = async () => {
    if (!token || !selectedDetail) return;
    const values = await completeForm.validateFields();
    await apiRequest(`/work-orders/${selectedDetail.id}/complete`, {
      method: "POST",
      token,
      body: values,
    });
    message.success("Đã hoàn thành lệnh công việc");
    setCompleteOpen(false);
    completeForm.resetFields();
    await loadDetail(selectedDetail.id);
    await loadList();
  };

  const openUpdate = useCallback((record: WorkOrderRecord) => {
    setSelectedDetail(record);
    void loadDetail(record.id);
    updateForm.setFieldsValue({
      status: record.status,
      laborCost: Number(record.laborCost || 0),
      downtimeMinutes: record.downtimeMinutes,
      resolutionSummary: record.resolutionSummary || "",
      failureMode: record.failureMode || "",
      causeCode: record.causeCode || "",
      remedyCode: record.remedyCode || "",
      downtimeCategory: record.downtimeCategory || "",
      severity: record.severity || undefined,
    });
    setUpdateOpen(true);
  }, [loadDetail, updateForm]);

  const submitUpdate = async () => {
    if (!token || !selectedDetail) return;
    const values = await updateForm.validateFields();
    await apiRequest(`/work-orders/${selectedDetail.id}`, {
      method: "PATCH",
      token,
      body: values,
    });
    message.success("Đã cập nhật");
    setUpdateOpen(false);
    await loadDetail(selectedDetail.id);
    await loadList();
  };

  const submitAddLog = async () => {
    if (!token || !selectedDetail) return;
    const values = await logForm.validateFields();
    await apiRequest(`/work-orders/${selectedDetail.id}/logs`, {
      method: "POST",
      token,
      body: values,
    });
    message.success("Đã thêm nhật ký sửa chữa");
    setLogOpen(false);
    logForm.resetFields();
    await loadDetail(selectedDetail.id);
  };

  const submitBulkParts = async (
    lines: { partId: string; quantity: number; notes?: string }[]
  ) => {
    if (!token || !selectedDetail) return;
    try {
      await apiRequest(`/work-orders/${selectedDetail.id}/parts/bulk`, {
        method: "POST",
        token,
        body: { lines },
      });
      message.success(`Đã xuất ${lines.length} dòng vật tư`);
      setPartOpen(false);
      await loadDetail(selectedDetail.id);
      await loadList();
    } catch (err) {
      message.error((err as Error).message);
      throw err;
    }
  };

  const submitUpdateLog = async (
    logId: string,
    payload: { description: string; beforeImageUrl?: string; afterImageUrl?: string }
  ) => {
    if (!token || !selectedDetail) return;
    await apiRequest(`/work-orders/${selectedDetail.id}/logs/${logId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
    await loadDetail(selectedDetail.id);
  };

  const submitDeleteLog = async (logId: string) => {
    if (!token || !selectedDetail) return;
    await apiRequest(`/work-orders/${selectedDetail.id}/logs/${logId}`, {
      method: "DELETE",
      token,
    });
    await loadDetail(selectedDetail.id);
  };

  const tableColumns = useMemo(
    () => [
      {
        title: "Mã / Tiêu đề",
        render: (_: unknown, record: WorkOrderRecord) => (
          <Space direction="vertical" size={0}>
            <Space>
              <Tag color="processing" style={{ fontFamily: "var(--font-mono)" }}>
                {record.workOrderCode}
              </Tag>
              <WorkOrderTypeTag type={record.type} />
            </Space>
            <Typography.Text strong>{record.title}</Typography.Text>
            {record.asset ? (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {record.asset.name} · {record.asset.location}
              </Typography.Text>
            ) : null}
          </Space>
        ),
      },
      {
        title: "Trạng thái",
        dataIndex: "status",
        width: 170,
        render: (status: WorkOrderStatus) => <WorkOrderStatusTag status={status} />,
      },
      {
        title: "Kỹ thuật viên",
        width: 200,
        render: (_: unknown, record: WorkOrderRecord) =>
          record.technician ? (
            <Space>
              <Avatar size="small" icon={<UserOutlined />} />
              {record.technician.name}
            </Space>
          ) : (
            <Tag>Chưa phân công</Tag>
          ),
      },
      {
        title: "Tiến độ",
        width: 160,
        render: (_: unknown, record: WorkOrderRecord) => {
          const map: Record<WorkOrderStatus, number> = {
            OPEN: 10,
            PLANNED: 25,
            SCHEDULED: 35,
            IN_PROGRESS: 60,
            COMPLETED: 100,
            VERIFIED: 100,
            CLOSED: 100,
            CANCELLED: 100,
          };
          const status =
            record.status === "CANCELLED"
              ? "exception"
              : record.status === "COMPLETED" || record.status === "VERIFIED" || record.status === "CLOSED"
                ? "success"
                : record.status === "IN_PROGRESS"
                  ? "active"
                  : "normal";
          return (
            <Progress
              percent={map[record.status] || 0}
              status={status as "active" | "normal" | "exception" | "success"}
              size="small"
            />
          );
        },
      },
      {
        title: "Chi phí",
        dataIndex: "totalCost",
        width: 140,
        align: "right" as const,
        render: (_v: string, record: WorkOrderRecord) => (
          <Space direction="vertical" size={0} style={{ textAlign: "right" }}>
            <Typography.Text strong>{formatVND(record.totalCost)} đ</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11 }}>
              NC {formatVND(record.laborCost)} · VT {formatVND(record.partsCost)}
            </Typography.Text>
          </Space>
        ),
      },
      {
        title: "Downtime",
        dataIndex: "downtimeMinutes",
        width: 110,
        render: (value: number) => (
          <Tooltip title={`${value} phút`}>
            <Tag icon={<FieldTimeOutlined />}>{value} phút</Tag>
          </Tooltip>
        ),
      },
      {
        title: "Thao tác",
        width: 220,
        render: (_: unknown, record: WorkOrderRecord) => (
          <Space wrap>
            <Button type="primary" icon={<EyeOutlined />} onClick={() => handleOpenDrawer(record)}>
              Chi tiết
            </Button>
            <Button icon={<HistoryOutlined />} onClick={() => openUpdate(record)}>
              Cập nhật
            </Button>
          </Space>
        ),
      },
    ],
    [openUpdate, handleOpenDrawer]
  );

  const kanbanGroups = useMemo(() => {
    const groups = new Map<WorkOrderStatus, WorkOrderRecord[]>();
    KANBAN_COLUMNS.forEach((col) => groups.set(col.key, []));
    filtered.forEach((wo) => {
      const list = groups.get(wo.status) || [];
      list.push(wo);
      groups.set(wo.status, list);
    });
    return groups;
  }, [filtered]);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Lệnh công việc
        </Typography.Title>
        <Typography.Text type="secondary">
          Theo dõi, phân công và đóng các lệnh PM/CM theo toàn bộ vòng đời
        </Typography.Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Đang mở"
              value={kpi.open}
              prefix={<ClockCircleOutlined style={{ color: "#1677ff" }} />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Đang thực hiện"
              value={kpi.inProgress}
              prefix={<PlayCircleOutlined style={{ color: "#faad14" }} />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Hoàn thành"
              value={kpi.completed}
              prefix={<CheckCircleOutlined style={{ color: "#52c41a" }} />}
              suffix={
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  ({kpi.completionRate}%)
                </Typography.Text>
              }
            />
            <Progress percent={kpi.completionRate} size="small" showInfo={false} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Tổng chi phí"
              value={formatVND(kpi.totalCost)}
              suffix="đ"
              valueStyle={{ color: "#cf1322" }}
              prefix={<DollarOutlined />}
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Downtime tích luỹ: {kpi.totalDowntime} phút
            </Typography.Text>
          </Card>
        </Col>
      </Row>

      <Card
        styles={{ body: { paddingTop: 16, overflow: "hidden" } }}
        title={
          <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
            <Space wrap>
              <ListFilterToolbar
                keyword={keyword}
                onKeywordChange={setKeyword}
                status={statusFilter}
                onStatusChange={setStatusFilter}
                statusOptions={KANBAN_COLUMNS.map((col) => ({ value: col.key, label: col.title }))}
                createdRange={createdRange}
                onCreatedRangeChange={setCreatedRange}
                updatedRange={updatedRange}
                onUpdatedRangeChange={setUpdatedRange}
                searchPlaceholder="Tìm theo mã, tiêu đề, mô tả, tài sản"
              />
              <Select
                allowClear
                placeholder="Loại"
                style={{ width: 160 }}
                value={typeFilter}
                onChange={(value) => setTypeFilter(value)}
                options={[
                  { value: "PM", label: "PM · Bảo trì định kỳ" },
                  { value: "CM", label: "CM · Sửa chữa khắc phục" },
                ]}
              />
            </Space>
            <Segmented<ViewMode>
              value={viewMode}
              onChange={(value) => setViewMode(value as ViewMode)}
              options={[
                { value: "table", icon: <UnorderedListOutlined />, label: "Bảng" },
                { value: "kanban", icon: <ToolOutlined />, label: "Kanban" },
              ]}
            />
          </Flex>
        }
      >
        {loadingList ? (
          <Flex justify="center" style={{ padding: 48 }}>
            <Spin />
          </Flex>
        ) : viewMode === "table" ? (
          <Table<WorkOrderRecord>
            rowKey="id"
            dataSource={filtered}
            columns={tableColumns}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            scroll={{ x: 1100 }}
            locale={{ emptyText: <Empty description="Chưa có lệnh công việc phù hợp" /> }}
          />
        ) : (
          <div style={{ width: "100%", overflow: "hidden", minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                gap: 16,
                overflowX: "auto",
                paddingBottom: 8,
              }}
            >
              {KANBAN_COLUMNS.map((col) => {
                const list = kanbanGroups.get(col.key) || [];
                return (
                  <div
                    key={col.key}
                    style={{
                      minWidth: 200,
                      background: "var(--color-surface-muted, #f5f7fa)",
                      borderRadius: 14,
                      padding: 12,
                      minHeight: 360,
                    }}
                  >
                    <Flex justify="space-between" align="center" style={{ marginBottom: 12 }}>
                      <Space>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            background: col.color,
                            display: "inline-block",
                          }}
                        />
                        <Typography.Text strong>{col.title}</Typography.Text>
                      </Space>
                      <Badge count={list.length} color={col.color} showZero />
                    </Flex>
                    <Space direction="vertical" size={10} style={{ width: "100%" }}>
                      {list.length === 0 ? (
                        <Empty
                          description="Trống"
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                          styles={{ image: { height: 40 } }}
                        />
                      ) : (
                        list.map((wo) => (
                          <Card
                            key={wo.id}
                            hoverable
                            size="small"
                            onClick={() => handleOpenDrawer(wo)}
                            styles={{ body: { padding: 12 } }}
                          >
                            <Space direction="vertical" size={4} style={{ width: "100%" }}>
                              <Space>
                                <Tag color="processing" style={{ fontFamily: "var(--font-mono)" }}>
                                  {wo.workOrderCode}
                                </Tag>
                                <WorkOrderTypeTag type={wo.type} />
                              </Space>
                              <Typography.Text strong>{wo.title}</Typography.Text>
                              {wo.asset ? (
                                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                  {wo.asset.name}
                                </Typography.Text>
                              ) : null}
                              <Flex justify="space-between" align="center">
                                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                  {wo.technician?.name || "Chưa phân công"}
                                </Typography.Text>
                                <Typography.Text strong>{formatVND(wo.totalCost)} đ</Typography.Text>
                              </Flex>
                              <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                {wo.createdAt ? dayjs(wo.createdAt).format("DD/MM/YYYY") : ""}
                              </Typography.Text>
                            </Space>
                          </Card>
                        ))
                      )}
                    </Space>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      <WorkOrderDetailDrawer
        open={!!selectedDetail}
        workOrder={selectedDetail}
        loading={detailLoading}
        currentUserId={me?.id}
        currentUserRole={me?.role}
        onClose={handleCloseDrawer}
        onAddLog={() => setLogOpen(true)}
        onIssueParts={() => setPartOpen(true)}
        onStart={() => {
          modal.confirm({
            title: "Bắt đầu lệnh công việc?",
            content: "Trạng thái sẽ chuyển sang ĐANG THỰC HIỆN và thời điểm bắt đầu được ghi nhận.",
            okText: "Bắt đầu",
            cancelText: "Đóng",
            onOk: handleStart,
          });
        }}
        onComplete={openComplete}
        onVerify={handleVerify}
        onCloseWorkOrder={handleCloseWorkOrder}
        onCancel={handleConfirmCancel}
        onUpdateLog={submitUpdateLog}
        onDeleteLog={submitDeleteLog}
      />

      {/* Add log modal */}
      <Modal
        open={logOpen}
        title={
          <Space>
            <HistoryOutlined />
            Thêm nhật ký sửa chữa
            {selectedDetail ? <Tag color="processing">{selectedDetail.workOrderCode}</Tag> : null}
          </Space>
        }
        onCancel={() => setLogOpen(false)}
        onOk={() => void submitAddLog()}
        okText="Lưu nhật ký"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={logForm} layout="vertical">
          <Form.Item
            name="description"
            label="Nội dung công việc đã thực hiện"
            rules={[{ required: true, message: "Mô tả nội dung kỹ thuật" }]}
          >
            <Input.TextArea
              rows={5}
              placeholder="Mô tả các bước đã làm, kết quả kiểm tra, vật tư đã thay thế..."
              showCount
              maxLength={2000}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="beforeImageUrl" label="URL ảnh trước khi sửa">
                <Input placeholder="https://..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="afterImageUrl" label="URL ảnh sau khi sửa">
                <Input placeholder="https://..." />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Bulk part issue */}
      <BulkPartIssueForm
        open={partOpen}
        parts={parts}
        workOrderCode={selectedDetail?.workOrderCode}
        onCancel={() => setPartOpen(false)}
        onSubmit={submitBulkParts}
      />

      {/* Complete modal */}
      <Modal
        open={completeOpen}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: "#52c41a" }} />
            Hoàn thành lệnh công việc
          </Space>
        }
        onCancel={() => setCompleteOpen(false)}
        onOk={() => void submitComplete()}
        okText="Đóng lệnh"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={completeForm} layout="vertical">
          <Form.Item name="laborCost" label="Chi phí nhân công (VND)">
            <InputNumber
              min={0}
              style={{ width: "100%" }}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
            />
          </Form.Item>
          <Form.Item
            name="downtimeMinutes"
            label="Downtime thực tế (phút) — để trống sẽ tự tính"
          >
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            name="resolutionSummary"
            label="Kết luận / biện pháp đã thực hiện"
            rules={[{ required: true, message: "Vui lòng ghi kết luận" }]}
          >
            <Input.TextArea rows={4} showCount maxLength={1000} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="failureMode" label="Failure mode">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="causeCode" label="Cause code">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="remedyCode" label="Remedy code">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="downtimeCategory" label="Downtime category">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="severity" label="Severity">
            <Select
              allowClear
              options={["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => ({ value, label: value }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Update modal */}
      <Modal
        open={updateOpen}
        title={
          <Space>
            <ToolOutlined />
            Cập nhật lệnh
            {selectedDetail ? <Tag color="processing">{selectedDetail.workOrderCode}</Tag> : null}
          </Space>
        }
        onCancel={() => setUpdateOpen(false)}
        onOk={() => void submitUpdate()}
        okText="Lưu"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={updateForm} layout="vertical">
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select
              options={KANBAN_COLUMNS.map((col) => ({ value: col.key, label: col.title }))}
            />
          </Form.Item>
          <Form.Item name="laborCost" label="Chi phí nhân công">
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="downtimeMinutes" label="Downtime (phút)">
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="resolutionSummary" label="Ghi chú / Kết luận">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="failureMode" label="Failure mode">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="causeCode" label="Cause code">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="remedyCode" label="Remedy code">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="severity" label="Severity">
                <Select
                  allowClear
                  options={["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => ({ value, label: value }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        title={
          <Space>
            <StopOutlined style={{ color: "#ff4d4f" }} />
            Huỷ lệnh công việc
          </Space>
        }
        onCancel={() => setCancelOpen(false)}
        onOk={() => void submitCancel()}
        okText="Huỷ lệnh"
        okButtonProps={{ danger: true }}
        cancelText="Quay lại"
        destroyOnHidden
      >
        <Form form={cancelForm} layout="vertical">
          <Form.Item
            name="reason"
            label="Lý do huỷ"
            rules={[{ required: true, message: "Vui lòng ghi rõ lý do" }]}
          >
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
