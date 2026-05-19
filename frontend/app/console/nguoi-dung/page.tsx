"use client";

import { useEffect, useMemo, useState } from "react";
import { App, Button, Card, Form, Input, Modal, Popconfirm, Space, Switch, Table, Tag } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";
import { PaginatedResponse } from "@/lib/cmms-types";
import { SearchSelect } from "@/components/search-select";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";
import Link from "next/link";
import { COLORS } from "@/lib/colors";

export default function NguoiDungPage() {
  const { message } = App.useApp();
  const token = authStorage.getToken();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AuthUser | null>(null);
  const [form] = Form.useForm();
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>();
  const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
  const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);

  const loadData = async () => {
    if (!token) return;
    const result = await apiRequest<PaginatedResponse<AuthUser>>("/users?limit=100", { token });
    setUsers(result.data);
  };

  useEffect(() => {
    if (!token) return;
    apiRequest<PaginatedResponse<AuthUser>>("/users?limit=100", { token }).then((result) => {
      setUsers(result.data);
    });
  }, [token]);

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const searchable = [user.name, user.email, user.phone || "", user.role].join(" ").toLowerCase();
        const normalizedStatus = user.isActive ? "ACTIVE" : "INACTIVE";
        return (
          (!keyword || matchesKeyword(searchable, keyword)) &&
          (!statusFilter || normalizedStatus === statusFilter) &&
          matchesDateRange(user.createdAt, createdRange) &&
          matchesDateRange(user.updatedAt, updatedRange)
        );
      }),
    [users, keyword, statusFilter, createdRange, updatedRange]
  );

  const createUser = async () => {
    if (!token) return;
    const values = await form.validateFields();
    if (editing) {
      const payload = {
        ...values,
        password: values.password || undefined,
      };
      await apiRequest(`/users/${editing.id}`, { method: "PATCH", token, body: payload });
      message.success("Cập nhật người dùng thành công");
    } else {
      await apiRequest("/users", { method: "POST", token, body: values });
      message.success("Tạo người dùng thành công");
    }
    setOpen(false);
    setEditing(null);
    form.resetFields();
    await loadData();
  };

  const deleteUser = async (id: string) => {
    if (!token) return;
    await apiRequest(`/users/${id}`, { method: "DELETE", token });
    message.success("Xóa người dùng thành công");
    await loadData();
  };

  return (
    <Card
      title="Quản lý người dùng và kỹ thuật viên"
      extra={
        <Button
          type="primary"
          onClick={() => {
            setEditing(null);
            form.resetFields();
            form.setFieldsValue({ role: "TECHNICIAN", isActive: true });
            setOpen(true);
          }}
        >
          Thêm người dùng
        </Button>
      }
    >
      <ListFilterToolbar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: "ACTIVE", label: "Hoạt động" },
          { value: "INACTIVE", label: "Ngưng" },
        ]}
        createdRange={createdRange}
        onCreatedRangeChange={setCreatedRange}
        updatedRange={updatedRange}
        onUpdatedRangeChange={setUpdatedRange}
        searchPlaceholder="Tìm theo tên, email, số điện thoại, vai trò"
      />

      <Table
        rowKey="id"
        dataSource={filteredUsers}
        columns={[
          { title: "Họ tên", dataIndex: "name" },
          { title: "Email", dataIndex: "email", render: (value, record) => <Link href={`/console/ho-so/${record.id}`} style={COLORS.light.linkStyle}>{value}</Link> },
          { title: "Vai trò", dataIndex: "role", render: (value: string) => <Tag color={value === "TECHNICIAN" ? "blue" : value === "ADMIN" ? "purple" : "default"}>{value}</Tag> },
          { title: "Số điện thoại", dataIndex: "phone" },
          { title: "Trạng thái", dataIndex: "isActive", render: (value: boolean) => <Tag color={value ? "green" : "red"}>{value ? "Hoạt động" : "Ngưng"}</Tag> },
          {
            title: "Thao tác",
            render: (_, record: AuthUser) => (
              <Space>
                <Button
                  onClick={() => {
                    setEditing(record);
                    form.setFieldsValue({
                      name: record.name,
                      email: record.email,
                      role: record.role,
                      phone: record.phone,
                      isActive: record.isActive,
                    });
                    setOpen(true);
                  }}
                >
                  Sửa
                </Button>
                <Popconfirm title="Xóa người dùng này?" onConfirm={() => void deleteUser(record.id)}>
                  <Button danger>Xóa</Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        title={editing ? "Cập nhật người dùng" : "Tạo người dùng"}
        onCancel={() => {
          setOpen(false);
          setEditing(null);
        }}
        onOk={() => void createUser()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Họ tên" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item
            name="password"
            label={editing ? "Mật khẩu mới" : "Mật khẩu"}
            rules={editing ? [] : [{ required: true }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item name="role" label="Vai trò" rules={[{ required: true }]}>
            <SearchSelect options={[
              { value: "ADMIN", label: "Quản trị viên" },
              { value: "TECHNICIAN", label: "Kỹ thuật viên" },
              { value: "USER", label: "Người dùng" },
            ]} />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại"><Input /></Form.Item>
          <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
