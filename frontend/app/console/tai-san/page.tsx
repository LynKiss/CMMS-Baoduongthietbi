"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AssetRecord, PaginatedResponse } from "@/lib/cmms-types";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";
import { COLORS } from "@/lib/colors";

type AssetFormValues = {
  assetCode: string;
  name: string;
  serialNumber?: string;
  equipmentType: string;
  location: string;
  installedAt: string;
  status: AssetRecord["status"];
  runHours: number;
  criticalityScore: number;
};

export default function TaiSanPage() {
  const { message } = App.useApp();
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>();
  const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
  const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AssetRecord | null>(null);
  const [form] = Form.useForm<AssetFormValues>();

  const token = authStorage.getToken();

  const loadAssets = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const result = await apiRequest<PaginatedResponse<AssetRecord>>("/assets?limit=100", { token });
      setAssets(result.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiRequest<PaginatedResponse<AssetRecord>>("/assets?limit=100", { token })
      .then((result) => {
        setAssets(result.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  const filteredAssets = useMemo(
    () =>
      assets.filter((asset) => {
        const searchable = [asset.assetCode, asset.name, asset.serialNumber || "", asset.equipmentType, asset.location]
          .join(" ")
          .toLowerCase();

        return (
          (!keyword || matchesKeyword(searchable, keyword)) &&
          (!statusFilter || asset.status === statusFilter) &&
          matchesDateRange(asset.createdAt, createdRange) &&
          matchesDateRange(asset.updatedAt, updatedRange)
        );
      }),
    [assets, keyword, statusFilter, createdRange, updatedRange]
  );

  const handleSubmit = async () => {
    if (!token) return;
    const values = await form.validateFields();
    const payload = {
      ...values,
      serialNumber: values.serialNumber || null,
    };

    if (editing) {
      await apiRequest(`/assets/${editing.id}`, { method: "PATCH", token, body: payload });
      message.success("Cập nhật tài sản thành công");
    } else {
      await apiRequest("/assets", { method: "POST", token, body: payload });
      message.success("Tạo tài sản thành công");
    }

    setOpen(false);
    setEditing(null);
    form.resetFields();
    await loadAssets();
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    await apiRequest(`/assets/${id}`, { method: "DELETE", token });
    message.success("Xóa tài sản thành công");
    await loadAssets();
  };

  return (
    <Card
      title="Quản lý tài sản"
      extra={
        <Button
          type="primary"
          onClick={() => {
            setEditing(null);
            form.resetFields();
            form.setFieldsValue({ status: "ACTIVE", runHours: 0, criticalityScore: 1 });
            setOpen(true);
          }}
        >
          Thêm tài sản
        </Button>
      }
    >
      <ListFilterToolbar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: "ACTIVE", label: "Đang hoạt động" },
          { value: "IN_MAINTENANCE", label: "Đang bảo trì" },
          { value: "INACTIVE", label: "Ngưng sử dụng" },
        ]}
        createdRange={createdRange}
        onCreatedRangeChange={setCreatedRange}
        updatedRange={updatedRange}
        onUpdatedRangeChange={setUpdatedRange}
        searchPlaceholder="Tìm theo mã, tên, serial, loại, vị trí"
      />

      <Table
        rowKey="id"
        loading={loading}
        dataSource={filteredAssets}
        columns={[
          { title: "Mã tài sản", dataIndex: "assetCode", render: (value, record) => <Link style={COLORS.light.linkStyle} href={`/console/tai-san/${record.id}`}>{value}</Link> },
          { title: "Tên thiết bị", dataIndex: "name" },
          { title: "Loại", dataIndex: "equipmentType" },
          { title: "Vị trí", dataIndex: "location" },
          {
            title: "Trạng thái",
            dataIndex: "status",
            render: (value: string) => <Tag color={value === "ACTIVE" ? "green" : value === "IN_MAINTENANCE" ? "orange" : "default"}>{value}</Tag>,
          },
          { title: "Giờ chạy", dataIndex: "runHours" },
          {
            title: "Thao tác",
            render: (_, record: AssetRecord) => (
              <Space>
                <Button>
                  <Link href={`/console/tai-san/${record.id}`}>Chi tiết</Link>
                </Button>
                <Button
                  onClick={() => {
                    setEditing(record);
                    form.setFieldsValue({
                      assetCode: record.assetCode,
                      name: record.name,
                      serialNumber: record.serialNumber ?? undefined,
                      equipmentType: record.equipmentType,
                      location: record.location,
                      installedAt: record.installedAt,
                      status: record.status,
                      runHours: record.runHours,
                      criticalityScore: record.criticalityScore,
                    });
                    setOpen(true);
                  }}
                >
                  Sửa
                </Button>
                <Popconfirm title="Xóa tài sản này?" onConfirm={() => void handleDelete(record.id)}>
                  <Button danger>Xóa</Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        title={editing ? "Cập nhật tài sản" : "Thêm tài sản mới"}
        onCancel={() => setOpen(false)}
        onOk={() => void handleSubmit()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="assetCode" label="Mã tài sản" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="name" label="Tên thiết bị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="serialNumber" label="Serial number"><Input /></Form.Item>
          <Form.Item name="equipmentType" label="Loại thiết bị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="location" label="Vị trí lắp đặt" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="installedAt" label="Ngày đưa vào sử dụng" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select options={[
              { value: "ACTIVE", label: "Đang hoạt động" },
              { value: "IN_MAINTENANCE", label: "Đang bảo trì" },
              { value: "INACTIVE", label: "Ngưng sử dụng" },
            ]} />
          </Form.Item>
          <Form.Item name="runHours" label="Số giờ chạy"><InputNumber style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="criticalityScore" label="Mức độ quan trọng"><InputNumber min={1} max={5} style={{ width: "100%" }} /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
