"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Card,
  Col,
  Row,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  Avatar,
  Progress,
  Rate,
  Descriptions,
  Button,
  Empty,
} from "antd";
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
  ResponsiveContainer,
} from "recharts";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ToolOutlined,
  UserOutlined,
  ArrowLeftOutlined,
  RiseOutlined,
  FallOutlined,
} from "@ant-design/icons";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { TechnicianPerformance } from "@/lib/cmms-types";
import { AuthUser } from "@/lib/auth/types";

const COLORS = ["#1890ff", "#52c41a", "#faad14", "#f5222d", "#722ed1"];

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

const performanceRating = (onTimeRate: number): number => {
  if (onTimeRate >= 95) return 5;
  if (onTimeRate >= 85) return 4;
  if (onTimeRate >= 70) return 3;
  if (onTimeRate >= 50) return 2;
  return 1;
};

const performanceLabel = (rating: number): string => {
  const labels = ["Kém", "Trung bình", "Khá", "Tốt", "Xuất sắc"];
  return labels[rating - 1] || "N/A";
};

export default function TechnicianPerformancePage() {
  const params = useParams();
  const router = useRouter();
  const technicianId = params.id as string;
  const [performance, setPerformance] = useState<TechnicianPerformance | null>(null);
  const [technician, setTechnician] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token) return;

    Promise.all([
      apiRequest<TechnicianPerformance>(`/reports/technician/${technicianId}/performance`, { token }),
      // Try to get technician info from users list or profile
    ])
      .then(([perfResult]) => {
        setPerformance(perfResult);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load performance data:", err);
        setLoading(false);
      });
  }, [technicianId]);

  if (loading) return <Spin size="large" />;
  if (!performance) return <Empty description="Không tải được dữ liệu hiệu suất" />;

  const { summary, monthlyPerformance, woByType, woByStatus, recentWorkOrders } = performance;
  const rating = performanceRating(summary.onTimeRate);

  const statusData = Object.entries(woByStatus)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name: statusLabels[name] || name,
      value,
      color: statusColors[name],
    }));

  const typeData = [
    { name: "Bảo trì PM", value: woByType.PM, color: "#1890ff" },
    { name: "Sửa chữa CM", value: woByType.CM, color: "#faad14" },
  ].filter(d => d.value > 0);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => router.back()}>
          Quay lại
        </Button>
        <Typography.Title level={2} style={{ margin: 0 }}>
          <UserOutlined /> Hồ sơ kỹ thuật viên
        </Typography.Title>
      </div>

      {/* Technician Info Card */}
      <Card>
        <Row gutter={24}>
          <Col style={{ textAlign: "center" }}>
            <Avatar size={80} icon={<UserOutlined />} />
            <Typography.Title level={4} style={{ marginTop: 12, marginBlockEnd: 4 }}>
              Kỹ thuật viên #{technicianId.slice(0, 8)}
            </Typography.Title>
            <Tag color="blue">Kỹ thuật viên</Tag>
          </Col>
          <Col flex="auto">
            <Descriptions column={{ xs: 1, sm: 2, md: 3 }} bordered size="middle">
              <Descriptions.Item label="Tổng công việc">
                <Statistic value={summary.totalWorkOrders} />
              </Descriptions.Item>
              <Descriptions.Item label="Hoàn thành">
                <Statistic value={summary.completedWorkOrders} valueStyle={{ color: "#52c41a" }} />
              </Descriptions.Item>
              <Descriptions.Item label="Đang xử lý">
                <Statistic value={summary.pendingWorkOrders} valueStyle={{ color: "#faad14" }} />
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian hoàn thành TB">
                <Statistic 
                  value={summary.avgCompletionTime} 
                  suffix="phút"
                  valueStyle={{ color: "#1890ff" }}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Tỷ lệ đúng hạn">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Progress
                    type="circle"
                    percent={summary.onTimeRate}
                    size={50}
                    strokeColor={summary.onTimeRate >= 85 ? "#52c41a" : summary.onTimeRate >= 70 ? "#faad14" : "#f5222d"}
                  />
                  <div>
                    <div style={{ fontWeight: 600 }}>{summary.onTimeRate}%</div>
                    <div style={{ fontSize: 12, color: "#666" }}>Đúng hạn (SLA 48h)</div>
                  </div>
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="Đánh giá hiệu suất">
                <div style={{ textAlign: "center" }}>
                  <Rate disabled defaultValue={rating} character={<CheckCircleOutlined />} />
                  <div style={{ marginTop: 4, fontWeight: 600, color: rating >= 4 ? "#52c41a" : rating >= 3 ? "#faad14" : "#f5222d" }}>
                    {performanceLabel(rating)}
                  </div>
                </div>
              </Descriptions.Item>
            </Descriptions>
          </Col>
        </Row>
      </Card>

      {/* Performance Charts */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Số task hoàn thành theo tháng" bordered={false}>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyPerformance} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => `${value} task`} />
                  <Bar dataKey="completedCount" fill="#52c41a" name="Task hoàn thành" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Thời gian hoàn thành TB theo tháng (phút)" bordered={false}>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyPerformance} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => `${value} phút`} />
                  <Line
                    type="monotone"
                    dataKey="avgCompletionTime"
                    stroke="#1890ff"
                    strokeWidth={2}
                    dot={{ fill: "#1890ff" }}
                    name="Thời gian TB"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card title="Công việc theo trạng thái" bordered={false}>
            <div style={{ height: 250 }}>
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
                    label={({ name, percent }) => `${((percent || 0) * 100).toFixed(0)}%`}
                    labelLine={{ stroke: "#999" }}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value} task`} />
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
        <Col xs={24} lg={8}>
          <Card title="Loại công việc" bordered={false}>
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${((percent || 0) * 100).toFixed(0)}%`}
                    labelLine={{ stroke: "#999" }}
                  >
                    {typeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value} task`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 8, justifyContent: "center" }}>
              {typeData.map((item) => (
                <Tag key={item.name} color={item.color}>
                  {item.name}: {item.value}
                </Tag>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Tỷ lệ đúng hạn theo tháng" bordered={false}>
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyPerformance} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip formatter={(value) => `${value}%`} />
                  <Line
                    type="monotone"
                    dataKey="onTimeRate"
                    stroke="#52c41a"
                    strokeWidth={2}
                    dot={{ fill: "#52c41a" }}
                    name="Tỷ lệ đúng hạn"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* KPI Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Thời gian hoàn thành TB"
              value={summary.avgCompletionTime}
              suffix="phút"
              prefix={<ClockCircleOutlined style={{ color: "#1890ff" }} />}
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Số task hoàn thành"
              value={summary.completedWorkOrders}
              prefix={<CheckCircleOutlined style={{ color: "#52c41a" }} />}
              valueStyle={{ color: "#52c41a" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Tỷ lệ đúng hạn"
              value={summary.onTimeRate}
              suffix="%"
              prefix={summary.onTimeRate >= 85 ? <RiseOutlined /> : <FallOutlined />}
              valueStyle={{ color: summary.onTimeRate >= 85 ? "#52c41a" : summary.onTimeRate >= 70 ? "#faad14" : "#f5222d" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic
              title="Số lỗi phải sửa lại"
              value={summary.reworkCount}
              prefix={<ToolOutlined style={{ color: "#f5222d" }} />}
              valueStyle={{ color: summary.reworkCount > 0 ? "#f5222d" : "#52c41a" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Work Orders */}
      <Card title="Công việc gần đây" bordered={false}>
        {recentWorkOrders.length === 0 ? (
          <Empty description="Chưa có công việc nào" />
        ) : (
          <Table
            rowKey="id"
            dataSource={recentWorkOrders}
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
                    {value === "PM" ? "PM" : "CM"}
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
                title: "Thiết bị",
                dataIndex: "assetName",
                width: 180,
                ellipsis: true,
              },
              {
                title: "Downtime",
                dataIndex: "downtimeMinutes",
                width: 100,
                render: (value: number) => `${value} phút`,
              },
              {
                title: "Ngày tạo",
                dataIndex: "createdAt",
                width: 120,
                render: (value: string) => new Date(value).toLocaleDateString("vi-VN"),
              },
            ]}
          />
        )}
      </Card>
    </div>
  );
}