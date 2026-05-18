"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, Col, Descriptions, Row, Spin, Table, Tag, Typography } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AssetRecord, ScheduleRecord, TicketRecord, WorkOrderRecord } from "@/lib/cmms-types";

export default function ChiTietTaiSanPage() {
  const params = useParams<{ id: string }>();
  const [asset, setAsset] = useState<AssetRecord | null>(null);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token || !params.id) return;
    apiRequest<AssetRecord>(`/assets/${params.id}`, { token }).then(setAsset);
  }, [params.id]);

  if (!asset) return <Spin size="large" />;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Typography.Title level={2}>Chi tiết tài sản</Typography.Title>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={10}>
          <Card title="Thông tin tài sản">
            <Descriptions column={1}>
              <Descriptions.Item label="Mã tài sản">{asset.assetCode}</Descriptions.Item>
              <Descriptions.Item label="Tên thiết bị">{asset.name}</Descriptions.Item>
              <Descriptions.Item label="Serial">{asset.serialNumber || "Không có"}</Descriptions.Item>
              <Descriptions.Item label="Loại">{asset.equipmentType}</Descriptions.Item>
              <Descriptions.Item label="Vị trí">{asset.location}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={asset.status === "ACTIVE" ? "green" : asset.status === "IN_MAINTENANCE" ? "orange" : "default"}>
                  {asset.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Giờ chạy">{asset.runHours}</Descriptions.Item>
              <Descriptions.Item label="Mức độ quan trọng">{asset.criticalityScore}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} xl={14}>
          <Card title="Bảo hành">
            <Table
              rowKey="id"
              pagination={false}
              dataSource={asset.warranties ?? []}
              columns={[
                { title: "Nhà cung cấp", dataIndex: "providerName" },
                { title: "Bắt đầu", dataIndex: "startDate" },
                { title: "Kết thúc", dataIndex: "endDate" },
                { title: "Trạng thái", dataIndex: "status", render: (value: string) => <Tag>{value}</Tag> },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Danh sách sự cố của tài sản">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
          <Link href={`/console/su-co?openCreate=1&assetId=${asset.id}`}>Thêm sự cố cho tài sản này</Link>
        </div>
        <Table<TicketRecord>
          rowKey="id"
          dataSource={asset.tickets ?? []}
          columns={[
            { title: "Mã sự cố", dataIndex: "ticketCode" },
            { title: "Tiêu đề", render: (_, record) => <Link href={`/console/su-co/${record.id}`}>{record.title}</Link> },
            { title: "Ưu tiên", dataIndex: "priority", render: (value: string) => <Tag>{value}</Tag> },
            { title: "Trạng thái", dataIndex: "status", render: (value: string) => <Tag>{value}</Tag> },
            {
              title: "Work Order",
              render: (_, record) => record.workOrder ? <Link href={`/console/cong-viec/${record.workOrder.id}`}>{record.workOrder.workOrderCode}</Link> : "Chưa có",
            },
          ]}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card title="Lệnh công việc liên quan">
            <Table<WorkOrderRecord>
              rowKey="id"
              pagination={false}
              dataSource={asset.workOrders ?? []}
              columns={[
                { title: "Mã", render: (_, record) => <Link href={`/console/cong-viec/${record.id}`}>{record.workOrderCode}</Link> },
                { title: "Tiêu đề", dataIndex: "title" },
                { title: "Loại", dataIndex: "type", render: (value: string) => <Tag>{value}</Tag> },
                { title: "Trạng thái", dataIndex: "status", render: (value: string) => <Tag>{value}</Tag> },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card title="Lịch bảo trì của tài sản">
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
              <Link href={`/console/lich-bao-tri?openCreate=1&assetId=${asset.id}`}>Thêm lịch bảo trì</Link>
            </div>
            <Table<ScheduleRecord>
              rowKey="id"
              pagination={false}
              dataSource={asset.schedules ?? []}
              columns={[
                { title: "Tiêu đề", render: (_, record) => <Link href={`/console/lich-bao-tri/${record.id}`}>{record.title}</Link> },
                { title: "Loại", dataIndex: "scheduleType", render: (value: string) => <Tag>{value}</Tag> },
                { title: "Tần suất", render: (_, record) => `${record.frequencyValue} ${record.frequencyUnit}` },
                { title: "Ngày đến hạn", dataIndex: "nextDueDate" },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
