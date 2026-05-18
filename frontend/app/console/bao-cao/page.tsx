"use client";

import { useEffect, useState } from "react";
import { Card, Col, Descriptions, Row, Spin, Statistic, Typography } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { OperationalSummary } from "@/lib/cmms-types";

export default function BaoCaoPage() {
  const [summary, setSummary] = useState<OperationalSummary | null>(null);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token) return;
    apiRequest<OperationalSummary>("/reports/operational-summary", { token }).then(setSummary);
  }, []);

  if (!summary) return <Spin size="large" />;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Typography.Title level={2}>Báo cáo vận hành</Typography.Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}><Card><Statistic title="Tổng tài sản" value={summary.assetCount} /></Card></Col>
        <Col xs={24} md={12} xl={6}><Card><Statistic title="Sự cố đang mở" value={summary.openTickets} /></Card></Col>
        <Col xs={24} md={12} xl={6}><Card><Statistic title="MTTR" value={summary.mttrMinutes} precision={2} suffix="phút" /></Card></Col>
        <Col xs={24} md={12} xl={6}><Card><Statistic title="MTBF" value={summary.mtbfHours} precision={2} suffix="giờ" /></Card></Col>
      </Row>
      <Card title="Tóm tắt chỉ số">
        <Descriptions column={1}>
          <Descriptions.Item label="Tổng downtime">{summary.totalDowntimeMinutes} phút</Descriptions.Item>
          <Descriptions.Item label="Tổng chi phí sửa chữa">{summary.totalRepairCost}</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}
