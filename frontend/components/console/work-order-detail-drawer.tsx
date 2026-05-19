"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Divider,
  Empty,
  Progress,
  Row,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Timeline,
  Typography,
} from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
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
import {
  AuditTrailEntry,
  WorkOrderRecord,
  WorkOrderStatus,
} from "@/lib/cmms-types";
import { WorkOrderStatusTag, WorkOrderTypeTag } from "./work-order-status-tag";
import { RepairLogTimeline } from "./repair-log-timeline";

const STATUS_PROGRESS: Record<WorkOrderStatus, number> = {
  OPEN: 10,
  PLANNED: 25,
  SCHEDULED: 35,
  IN_PROGRESS: 60,
  COMPLETED: 100,
  VERIFIED: 100,
  CLOSED: 100,
  CANCELLED: 100,
};

const STATUS_PROGRESS_STATUS: Record<WorkOrderStatus, "normal" | "active" | "success" | "exception"> = {
  OPEN: "normal",
  PLANNED: "normal",
  SCHEDULED: "normal",
  IN_PROGRESS: "active",
  COMPLETED: "success",
  VERIFIED: "success",
  CLOSED: "success",
  CANCELLED: "exception",
};

const formatVND = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0));

const formatDateTime = (value?: string | null) =>
  value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

const AuditTrailList = ({ entries }: { entries: AuditTrailEntry[] }) => {
  if (entries.length === 0) {
    return <Empty description="Chưa có hoạt động nào được ghi nhận" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  }

  return (
    <Timeline
      mode="left"
      items={entries.map((entry) => ({
        key: entry.id,
        color: entry.action.includes("COMPLETED")
          ? "green"
          : entry.action.includes("CANCEL")
          ? "red"
          : entry.action.includes("STARTED")
          ? "blue"
          : "gray",
        dot: <HistoryOutlined />,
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
            {entry.afterData && Object.keys(entry.afterData).length > 0 ? (
              <Typography.Paragraph
                type="secondary"
                style={{ fontSize: 12, margin: 0, maxWidth: 520, fontFamily: "var(--font-mono)" }}
              >
                {Object.entries(entry.afterData)
                  .filter(([key]) => !["updatedAt", "createdAt", "id"].includes(key))
                  .slice(0, 5)
                  .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
                  .join(" · ")}
              </Typography.Paragraph>
            ) : null}
          </Space>
        ),
      }))}
    />
  );
};

type WorkOrderDetailDrawerProps = {
  open: boolean;
  workOrder: WorkOrderRecord | null;
  currentUserId?: string | null;
  currentUserRole?: string | null;
  loading?: boolean;
  onClose: () => void;
  onAddLog?: () => void;
  onIssueParts?: () => void;
  onStart?: () => void;
  onComplete?: () => void;
  onVerify?: () => void;
  onCloseWorkOrder?: () => void;
  onCancel?: () => void;
  onUpdateLog?: (logId: string, payload: { description: string; beforeImageUrl?: string; afterImageUrl?: string }) => Promise<void>;
  onDeleteLog?: (logId: string) => Promise<void>;
};

export function WorkOrderDetailDrawer({
  open,
  workOrder,
  currentUserId,
  currentUserRole,
  loading,
  onClose,
  onAddLog,
  onIssueParts,
  onStart,
  onComplete,
  onVerify,
  onCloseWorkOrder,
  onCancel,
  onUpdateLog,
  onDeleteLog,
}: WorkOrderDetailDrawerProps) {
  const partUsageTotal = useMemo(() => {
    if (!workOrder?.partUsages) return 0;
    return workOrder.partUsages.reduce((sum, usage) => sum + Number(usage.totalCost || 0), 0);
  }, [workOrder]);

  if (!workOrder) {
    return (
      <Drawer open={open} onClose={onClose} title="Chi tiết lệnh công việc" width={960} />
    );
  }

  const status = workOrder.status;
  const canStart = status === "OPEN" || status === "PLANNED" || status === "SCHEDULED";
  const canComplete = status === "IN_PROGRESS";
  const canVerify = currentUserRole === "ADMIN" && status === "COMPLETED";
  const canClose = currentUserRole === "ADMIN" && status === "VERIFIED";
  const canCancelWO = !["COMPLETED", "VERIFIED", "CLOSED", "CANCELLED"].includes(status);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={Math.min(typeof window !== "undefined" ? window.innerWidth - 80 : 1080, 1080)}
      destroyOnHidden
      loading={loading}
      styles={{ body: { background: "var(--color-background-alt, #f5f7fb)", padding: 24 } }}
      title={
        <Space direction="vertical" size={2}>
          <Space size="small">
            <Tag color="processing" style={{ fontFamily: "var(--font-mono)" }}>
              {workOrder.workOrderCode}
            </Tag>
            <WorkOrderTypeTag type={workOrder.type} />
            <WorkOrderStatusTag status={workOrder.status} />
          </Space>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {workOrder.title}
          </Typography.Title>
        </Space>
      }
      extra={
        <Space wrap>
          {canStart && onStart ? (
            <Button type="primary" icon={<PlayCircleOutlined />} onClick={onStart}>
              Bắt đầu
            </Button>
          ) : null}
          {canComplete && onComplete ? (
            <Button type="primary" icon={<ClockCircleOutlined />} onClick={onComplete}>
              Hoàn thành
            </Button>
          ) : null}
          {canVerify && onVerify ? (
            <Button type="primary" onClick={onVerify}>
              Nghiệm thu
            </Button>
          ) : null}
          {canClose && onCloseWorkOrder ? (
            <Button type="primary" onClick={onCloseWorkOrder}>
              Đóng lệnh
            </Button>
          ) : null}
          {canCancelWO && onCancel ? (
            <Button danger icon={<StopOutlined />} onClick={onCancel}>
              Huỷ
            </Button>
          ) : null}
          <Button href={`/console/cong-viec/${workOrder.id}`}>Xem trang đầy đủ</Button>
        </Space>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 8 }}>
        <Col xs={24} md={6}>
          <Card size="small" styles={{ body: { padding: 16 } }}>
            <Statistic
              title="Tiến độ"
              valueRender={() => (
                <Progress
                  percent={STATUS_PROGRESS[status]}
                  status={STATUS_PROGRESS_STATUS[status]}
                  showInfo
                  size="small"
                />
              )}
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Bắt đầu: {formatDateTime(workOrder.startedAt)} <br />
              Hoàn thành: {formatDateTime(workOrder.completedAt)}
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={24} md={6}>
          <Card size="small" styles={{ body: { padding: 16 } }}>
            <Statistic
              title="Downtime"
              value={workOrder.downtimeMinutes}
              suffix="phút"
              prefix={<FieldTimeOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} md={6}>
          <Card size="small" styles={{ body: { padding: 16 } }}>
            <Statistic
              title="Chi phí vật tư"
              value={formatVND(workOrder.partsCost)}
              suffix="đ"
              prefix={<ArrowDownOutlined style={{ color: "#fa8c16" }} />}
            />
          </Card>
        </Col>
        <Col xs={24} md={6}>
          <Card size="small" styles={{ body: { padding: 16 } }}>
            <Statistic
              title="Tổng chi phí"
              value={formatVND(workOrder.totalCost)}
              suffix="đ"
              valueStyle={{ color: "#cf1322" }}
              prefix={<DollarOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Tabs
        defaultActiveKey="overview"
        items={[
          {
            key: "overview",
            label: "Tổng quan",
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={14}>
                  <Card title="Thông tin lệnh">
                    <Descriptions column={1} bordered size="small">
                      <Descriptions.Item label="Mã">
                        <Typography.Text copyable strong>
                          {workOrder.workOrderCode}
                        </Typography.Text>
                      </Descriptions.Item>
                      <Descriptions.Item label="Loại">
                        <WorkOrderTypeTag type={workOrder.type} />
                      </Descriptions.Item>
                      <Descriptions.Item label="Trạng thái">
                        <WorkOrderStatusTag status={workOrder.status} />
                      </Descriptions.Item>
                      <Descriptions.Item label="Tài sản">
                        {workOrder.asset ? (
                          <Space direction="vertical" size={0}>
                            <Link href={`/console/tai-san/${workOrder.asset.id}`}>
                              <Typography.Text strong>
                                {workOrder.asset.name}
                              </Typography.Text>
                            </Link>
                            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                              <EnvironmentOutlined /> {workOrder.asset.location}
                              {workOrder.asset.equipmentType
                                ? ` · ${workOrder.asset.equipmentType}`
                                : null}
                            </Typography.Text>
                          </Space>
                        ) : (
                          "—"
                        )}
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
                      <Descriptions.Item label="Mô tả ban đầu">
                        <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
                          {workOrder.description || "—"}
                        </Typography.Paragraph>
                      </Descriptions.Item>
                      {workOrder.resolutionSummary ? (
                        <Descriptions.Item label="Kết luận">
                          <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
                            {workOrder.resolutionSummary}
                          </Typography.Paragraph>
                        </Descriptions.Item>
                      ) : null}
                    </Descriptions>
                  </Card>
                </Col>
                <Col xs={24} lg={10}>
                  <Card title="Tài chính & thời gian">
                    <Space direction="vertical" style={{ width: "100%" }} size={16}>
                      <Row gutter={16}>
                        <Col span={12}>
                          <Statistic
                            title="Chi phí nhân công"
                            value={formatVND(workOrder.laborCost)}
                            suffix="đ"
                            prefix={<UserOutlined />}
                          />
                        </Col>
                        <Col span={12}>
                          <Statistic
                            title="Chi phí vật tư"
                            value={formatVND(workOrder.partsCost)}
                            suffix="đ"
                            prefix={<ToolOutlined />}
                          />
                        </Col>
                      </Row>
                      <Divider style={{ margin: "4px 0" }} />
                      <Statistic
                        title="Tổng chi phí"
                        value={formatVND(workOrder.totalCost)}
                        suffix="đ"
                        valueStyle={{ color: "#cf1322", fontSize: 28 }}
                        prefix={<ArrowUpOutlined />}
                      />
                      <Descriptions column={1} size="small">
                        <Descriptions.Item label="Tạo lúc">
                          {formatDateTime(workOrder.createdAt)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Cập nhật">
                          {formatDateTime(workOrder.updatedAt)}
                        </Descriptions.Item>
                      </Descriptions>
                    </Space>
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: "logs",
            label: (
              <Badge
                count={workOrder.logs?.length || 0}
                color="blue"
                offset={[10, 0]}
                size="small"
              >
                Nhật ký sửa chữa
              </Badge>
            ),
            children: (
              <Card
                title="Nhật ký sửa chữa"
                extra={
                  onAddLog ? (
                    <Button type="primary" icon={<HistoryOutlined />} onClick={onAddLog}>
                      Thêm nhật ký
                    </Button>
                  ) : null
                }
              >
                <RepairLogTimeline
                  logs={workOrder.logs || []}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  onUpdate={onUpdateLog}
                  onDelete={onDeleteLog}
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
                Vật tư đã dùng
              </Badge>
            ),
            children: (
              <Card
                title="Vật tư đã sử dụng"
                extra={
                  onIssueParts ? (
                    <Button type="primary" icon={<ToolOutlined />} onClick={onIssueParts}>
                      Xuất vật tư
                    </Button>
                  ) : null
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
                          <Typography.Text strong>Tổng cộng ({records.length} dòng)</Typography.Text>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right">
                          <Typography.Text strong type="danger">
                            {formatVND(partUsageTotal)} đ
                          </Typography.Text>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={2} />
                      </Table.Summary.Row>
                    </Table.Summary>
                  )}
                />

                <Divider style={{ marginTop: 32 }}>
                  Giao dịch kho liên quan
                </Divider>
                <Timeline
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
              <Card title="Lịch sử thao tác hệ thống">
                <AuditTrailList entries={workOrder.auditTrail || []} />
              </Card>
            ),
          },
        ]}
      />
    </Drawer>
  );
}
