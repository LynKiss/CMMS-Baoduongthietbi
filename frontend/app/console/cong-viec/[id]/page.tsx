"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  App,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Result,
  Row,
  Space,
  Spin,
  Statistic,
  Steps,
  Table,
  Tabs,
  Tag,
  Timeline,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  FieldTimeOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  StopOutlined,
  ToolOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";
import { PaginatedResponse, PartRecord, WorkOrderRecord } from "@/lib/cmms-types";
import {
  WorkOrderStatusTag,
  WorkOrderTypeTag,
} from "@/components/console/work-order-status-tag";
import { RepairLogTimeline } from "@/components/console/repair-log-timeline";
import { BulkPartIssueForm } from "@/components/console/bulk-part-issue-form";

const formatVND = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0));

const formatDateTime = (value?: string | null) =>
  value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

const STATUS_STEPS: Array<{ key: WorkOrderRecord["status"]; title: string; description: string }> = [
  { key: "OPEN", title: "Đang mở", description: "Chờ xử lý" },
  { key: "IN_PROGRESS", title: "Đang thực hiện", description: "Kỹ thuật viên đang làm việc" },
  { key: "COMPLETED", title: "Hoàn thành", description: "Đã kết thúc xử lý" },
  { key: "CLOSED", title: "Đã đóng", description: "Lưu hồ sơ" },
];

export default function ChiTietCongViecPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { message, modal } = App.useApp();

  const [me, setMe] = useState<AuthUser | null>(null);
  const [workOrder, setWorkOrder] = useState<WorkOrderRecord | null>(null);
  const [parts, setParts] = useState<PartRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [logOpen, setLogOpen] = useState(false);
  const [partOpen, setPartOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [logForm] = Form.useForm();
  const [completeForm] = Form.useForm();
  const [cancelForm] = Form.useForm();

  const load = useCallback(async () => {
    const token = authStorage.getToken();
    if (!token || !params.id) return;
    setLoading(true);
    try {
      const [wo, partList] = await Promise.all([
        apiRequest<WorkOrderRecord>(`/work-orders/${params.id}`, { token }),
        apiRequest<PaginatedResponse<PartRecord>>("/parts?limit=200", { token }),
      ]);
      setWorkOrder(wo);
      setParts(partList.data);
    } catch (err) {
      message.error((err as Error).message || "Không tải được chi tiết");
    } finally {
      setLoading(false);
    }
  }, [params.id, message]);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token) return;
    apiRequest<AuthUser>("/auth/me", { token }).then(setMe).catch(() => undefined);
    void load();
  }, [load]);

  if (loading || !workOrder) {
    return (
      <Flex justify="center" style={{ padding: 64 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  const token = authStorage.getToken();
  const status = workOrder.status;
  const currentStep =
    status === "CANCELLED"
      ? 0
      : Math.max(
          0,
          STATUS_STEPS.findIndex((s) => s.key === status)
        );
  const canStart = status === "OPEN";
  const canComplete = status === "OPEN" || status === "IN_PROGRESS";
  const canCancelWO = status !== "COMPLETED" && status !== "CLOSED" && status !== "CANCELLED";

  const handleStart = () =>
    modal.confirm({
      title: "Bắt đầu lệnh công việc?",
      content: "Trạng thái chuyển sang ĐANG THỰC HIỆN và thời điểm bắt đầu sẽ được ghi nhận.",
      okText: "Bắt đầu",
      cancelText: "Đóng",
      onOk: async () => {
        await apiRequest(`/work-orders/${workOrder.id}/start`, { method: "POST", token });
        message.success("Đã bắt đầu");
        await load();
      },
    });

  const openComplete = () => {
    completeForm.setFieldsValue({
      laborCost: Number(workOrder.laborCost || 0),
      resolutionSummary: workOrder.resolutionSummary || "",
    });
    setCompleteOpen(true);
  };

  const submitComplete = async () => {
    const values = await completeForm.validateFields();
    await apiRequest(`/work-orders/${workOrder.id}/complete`, {
      method: "POST",
      token,
      body: values,
    });
    message.success("Đã hoàn thành lệnh");
    setCompleteOpen(false);
    await load();
  };

  const submitCancel = async () => {
    const values = await cancelForm.validateFields();
    await apiRequest(`/work-orders/${workOrder.id}/cancel`, {
      method: "POST",
      token,
      body: { reason: values.reason },
    });
    message.success("Đã huỷ lệnh");
    setCancelOpen(false);
    await load();
  };

  const submitAddLog = async () => {
    const values = await logForm.validateFields();
    await apiRequest(`/work-orders/${workOrder.id}/logs`, {
      method: "POST",
      token,
      body: values,
    });
    message.success("Đã thêm nhật ký");
    setLogOpen(false);
    logForm.resetFields();
    await load();
  };

  const submitBulkParts = async (lines: { partId: string; quantity: number; notes?: string }[]) => {
    await apiRequest(`/work-orders/${workOrder.id}/parts/bulk`, {
      method: "POST",
      token,
      body: { lines },
    });
    message.success(`Đã xuất ${lines.length} dòng vật tư`);
    setPartOpen(false);
    await load();
  };

  const submitUpdateLog = async (
    logId: string,
    payload: { description: string; beforeImageUrl?: string; afterImageUrl?: string }
  ) => {
    await apiRequest(`/work-orders/${workOrder.id}/logs/${logId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
    await load();
  };

  const submitDeleteLog = async (logId: string) => {
    await apiRequest(`/work-orders/${workOrder.id}/logs/${logId}`, {
      method: "DELETE",
      token,
    });
    await load();
  };

  const partsTotal = (workOrder.partUsages || []).reduce(
    (sum, usage) => sum + Number(usage.totalCost || 0),
    0
  );

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Breadcrumb
        items={[
          { title: <Link href="/console">Tổng quan</Link> },
          { title: <Link href="/console/cong-viec">Lệnh công việc</Link> },
          { title: workOrder.workOrderCode },
        ]}
      />

      <Card
        styles={{
          body: {
            padding: 20,
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--color-primary-muted, #e6f4ff) 60%, transparent), transparent)",
          },
        }}
      >
        <Flex justify="space-between" align="flex-start" wrap="wrap" gap={16}>
          <Space direction="vertical" size={6} style={{ minWidth: 280 }}>
            <Space wrap>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => router.push("/console/cong-viec")}
              >
                Quay lại
              </Button>
              <Tag color="processing" style={{ fontFamily: "var(--font-mono)" }}>
                {workOrder.workOrderCode}
              </Tag>
              <WorkOrderTypeTag type={workOrder.type} />
              <WorkOrderStatusTag status={workOrder.status} />
            </Space>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {workOrder.title}
            </Typography.Title>
            {workOrder.asset ? (
              <Space size={4}>
                <EnvironmentOutlined style={{ color: "var(--color-text-muted, #888)" }} />
                <Link href={`/console/tai-san/${workOrder.asset.id}`}>
                  <Typography.Text strong>{workOrder.asset.name}</Typography.Text>
                </Link>
                <Typography.Text type="secondary">· {workOrder.asset.location}</Typography.Text>
              </Space>
            ) : null}
          </Space>
          <Space wrap>
            {canStart ? (
              <Button type="primary" icon={<PlayCircleOutlined />} onClick={handleStart}>
                Bắt đầu
              </Button>
            ) : null}
            {canComplete ? (
              <Button type="primary" icon={<CheckCircleOutlined />} onClick={openComplete}>
                Hoàn thành
              </Button>
            ) : null}
            <Button icon={<ToolOutlined />} onClick={() => setPartOpen(true)}>
              Xuất vật tư
            </Button>
            <Button icon={<HistoryOutlined />} onClick={() => setLogOpen(true)}>
              Thêm nhật ký
            </Button>
            {canCancelWO ? (
              <Button danger icon={<StopOutlined />} onClick={() => setCancelOpen(true)}>
                Huỷ
              </Button>
            ) : null}
          </Space>
        </Flex>

        <Divider style={{ margin: "16px 0" }} />

        <Steps
          current={currentStep}
          status={status === "CANCELLED" ? "error" : status === "COMPLETED" ? "finish" : "process"}
          size="small"
          items={STATUS_STEPS.map((step) => ({
            title: step.title,
            description: step.description,
          }))}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Bắt đầu"
              value={formatDateTime(workOrder.startedAt)}
              prefix={<PlayCircleOutlined style={{ color: "#1677ff" }} />}
              valueStyle={{ fontSize: 16 }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Hoàn thành"
              value={formatDateTime(workOrder.completedAt)}
              prefix={<CheckCircleOutlined style={{ color: "#52c41a" }} />}
              valueStyle={{ fontSize: 16 }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Downtime"
              value={workOrder.downtimeMinutes}
              suffix="phút"
              prefix={<FieldTimeOutlined />}
              valueStyle={{ color: "#cf1322" }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Tổng chi phí"
              value={formatVND(workOrder.totalCost)}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: "#cf1322" }}
            />
          </Card>
        </Col>
      </Row>

      <Tabs
        type="card"
        items={[
          {
            key: "info",
            label: "Thông tin chung",
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={14}>
                  <Card title="Mô tả & kết luận">
                    <Descriptions column={1} bordered size="small">
                      <Descriptions.Item label="Loại">
                        <WorkOrderTypeTag type={workOrder.type} />
                      </Descriptions.Item>
                      <Descriptions.Item label="Kỹ thuật viên">
                        {workOrder.technician ? (
                          <Space>
                            <Avatar size="small" icon={<UserOutlined />} />
                            {workOrder.technician.name}
                            <Tag color="blue">{workOrder.technician.role}</Tag>
                          </Space>
                        ) : (
                          <Tag>Chưa phân công</Tag>
                        )}
                      </Descriptions.Item>
                      <Descriptions.Item label="Mô tả">
                        <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
                          {workOrder.description || "—"}
                        </Typography.Paragraph>
                      </Descriptions.Item>
                      <Descriptions.Item label="Kết luận">
                        {workOrder.resolutionSummary ? (
                          <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
                            {workOrder.resolutionSummary}
                          </Typography.Paragraph>
                        ) : (
                          <Typography.Text type="secondary">Chưa có kết luận</Typography.Text>
                        )}
                      </Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
                <Col xs={24} lg={10}>
                  <Card title="Cấu phần chi phí">
                    <Row gutter={[16, 16]}>
                      <Col span={12}>
                        <Statistic
                          title="Nhân công"
                          value={formatVND(workOrder.laborCost)}
                          suffix="đ"
                        />
                      </Col>
                      <Col span={12}>
                        <Statistic
                          title="Vật tư"
                          value={formatVND(workOrder.partsCost)}
                          suffix="đ"
                        />
                      </Col>
                    </Row>
                    <Divider style={{ margin: "12px 0" }} />
                    <Progress
                      percent={
                        Number(workOrder.totalCost) > 0
                          ? Math.round((Number(workOrder.partsCost) / Number(workOrder.totalCost)) * 100)
                          : 0
                      }
                      format={(p) => `Vật tư chiếm ${p}%`}
                    />
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: "logs",
            label: (
              <Badge count={workOrder.logs?.length || 0} color="blue" offset={[10, 0]} size="small">
                Nhật ký sửa chữa
              </Badge>
            ),
            children: (
              <Card
                title="Tiến trình sửa chữa"
                extra={
                  <Button type="primary" icon={<HistoryOutlined />} onClick={() => setLogOpen(true)}>
                    Thêm nhật ký
                  </Button>
                }
              >
                <RepairLogTimeline
                  logs={workOrder.logs || []}
                  currentUserId={me?.id}
                  currentUserRole={me?.role}
                  onUpdate={submitUpdateLog}
                  onDelete={submitDeleteLog}
                />
              </Card>
            ),
          },
          {
            key: "parts",
            label: (
              <Badge
                count={workOrder.partUsages?.length || 0}
                color="orange"
                offset={[10, 0]}
                size="small"
              >
                Vật tư
              </Badge>
            ),
            children: (
              <Card
                title="Vật tư đã sử dụng"
                extra={
                  <Button type="primary" icon={<ToolOutlined />} onClick={() => setPartOpen(true)}>
                    Xuất vật tư
                  </Button>
                }
              >
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={workOrder.partUsages || []}
                  locale={{ emptyText: <Empty description="Chưa xuất vật tư nào" /> }}
                  columns={[
                    {
                      title: "Vật tư",
                      render: (_v, record) =>
                        record.part ? (
                          <Space direction="vertical" size={0}>
                            <Link href={`/console/vat-tu/${record.part.id}`}>
                              <Typography.Text strong>{record.part.name}</Typography.Text>
                            </Link>
                            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                              {record.part.partCode} · {record.part.unit}
                            </Typography.Text>
                          </Space>
                        ) : (
                          "—"
                        ),
                    },
                    { title: "Số lượng", dataIndex: "quantity", align: "right" },
                    {
                      title: "Đơn giá",
                      dataIndex: "unitCost",
                      align: "right",
                      render: (v) => `${formatVND(v)} đ`,
                    },
                    {
                      title: "Thành tiền",
                      dataIndex: "totalCost",
                      align: "right",
                      render: (v) => (
                        <Typography.Text strong>{formatVND(v)} đ</Typography.Text>
                      ),
                    },
                    { title: "Ghi chú", dataIndex: "notes" },
                  ]}
                  summary={(records) => (
                    <Table.Summary fixed>
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0} colSpan={3}>
                          <Typography.Text strong>
                            Tổng cộng ({records.length} dòng)
                          </Typography.Text>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right">
                          <Typography.Text strong type="danger">
                            {formatVND(partsTotal)} đ
                          </Typography.Text>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={2} />
                      </Table.Summary.Row>
                    </Table.Summary>
                  )}
                />

                <Divider orientation="left" style={{ marginTop: 32 }}>
                  Giao dịch kho liên quan
                </Divider>
                {(workOrder.inventoryTransactions || []).length === 0 ? (
                  <Empty description="Chưa có giao dịch kho" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                ) : (
                  <Timeline
                    mode="left"
                    items={(workOrder.inventoryTransactions || []).map((tx) => ({
                      key: tx.id,
                      color: tx.type === "RECEIPT" ? "green" : "red",
                      label: (
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {formatDateTime(tx.transactedAt)}
                        </Typography.Text>
                      ),
                      children: (
                        <Space direction="vertical" size={2}>
                          <Space>
                            <Tag color={tx.type === "RECEIPT" ? "green" : "red"}>
                              {tx.type === "RECEIPT" ? "Nhập" : "Xuất"} {Math.abs(tx.quantity)}
                            </Tag>
                            {tx.part ? (
                              <Link href={`/console/vat-tu/${tx.part.id}`}>
                                <Typography.Text strong>{tx.part.name}</Typography.Text>
                              </Link>
                            ) : null}
                            {tx.createdBy ? (
                              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                · {tx.createdBy.name}
                              </Typography.Text>
                            ) : null}
                          </Space>
                          {tx.remarks ? (
                            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                              {tx.remarks}
                            </Typography.Text>
                          ) : null}
                        </Space>
                      ),
                    }))}
                  />
                )}
              </Card>
            ),
          },
          {
            key: "audit",
            label: (
              <Badge
                count={workOrder.auditTrail?.length || 0}
                color="purple"
                offset={[10, 0]}
                size="small"
              >
                Nhật ký hệ thống
              </Badge>
            ),
            children: (
              <Card title="Lịch sử thao tác">
                {(workOrder.auditTrail || []).length === 0 ? (
                  <Result
                    status="info"
                    title="Chưa có hoạt động hệ thống"
                    subTitle="Mọi cập nhật về trạng thái, nhân công, xuất vật tư đều sẽ được ghi nhận tại đây."
                  />
                ) : (
                  <Timeline
                    mode="left"
                    items={(workOrder.auditTrail || []).map((entry) => ({
                      key: entry.id,
                      color: entry.action.includes("COMPLETED")
                        ? "green"
                        : entry.action.includes("CANCEL")
                        ? "red"
                        : entry.action.includes("STARTED")
                        ? "blue"
                        : "gray",
                      label: (
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {formatDateTime(entry.createdAt)}
                        </Typography.Text>
                      ),
                      children: (
                        <Space direction="vertical" size={2}>
                          <Space>
                            <Tag color="blue">{entry.action.replaceAll("_", " ")}</Tag>
                            {entry.actor ? (
                              <Typography.Text strong>
                                <Avatar size="small" icon={<UserOutlined />} /> {entry.actor.name}
                              </Typography.Text>
                            ) : (
                              <Typography.Text type="secondary">Hệ thống</Typography.Text>
                            )}
                            {entry.ipAddress ? (
                              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                · IP {entry.ipAddress}
                              </Typography.Text>
                            ) : null}
                          </Space>
                          {entry.afterData ? (
                            <Typography.Paragraph
                              type="secondary"
                              style={{
                                fontSize: 12,
                                margin: 0,
                                maxWidth: 720,
                                fontFamily: "var(--font-mono)",
                                whiteSpace: "pre-wrap",
                              }}
                            >
                              {Object.entries(entry.afterData)
                                .filter(([key]) => !["updatedAt", "createdAt", "id"].includes(key))
                                .slice(0, 8)
                                .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
                                .join(" · ")}
                            </Typography.Paragraph>
                          ) : null}
                        </Space>
                      ),
                    }))}
                  />
                )}
              </Card>
            ),
          },
        ]}
      />

      <Modal
        open={logOpen}
        title="Thêm nhật ký sửa chữa"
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
            rules={[{ required: true }]}
          >
            <Input.TextArea rows={5} showCount maxLength={2000} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="beforeImageUrl" label="URL ảnh trước">
                <Input placeholder="https://..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="afterImageUrl" label="URL ảnh sau">
                <Input placeholder="https://..." />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <BulkPartIssueForm
        open={partOpen}
        parts={parts}
        workOrderCode={workOrder.workOrderCode}
        onCancel={() => setPartOpen(false)}
        onSubmit={submitBulkParts}
      />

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
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="downtimeMinutes" label="Downtime thực tế (phút) — để trống sẽ tự tính">
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            name="resolutionSummary"
            label="Kết luận / biện pháp đã thực hiện"
            rules={[{ required: true }]}
          >
            <Input.TextArea rows={4} showCount maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>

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
          <Form.Item name="reason" label="Lý do huỷ" rules={[{ required: true }]}>
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
