"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, Descriptions, Spin, Table, Tag, Typography } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { ScheduleRecord, WorkOrderRecord } from "@/lib/cmms-types";

export default function ChiTietLichBaoTriPage() {
  const params = useParams<{ id: string }>();
  const [schedule, setSchedule] = useState<ScheduleRecord | null>(null);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token || !params.id) return;
    apiRequest<ScheduleRecord>(`/schedules/${params.id}`, { token }).then(setSchedule);
  }, [params.id]);

  if (!schedule) return <Spin size="large" />;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Typography.Title level={2}>Chi tiết lịch bảo trì</Typography.Title>
      <Card title="Thông tin lịch">
        <Descriptions column={1}>
          <Descriptions.Item label="Tiêu đề">{schedule.title}</Descriptions.Item>
          <Descriptions.Item label="Tài sản">
            {schedule.asset ? <Link href={`/console/tai-san/${schedule.asset.id}`}>{schedule.asset.name}</Link> : schedule.assetId}
          </Descriptions.Item>
          <Descriptions.Item label="Loại lịch"><Tag>{schedule.scheduleType}</Tag></Descriptions.Item>
          <Descriptions.Item label="Tần suất">{schedule.frequencyValue} {schedule.frequencyUnit}</Descriptions.Item>
          <Descriptions.Item label="Ngày đến hạn">{schedule.nextDueDate || "Chưa có"}</Descriptions.Item>
          <Descriptions.Item label="Tự sinh lệnh công việc">{schedule.autoGenerateWorkOrder ? "Có" : "Không"}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Work Order đã sinh từ lịch này">
        <Table<WorkOrderRecord>
          rowKey="id"
          pagination={false}
          dataSource={schedule.workOrders ?? []}
          columns={[
            { title: "Mã", render: (_, record) => <Link href={`/console/cong-viec/${record.id}`}>{record.workOrderCode}</Link> },
            { title: "Tiêu đề", dataIndex: "title" },
            { title: "Trạng thái", dataIndex: "status", render: (value: string) => <Tag>{value}</Tag> },
            { title: "Loại", dataIndex: "type", render: (value: string) => <Tag>{value}</Tag> },
          ]}
        />
      </Card>
    </div>
  );
}
