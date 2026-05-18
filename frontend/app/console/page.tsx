"use client";

import { useEffect, useState } from "react";
import { Card, Col, Row, Spin, Statistic, Table, Tag, Typography, Progress, Avatar } from "antd";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  ToolOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  DollarCircleOutlined,
  CheckCircleOutlined,
  LineChartOutlined,
} from "@ant-design/icons";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { OperationalSummary, DashboardMetrics, WorkOrderRecord } from "@/lib/cmms-types";

const COLORS = ["#1890ff", "#52c41a", "#faad14", "#f5222d", "#722ed1", "#13c2c2", "#eb2f96", "#fa541c"];

const statusColors: Record<string, string> = {
  OPEN: "#1890ff",
  IN_PROGRESS: "#faad14",
  COMPLETED: "#52c41a",
  CLOSED: "#8c8c8c",
  CANCELLED: "#ff4d4f",
};

const statusLabels: Record<string, string> = {
  OPEN: "Mở",
  IN_PROGRESS: "Đang làm",
  COMPLETED: "Hoàn thành",
  CLOSED: "Đóng",
  CANCELLED: "Hủy",
};

export default function ConsoleDashboardPage() {
  const [summary, setSummary] = useState<OperationalSummary | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token) return;

    Promise.all([
      apiRequest<OperationalSummary>("/reports/operational-summary", { token }),
      apiRequest<DashboardMetrics>("/reports/dashboard-metrics", { token }),
      apiRequest<{ data: WorkOrderRecord[] }>("/work-orders?limit=10", { token }),
    ])
      .then(([summaryResult, metricsResult, workOrderResult]) => {
        setSummary(summaryResult);
        setMetrics(metricsResult);
        setWorkOrders(workOrderResult.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load dashboard data:", err);
        setLoading(false);
      });
  }, []);

  if (loading) return <Spin size="large" />;
  if (!summary || !metrics)
    return <Typography.Text>Không tải được dữ liệu tổng quan.</Typography.Text>;

  const statusData = Object.entries(metrics.workOrdersByStatus)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name: statusLabels[name] || name,
      value,
      color: statusColors[name],
    }));

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Typography.Title level={2}>
        <LineChartOutlined /> Tổng quan hệ thống
      </Typography.Title>

      {/* KPI Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Tổng Work Orders"
              value={metrics.kpi.totalWorkOrders}
              prefix={<ToolOutlined style={{ color: "#1890ff" }} />}
              valueStyle={{ color: "#1890ff" }}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
              Hoàn thành: {metrics.kpi.completedWorkOrders}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Downtime (phút)"
              value={Math.round(metrics.kpi.totalDowntime)}
              prefix={<ClockCircleOutlined style={{ color: "#faad14" }} />}
              valueStyle={{ color: "#faad14" }}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
              MTTR: {metrics.kpi.mttr.toFixed(1)} phút
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Chi phí bảo trì"
              value={metrics.kpi.totalCost}
              precision={0}
              prefix="₫"
              suffix=""
              valueStyle={{ color: "#52c41a" }}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
              6 tháng gần nhất
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="MTBF"
              value={metrics.kpi.mtbf}
              precision={1}
              suffix="giờ"
              prefix={<CheckCircleOutlined style={{ color: "#722ed1" }} />}
              valueStyle={{ color: "#722ed1" }}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
              Mean Time Between Failures
            </div>
          </Card>
        </Col>
      </Row>

      {/* Charts Row 1 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Downtime theo thời gian (phút)" bordered={false}>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={metrics.downtimeTrend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => `${value} phút`} />
                  <Line
                    type="monotone"
                    dataKey="downtime"
                    stroke="#faad14"
                    strokeWidth={2}
                    dot={{ fill: "#faad14", strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    name="Downtime"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Chi phí bảo trì theo tháng (₫)" bordered={false}>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.costTrend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => `${Number(value).toLocaleString()} ₫`} />
                  <Bar dataKey="cost" fill="#52c41a" name="Chi phí" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Charts Row 2 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card title="Work Orders theo trạng thái" bordered={false}>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                    labelLine={{ stroke: "#999", strokeWidth: 1 }}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value} công việc`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8, justifyContent: "center" }}>
              {statusData.map((item) => (
                <Tag key={item.name} color={item.color}>
                  {item.name}: {item.value}
                </Tag>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card title="Top thiết bị hay hỏng" bordered={false}>
            <div style={{ maxHeight: 300, overflowY: "auto" }}>
              {metrics.topFailingAssets.length === 0 ? (
                <Typography.Text type="secondary" style={{ padding: 24, display: "block", textAlign: "center" }}>
                  Không có dữ liệu
                </Typography.Text>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {metrics.topFailingAssets.map((asset, index) => (
                    <div
                      key={asset.assetId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "8px 12px",
                        background: "#fafafa",
                        borderRadius: 8,
                      }}
                    >
                      <Avatar
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                          flexShrink: 0,
                        }}
                        size={40}
                      >
                        {index + 1}
                      </Avatar>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, marginBottom: 2 }}>
                          {asset.assetName}
                        </div>
                        <div style={{ fontSize: 12, color: "#666" }}>
                          Mã: {asset.assetCode} • Số lần hỏng:{" "}
                          <span style={{ color: "#f5222d", fontWeight: 600 }}>{asset.count}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: "right", minWidth: 100 }}>
                        <div style={{ fontSize: 12, color: "#666" }}>Downtime</div>
                        <div style={{ fontWeight: 600, color: "#faad14" }}>
                          {asset.totalDowntime} phút
                        </div>
                        <div style={{ fontSize: 12, color: "#666" }}>Chi phí</div>
                        <div style={{ fontWeight: 600, color: "#52c41a" }}>
                          {asset.totalCost.toLocaleString()} ₫
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Monthly MTTR Trend */}
      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card title="MTTR theo tháng (phút)" bordered={false}>
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={metrics.monthlyData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => `${value} phút`} />
                  <Line
                    type="monotone"
                    dataKey="mttr"
                    stroke="#722ed1"
                    strokeWidth={2}
                    dot={{ fill: "#722ed1", strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    name="MTTR"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Recent Work Orders Table */}
      <Card title="Lệnh công việc gần đây" bordered={false}>
        <Table
          rowKey="id"
          dataSource={workOrders}
          pagination={false}
          scroll={{ x: 600 }}
          columns={[
            { title: "Mã", dataIndex: "workOrderCode", width: 120 },
            { title: "Tiêu đề", dataIndex: "title", ellipsis: true },
            {
              title: "Loại",
              dataIndex: "type",
              width: 100,
              render: (value: string) => (
                <Tag color={value === "PM" ? "blue" : "orange"}>
                  {value === "PM" ? "Bảo trì PM" : "Sửa chữa CM"}
                </Tag>
              ),
            },
            {
              title: "Trạng thái",
              dataIndex: "status",
              width: 120,
              render: (value: string) => (
                <Tag color={statusColors[value]}>{statusLabels[value] || value}</Tag>
              ),
            },
            {
              title: "Downtime",
              dataIndex: "downtimeMinutes",
              width: 100,
              render: (value: number) => `${value} phút`,
            },
            {
              title: "Tổng chi phí",
              dataIndex: "totalCost",
              width: 120,
              render: (value: string) => `${Number(value).toLocaleString()} ₫`,
            },
          ]}
        />
      </Card>
    </div>
  );
}