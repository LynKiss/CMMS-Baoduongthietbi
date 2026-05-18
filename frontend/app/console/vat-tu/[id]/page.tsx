"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Alert,
  App,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Row,
  Space,
  Spin,
  Statistic,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tooltip,
  Typography,
} from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  HistoryOutlined,
  PlusOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import dayjs from "dayjs";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { PartRecord } from "@/lib/cmms-types";

const formatVND = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0));

const formatDateTime = (value?: string | null) =>
  value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

export default function ChiTietVatTuPage() {
  const params = useParams<{ id: string }>();
  const { message } = App.useApp();
  const [part, setPart] = useState<PartRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receiveForm] = Form.useForm();

  const load = async () => {
    const token = authStorage.getToken();
    if (!token || !params.id) return;
    setLoading(true);
    try {
      const data = await apiRequest<PartRecord>(`/parts/${params.id}`, { token });
      setPart(data);
    } catch (err) {
      message.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const submitReceive = async () => {
    const token = authStorage.getToken();
    if (!token || !part) return;
    const values = await receiveForm.validateFields();
    await apiRequest(`/parts/${part.id}/receive`, {
      method: "POST",
      token,
      body: values,
    });
    message.success("Đã nhập kho");
    setReceiveOpen(false);
    receiveForm.resetFields();
    await load();
  };

  // Monthly aggregation chart data: based on transactions
  const chartData = useMemo(() => {
    if (!part?.transactions) return [];
    const buckets = new Map<string, { month: string; in: number; out: number }>();
    part.transactions.forEach((tx) => {
      const month = dayjs(tx.transactedAt).format("YYYY-MM");
      const entry = buckets.get(month) || { month, in: 0, out: 0 };
      const qty = Math.abs(tx.quantity);
      if (tx.type === "RECEIPT") entry.in += qty;
      else entry.out += qty;
      buckets.set(month, entry);
    });
    return Array.from(buckets.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
  }, [part]);

  if (loading || !part) {
    return (
      <Flex justify="center" style={{ padding: 64 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  const reorderRatio = part.reorderPoint > 0 ? Math.round((part.stockOnHand / part.reorderPoint) * 100) : 100;
  const isLowStock = part.stockOnHand <= part.reorderPoint;
  const stockValue = Number(part.averageUnitCost || 0) * part.stockOnHand;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Breadcrumb
        items={[
          { title: <Link href="/console">Tổng quan</Link> },
          { title: <Link href="/console/vat-tu">Vật tư</Link> },
          { title: part.partCode },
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
          <Space direction="vertical" size={6}>
            <Space>
              <Tag color="processing" style={{ fontFamily: "var(--font-mono)" }}>
                {part.partCode}
              </Tag>
              <Tag color={part.isActive ? "green" : "red"} icon={<CheckCircleOutlined />}>
                {part.isActive ? "Đang dùng" : "Ngưng"}
              </Tag>
              <Tag>{part.unit}</Tag>
              {part.location ? (
                <Tag icon={<EnvironmentOutlined />}>{part.location}</Tag>
              ) : null}
            </Space>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {part.name}
            </Typography.Title>
          </Space>
          <Space wrap>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setReceiveOpen(true)}>
              Nhập kho
            </Button>
          </Space>
        </Flex>
      </Card>

      {isLowStock ? (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          message="Tồn kho thấp"
          description={`Tồn (${part.stockOnHand}) đã chạm hoặc thấp hơn điểm đặt hàng (${part.reorderPoint}). Cần cân nhắc nhập thêm.`}
        />
      ) : null}

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Tồn kho"
              value={part.stockOnHand}
              suffix={part.unit}
              valueStyle={{ color: isLowStock ? "#cf1322" : "#52c41a" }}
            />
            <Tooltip title={`So với điểm đặt hàng (${part.reorderPoint})`}>
              <Progress
                percent={Math.min(reorderRatio, 200)}
                size="small"
                status={isLowStock ? "exception" : "success"}
              />
            </Tooltip>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Điểm đặt hàng"
              value={part.reorderPoint}
              suffix={part.unit}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Giá trung bình"
              value={formatVND(part.averageUnitCost)}
              suffix="đ"
              prefix={<DollarOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Giá trị tồn kho"
              value={formatVND(stockValue)}
              suffix="đ"
              valueStyle={{ color: "#cf1322" }}
            />
          </Card>
        </Col>
      </Row>

      <Tabs
        type="card"
        items={[
          {
            key: "overview",
            label: "Tổng quan",
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={14}>
                  <Card title="Biến động nhập / xuất 12 tháng gần nhất">
                    {chartData.length === 0 ? (
                      <Empty description="Chưa có giao dịch" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    ) : (
                      <div style={{ width: "100%", height: 280 }}>
                        <ResponsiveContainer>
                          <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <RechartsTooltip />
                            <Legend />
                            <Bar dataKey="in" name="Nhập" fill="#52c41a" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="out" name="Xuất" fill="#fa541c" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </Card>
                </Col>
                <Col xs={24} lg={10}>
                  <Card title="Thông tin chi tiết">
                    <Descriptions column={1} size="small" bordered>
                      <Descriptions.Item label="Mã">
                        <Typography.Text copyable>{part.partCode}</Typography.Text>
                      </Descriptions.Item>
                      <Descriptions.Item label="Tên">{part.name}</Descriptions.Item>
                      <Descriptions.Item label="Đơn vị">{part.unit}</Descriptions.Item>
                      <Descriptions.Item label="Vị trí kho">
                        {part.location || "—"}
                      </Descriptions.Item>
                      <Descriptions.Item label="Tạo lúc">
                        {formatDateTime(part.createdAt)}
                      </Descriptions.Item>
                      <Descriptions.Item label="Cập nhật">
                        {formatDateTime(part.updatedAt)}
                      </Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: "transactions",
            label: (
              <Badge
                count={part.transactions?.length || 0}
                color="blue"
                offset={[10, 0]}
                size="small"
              >
                Giao dịch kho
              </Badge>
            ),
            children: (
              <Card title="Lịch sử nhập / xuất">
                {(part.transactions || []).length === 0 ? (
                  <Empty description="Chưa có giao dịch nào" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                ) : (
                  <Timeline
                    mode="left"
                    items={(part.transactions || [])
                      .slice()
                      .sort(
                        (a, b) =>
                          new Date(b.transactedAt).getTime() - new Date(a.transactedAt).getTime()
                      )
                      .map((tx) => ({
                        key: tx.id,
                        color: tx.type === "RECEIPT" ? "green" : "red",
                        dot:
                          tx.type === "RECEIPT" ? (
                            <ArrowDownOutlined style={{ color: "#52c41a" }} />
                          ) : (
                            <ArrowUpOutlined style={{ color: "#fa541c" }} />
                          ),
                        label: (
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {formatDateTime(tx.transactedAt)}
                          </Typography.Text>
                        ),
                        children: (
                          <div
                            style={{
                              borderRadius: 12,
                              border: "1px solid var(--color-border, #f0f0f0)",
                              padding: 12,
                              background: "var(--color-surface, #fff)",
                              boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                            }}
                          >
                            <Space wrap>
                              <Tag color={tx.type === "RECEIPT" ? "green" : "red"}>
                                {tx.type === "RECEIPT"
                                  ? `Nhập +${Math.abs(tx.quantity)}`
                                  : `Xuất -${Math.abs(tx.quantity)}`}
                              </Tag>
                              {tx.unitCost ? (
                                <Typography.Text>
                                  Đơn giá:{" "}
                                  <strong>{formatVND(tx.unitCost)} đ</strong>
                                </Typography.Text>
                              ) : null}
                              {tx.workOrder ? (
                                <Tag color="blue">
                                  <Link href={`/console/cong-viec/${tx.workOrder.id}`}>
                                    {tx.workOrder.workOrderCode}
                                  </Link>
                                </Tag>
                              ) : null}
                            </Space>
                            {tx.remarks ? (
                              <Typography.Paragraph
                                type="secondary"
                                style={{ marginTop: 6, marginBottom: 0 }}
                              >
                                {tx.remarks}
                              </Typography.Paragraph>
                            ) : null}
                          </div>
                        ),
                      }))}
                  />
                )}
              </Card>
            ),
          },
          {
            key: "usages",
            label: (
              <Badge
                count={part.usages?.length || 0}
                color="orange"
                offset={[10, 0]}
                size="small"
              >
                Đã dùng trong sửa chữa
              </Badge>
            ),
            children: (
              <Card title="Sử dụng trong các lệnh công việc">
                <Table
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                  dataSource={part.usages || []}
                  locale={{ emptyText: <Empty description="Chưa có" /> }}
                  columns={[
                    {
                      title: "Lệnh công việc",
                      render: (_v, record) =>
                        record.workOrder ? (
                          <Link href={`/console/cong-viec/${record.workOrder.id}`}>
                            <Tag color="processing" style={{ fontFamily: "var(--font-mono)" }}>
                              {record.workOrder.workOrderCode}
                            </Tag>
                            <Typography.Text>{record.workOrder.title}</Typography.Text>
                          </Link>
                        ) : (
                          "—"
                        ),
                    },
                    {
                      title: "Số lượng",
                      dataIndex: "quantity",
                      align: "right",
                      width: 110,
                    },
                    {
                      title: "Tổng chi phí",
                      dataIndex: "totalCost",
                      align: "right",
                      render: (v) => (
                        <Typography.Text strong>{formatVND(v)} đ</Typography.Text>
                      ),
                    },
                    { title: "Ghi chú", dataIndex: "notes" },
                  ]}
                />
              </Card>
            ),
          },
        ]}
      />

      <Modal
        open={receiveOpen}
        title={
          <Space>
            <HistoryOutlined />
            Nhập kho vật tư
            <Tag color="processing">{part.partCode}</Tag>
          </Space>
        }
        onCancel={() => setReceiveOpen(false)}
        onOk={() => void submitReceive()}
        okText="Nhập kho"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={receiveForm} layout="vertical">
          <Form.Item name="quantity" label="Số lượng nhập" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="unitCost" label="Đơn giá (VND)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="remarks" label="Ghi chú">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
