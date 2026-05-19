"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { App, Button, Card, Form, Input, Modal, Select, Space, Table, Tag } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AssetRecord, PaginatedResponse, TicketRecord } from "@/lib/cmms-types";
import { AuthUser } from "@/lib/auth/types";
import { SearchSelect } from "@/components/search-select";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";

export default function SuCoPage() {
  const { message } = App.useApp();
  const token = authStorage.getToken();
  const searchParams = useSearchParams();
  const initialOpenCreate = searchParams.get("openCreate") === "1";
  const initialAssetId = searchParams.get("assetId") || undefined;
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [openCreate, setOpenCreate] = useState(initialOpenCreate);
  const [openAssign, setOpenAssign] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketRecord | null>(null);
  const [createForm] = Form.useForm();
  const [assignForm] = Form.useForm();
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>();
  const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
  const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);

  const isAdmin = currentUser?.role === "ADMIN";

  const loadData = useCallback(async () => {
    if (!token) return;
    const [profileResult, ticketResult, assetResult] = await Promise.all([
      apiRequest<AuthUser>("/profile", { token }),
      apiRequest<PaginatedResponse<TicketRecord>>("/tickets?limit=100", { token }),
      apiRequest<PaginatedResponse<AssetRecord>>("/assets?limit=100", { token }),
    ]);
    setCurrentUser(profileResult);
    setTickets(ticketResult.data);
    setAssets(assetResult.data);

    if (profileResult.role === "ADMIN") {
      const userResult = await apiRequest<PaginatedResponse<AuthUser>>("/users?limit=100", { token });
      setUsers(userResult.data);
    } else {
      setUsers([]);
    }
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData();
  }, [loadData]);

  const filteredTickets = useMemo(
    () =>
      tickets.filter((ticket) => {
        const searchable = [ticket.ticketCode, ticket.title, ticket.description, ticket.asset?.name || ""]
          .join(" ")
          .toLowerCase();

        return (
          (!keyword || matchesKeyword(searchable, keyword)) &&
          (!statusFilter || ticket.status === statusFilter) &&
          matchesDateRange(ticket.createdAt, createdRange) &&
          matchesDateRange(ticket.updatedAt, updatedRange)
        );
      }),
    [tickets, keyword, statusFilter, createdRange, updatedRange]
  );

  const createTicket = async () => {
    if (!token) return;
    const values = await createForm.validateFields();
    await apiRequest("/tickets", { method: "POST", token, body: values });
    message.success("Tạo yêu cầu sự cố thành công");
    setOpenCreate(false);
    createForm.resetFields();
    await loadData();
  };

  const assignTicket = async () => {
    if (!token || !selectedTicket || !isAdmin) return;
    const values = await assignForm.validateFields();
    await apiRequest(`/tickets/${selectedTicket.id}/assign`, {
      method: "PATCH",
      token,
      body: values,
    });
    message.success("Phân công kỹ thuật viên thành công");
    setOpenAssign(false);
    setSelectedTicket(null);
    assignForm.resetFields();
    await loadData();
  };

  const createWorkOrder = async (ticket: TicketRecord) => {
    if (!token || !isAdmin) return;
    const result = await apiRequest<{ message?: string; existed?: boolean; workOrder?: { id: string }; id?: string }>(
      `/tickets/${ticket.id}/work-order`,
      { method: "POST", token, body: {} }
    );

    const workOrderId = result.workOrder?.id || result.id;
    if (result.existed && workOrderId) {
      message.info("Sự cố này đã có lệnh công việc, đang mở trang chi tiết");
      window.location.href = `/console/cong-viec/${workOrderId}`;
      return;
    }

    if (workOrderId) {
      message.success("Đã tạo lệnh công việc từ sự cố");
      window.location.href = `/console/cong-viec/${workOrderId}`;
      return;
    }

    await loadData();
  };

  return (
    <Card
      title="Quản lý sự cố"
      extra={
        <Button type="primary" onClick={() => setOpenCreate(true)}>
          Tạo yêu cầu sự cố
        </Button>
      }
    >
      <ListFilterToolbar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: "OPEN", label: "OPEN" },
          { value: "ASSIGNED", label: "ASSIGNED" },
          { value: "IN_PROGRESS", label: "IN_PROGRESS" },
          { value: "RESOLVED", label: "RESOLVED" },
          { value: "CLOSED", label: "CLOSED" },
        ]}
        createdRange={createdRange}
        onCreatedRangeChange={setCreatedRange}
        updatedRange={updatedRange}
        onUpdatedRangeChange={setUpdatedRange}
        searchPlaceholder="Tìm theo mã sự cố, tiêu đề, mô tả, tài sản"
      />

      <Table<TicketRecord>
        rowKey="id"
        dataSource={filteredTickets}
        columns={[
          { title: "Mã", dataIndex: "ticketCode" },
          { title: "Tiêu đề", dataIndex: "title" },
          {
            title: "Tài sản",
            render: (_, record) =>
              record.asset ? <Link href={`/console/tai-san/${record.asset.id}`}>{record.asset.name}</Link> : record.assetId,
          },
          {
            title: "Ưu tiên",
            dataIndex: "priority",
            render: (value: string) => <Tag color={value === "CRITICAL" ? "red" : value === "HIGH" ? "orange" : "blue"}>{value}</Tag>,
          },
          { title: "Trạng thái", dataIndex: "status", render: (value: string) => <Tag>{value}</Tag> },
          { title: "Người báo", render: (_, record) => record.requester?.name ?? record.requesterId },
          {
            title: "Thao tác",
            render: (_, record) => (
              <Space>
                <Button>
                  <Link href={`/console/su-co/${record.id}`}>Chi tiết</Link>
                </Button>
                {isAdmin ? (
                  <>
                    <Button
                      onClick={() => {
                        setSelectedTicket(record);
                        setOpenAssign(true);
                      }}
                    >
                      Phân công
                    </Button>
                    <Button type="primary" onClick={() => void createWorkOrder(record)}>
                      Tạo Work Order
                    </Button>
                  </>
                ) : null}
              </Space>
            ),
          },
        ]}
      />

      <Modal open={openCreate} title="Tạo yêu cầu sự cố" onCancel={() => setOpenCreate(false)} onOk={() => void createTicket()} destroyOnHidden>
        <Form form={createForm} layout="vertical" initialValues={{ assetId: initialAssetId }}>
          <Form.Item name="assetId" label="Tài sản" rules={[{ required: true }]}>
            <SearchSelect options={assets.map((item) => ({ value: item.id, label: `${item.assetCode} - ${item.name}` }))} />
          </Form.Item>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả sự cố" rules={[{ required: true }]}>
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item name="priority" label="Mức độ ưu tiên" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "LOW", label: "Thấp" },
                { value: "MEDIUM", label: "Trung bình" },
                { value: "HIGH", label: "Cao" },
                { value: "CRITICAL", label: "Khẩn cấp" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={openAssign} title="Phân công kỹ thuật viên" onCancel={() => setOpenAssign(false)} onOk={() => void assignTicket()} destroyOnHidden>
        <Form form={assignForm} layout="vertical">
          <Form.Item name="assignedTechnicianId" label="Kỹ thuật viên" rules={[{ required: true }]}>
            <SearchSelect
              options={users
                .filter((item) => item.role === "TECHNICIAN")
                .map((item) => ({ value: item.id, label: `${item.name} - ${item.email}` }))}
              placeholder="Nhập tên hoặc email kỹ thuật viên"
            />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
