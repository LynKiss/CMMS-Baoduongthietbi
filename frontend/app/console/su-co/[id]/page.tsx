"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, Descriptions, Spin, Table, Tag, Typography } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { TicketRecord } from "@/lib/cmms-types";
import { AuthUser } from "@/lib/auth/types";
import { COLORS } from "@/lib/colors";
import { TicketComments } from "@/components/console/ticket-comments";

export default function ChiTietSuCoPage() {
  const params = useParams<{ id: string }>();
  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token || !params.id) return;
    
    // Fetch ticket details
    apiRequest<TicketRecord>(`/tickets/${params.id}`, { token }).then(setTicket);
    
    // Fetch current user
    apiRequest<AuthUser>("/profile", { token }).then(setCurrentUser);
  }, [params.id]);

  if (!ticket) return <Spin size="large" />;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Typography.Title level={2}>Chi tiết sự cố</Typography.Title>

      <Card title="Thông tin sự cố">
        <Descriptions column={1}>
          <Descriptions.Item label="Mã sự cố">{ticket.ticketCode}</Descriptions.Item>
          <Descriptions.Item label="Tiêu đề">{ticket.title}</Descriptions.Item>
          <Descriptions.Item label="Mô tả">{ticket.description}</Descriptions.Item>
          <Descriptions.Item label="Ưu tiên"><Tag>{ticket.priority}</Tag></Descriptions.Item>
          <Descriptions.Item label="Trạng thái"><Tag>{ticket.status}</Tag></Descriptions.Item>
          <Descriptions.Item label="Tài sản">
            {ticket.asset ? <Link style={COLORS.light.linkStyle} href={`/console/tai-san/${ticket.asset.id}`}>{ticket.asset.name}</Link> : ticket.assetId}
          </Descriptions.Item>
          <Descriptions.Item label="Người báo">{ticket.requester?.name ?? ticket.requesterId}</Descriptions.Item>
          <Descriptions.Item label="Kỹ thuật viên">{ticket.assignedTechnician?.name ?? "Chưa phân công"}</Descriptions.Item>
          <Descriptions.Item label="Work Order">
            {ticket.workOrder ? (
              <Link href={`/console/cong-viec/${ticket.workOrder.id}`}>{ticket.workOrder.workOrderCode}</Link>
            ) : (
              <Link href="/console/su-co" style={COLORS.light.linkStyle}>Tạo từ trang quản lý sự cố</Link>
            )}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {ticket.workOrder ? (
        <Card title="Nhật ký từ lệnh công việc liên quan">
          <Table
            rowKey="id"
            pagination={false}
            dataSource={ticket.workOrder.logs ?? []}
            columns={[
              { title: "Thời gian", dataIndex: "loggedAt" },
              { title: "Nội dung", dataIndex: "description" },
            ]}
          />
        </Card>
      ) : null}

      {/* Comments Section */}
      <Card>
        <TicketComments ticketId={params.id} currentUser={currentUser} />
      </Card>
    </div>
  );
}
