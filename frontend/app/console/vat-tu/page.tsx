"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { PaginatedResponse, PartRecord, SupplierRecord } from "@/lib/cmms-types";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";

export default function VatTuPage() {
  const { message } = App.useApp();
  const token = authStorage.getToken();
  const searchParams = useSearchParams();
  const queryPartId = searchParams.get("partId");
  const queryOpenReceive = searchParams.get("openReceive") === "1";
  const [parts, setParts] = useState<PartRecord[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [selected, setSelected] = useState<PartRecord | null>(null);
  const [createForm] = Form.useForm();
  const [receiveForm] = Form.useForm();
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>();
  const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
  const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const loadData = async () => {
    if (!token) return;
    const result = await apiRequest<PaginatedResponse<PartRecord>>("/parts?limit=100", { token });
    setParts(result.data);
  };

  useEffect(() => {
    if (!token) return;
    apiRequest<PaginatedResponse<PartRecord>>("/parts?limit=100", { token }).then((result) => {
      setParts(result.data);
    });
    apiRequest<PaginatedResponse<SupplierRecord>>("/suppliers?limit=100", { token }).then((result) => {
      setSuppliers(result.data);
    });
  }, [token]);

  const selectedPart =
    selected ?? (queryPartId ? parts.find((item) => item.id === queryPartId) ?? null : null);

  const isReceiveOpen = receiveOpen || (!!selectedPart && queryOpenReceive && !selected);

  const filteredParts = useMemo(
    () =>
      parts.filter((part) => {
        const searchable = [part.partCode, part.name, part.unit, part.location || ""].join(" ").toLowerCase();
        const normalizedStatus = part.isActive ? "ACTIVE" : "INACTIVE";
        return (
          (!keyword || matchesKeyword(searchable, keyword)) &&
          (!statusFilter || normalizedStatus === statusFilter) &&
          matchesDateRange(part.createdAt, createdRange) &&
          matchesDateRange(part.updatedAt, updatedRange)
        );
      }),
    [parts, keyword, statusFilter, createdRange, updatedRange]
  );

  const createPart = async () => {
    if (!token) return;
    const values = await createForm.validateFields();
    await apiRequest("/parts", { method: "POST", token, body: values });
    message.success("Tạo vật tư thành công");
    setCreateOpen(false);
    createForm.resetFields();
    await loadData();
  };
  const editPart = async () => {
    if (!token) return;
    const values = await createForm.validateFields();
    await apiRequest(`/parts/${selectedPart?.id}`, { method: "PATCH", token, body: values });
    message.success("Cập nhật vật tư thành công");
    setEditOpen(false);
    createForm.resetFields();
    await loadData();
  };

  const receiveStock = async () => {
    if (!token || !selectedPart) return;
    const values = await receiveForm.validateFields();
    await apiRequest(`/parts/${selectedPart.id}/receive`, { method: "POST", token, body: values });
    message.success("Nhập kho thành công");
    setReceiveOpen(false);
    setSelected(null);
    receiveForm.resetFields();
    await loadData();
  };

  return (
    <Card title="Quản lý vật tư" extra={<Button type="primary" onClick={() => setCreateOpen(true)}>Thêm vật tư</Button>}>
      <ListFilterToolbar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: "ACTIVE", label: "Đang hoạt động" },
          { value: "INACTIVE", label: "Ngưng sử dụng" },
        ]}
        createdRange={createdRange}
        onCreatedRangeChange={setCreatedRange}
        updatedRange={updatedRange}
        onUpdatedRangeChange={setUpdatedRange}
        searchPlaceholder="Tìm theo mã, tên, đơn vị, vị trí kho"
      />

      <Table
        rowKey="id"
        dataSource={filteredParts}
        columns={[
          { title: "Mã vật tư", dataIndex: "partCode" },
          { title: "Tên", dataIndex: "name" },
          { title: "Đơn vị", dataIndex: "unit" },
          { title: "Tồn kho", dataIndex: "stockOnHand" },
          { title: "Điểm đặt hàng", dataIndex: "reorderPoint" },
          { title: "Giá TB", dataIndex: "averageUnitCost" },
          {
            title: "Thao tác",
            render: (_, record: PartRecord) => (
              <Space>
                <Button>
                  <Link href={`/console/vat-tu/${record.id}`}>Chi tiết</Link>
                </Button>
                <Button onClick={() => { setSelected(record); setEditOpen(true); }}>Sửa</Button>
                <Button onClick={() => { setSelected(record); setReceiveOpen(true); }}>Nhập kho</Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal open={createOpen} title="Thêm vật tư" onCancel={() => setCreateOpen(false)} onOk={() => void createPart()} destroyOnHidden>
        <Form form={createForm} layout="vertical">
          <Form.Item name="partCode" label="Mã vật tư" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="name" label="Tên vật tư" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="supplierId" label="Nhà cung cấp">
            <Select placeholder="Chọn nhà cung cấp">
              {suppliers.map((supplier) => (
                <Select.Option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="unit" label="Đơn vị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="reorderPoint" label="Điểm đặt hàng"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="averageUnitCost" label="Giá trung bình"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="location" label="Vị trí kho"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal open={editOpen} title="Sửa vật tư" onCancel={() => setEditOpen(false)} onOk={() => void editPart()} destroyOnHidden>
        <Form form={createForm} layout="vertical" initialValues={selectedPart ? {
          partCode: selectedPart.partCode,
          name: selectedPart.name,
          supplierId: selectedPart.supplierId,
          unit: selectedPart.unit,
          reorderPoint: selectedPart.reorderPoint,
          averageUnitCost: selectedPart.averageUnitCost,
          location: selectedPart.location,
        } : undefined}>
          <Form.Item name="partCode" label="Mã vật tư" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="name" label="Tên vật tư" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="supplierId" label="Nhà cung cấp">
            <Select>
              {suppliers.map((supplier) => (
                <Select.Option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="unit" label="Đơn vị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="reorderPoint" label="Điểm đặt hàng"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="averageUnitCost" label="Giá trung bình"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="location" label="Vị trí kho"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal
        open={isReceiveOpen}
        title={`Nhập kho ${selectedPart?.partCode || ""}`}
        onCancel={() => {
          setReceiveOpen(false);
          setSelected(null);
          receiveForm.resetFields();
        }}
        onOk={() => void receiveStock()}
        destroyOnHidden
      >
        <Form form={receiveForm} layout="vertical">
          <Form.Item name="quantity" label="Số lượng nhập" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="unitCost" label="Đơn giá nhập" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="remarks" label="Ghi chú">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
