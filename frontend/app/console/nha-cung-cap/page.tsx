"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { App, Button, Card, Form, Input, Modal, Space, Table, Tag } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { PaginatedResponse, SupplierRecord } from "@/lib/cmms-types";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";

export default function NhaCungCapPage() {
    const { message } = App.useApp();
    const token = authStorage.getToken();
    const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
    const [createOpen, setCreateOpen] = useState(false);
    const [createForm] = Form.useForm();
    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>();
    const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
    const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);

    const loadData = useCallback(async () => {
        if (!token) return;
        const result = await apiRequest<PaginatedResponse<SupplierRecord>>("/suppliers?limit=100", { token });
        setSuppliers(result.data);
    }, [token]);

    useEffect(() => {
        if (!token) return;
        const timer = window.setTimeout(() => void loadData(), 0);
        return () => window.clearTimeout(timer);
    }, [loadData, token]);

    const filteredSuppliers = useMemo(
        () =>
            suppliers.filter((supplier) => {
                const searchable = [
                    supplier.supplierCode,
                    supplier.name,
                    supplier.contactPerson || "",
                    supplier.email || "",
                    supplier.phone || "",
                    supplier.city || "",
                ]
                    .join(" ")
                    .toLowerCase();
                const normalizedStatus = supplier.isActive ? "ACTIVE" : "INACTIVE";
                return (
                    (!keyword || matchesKeyword(searchable, keyword)) &&
                    (!statusFilter || normalizedStatus === statusFilter) &&
                    matchesDateRange(supplier.createdAt, createdRange) &&
                    matchesDateRange(supplier.updatedAt, updatedRange)
                );
            }),
        [suppliers, keyword, statusFilter, createdRange, updatedRange]
    );

    const createSupplier = async () => {
        if (!token) return;
        const values = await createForm.validateFields();
        await apiRequest("/suppliers", { method: "POST", token, body: values });
        message.success("Tạo nhà cung cấp thành công");
        setCreateOpen(false);
        createForm.resetFields();
        await loadData();
    };

    const deleteSupplier = async (id: string) => {
        if (!token) return;
        await apiRequest(`/suppliers/${id}`, { method: "DELETE", token });
        message.success("Xóa nhà cung cấp thành công");
        await loadData();
    };

    return (
        <Card
            title="Quản lý nhà cung cấp"
            extra={<Button type="primary" onClick={() => setCreateOpen(true)}>Thêm nhà cung cấp</Button>}
        >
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
                searchPlaceholder="Tìm theo mã, tên, người liên hệ, email, điện thoại, thành phố"
            />

            <Table
                columns={[
                    { title: "Mã nhà cung cấp", dataIndex: "supplierCode", key: "supplierCode" },
                    { title: "Tên nhà cung cấp", dataIndex: "name", key: "name" },
                    { title: "Người liên hệ", dataIndex: "contactPerson", key: "contactPerson" },
                    { title: "Email", dataIndex: "email", key: "email" },
                    { title: "Điện thoại", dataIndex: "phone", key: "phone" },
                    { title: "Thành phố", dataIndex: "city", key: "city" },
                    {
                        title: "Trạng thái",
                        key: "status",
                        render: (_, record: SupplierRecord) => (
                            <Tag color={record.isActive ? "green" : "red"}>{record.isActive ? "Đang hoạt động" : "Ngưng sử dụng"}</Tag>
                        ),
                    },
                    {
                        title: "Hành động",
                        key: "action",
                        render: (_, record: SupplierRecord) => (
                            <Space>
                                <Link href={`/console/nha-cung-cap/${record.id}`}>
                                    <Button type="link">Xem</Button>
                                </Link>
                                <Button
                                    type="link"
                                    danger
                                    onClick={() => {
                                        Modal.confirm({
                                            title: "Xác nhận xóa",
                                            content: `Bạn có chắc muốn xóa nhà cung cấp "${record.name}"?`,
                                            okText: "Xóa",
                                            cancelText: "Hủy",
                                            onOk() {
                                                deleteSupplier(record.id);
                                            },
                                        });
                                    }}
                                >
                                    Xóa
                                </Button>
                            </Space>
                        ),
                    },
                ]}
                dataSource={filteredSuppliers}
                rowKey="id"
                pagination={false}
            />

            <Modal
                title="Thêm nhà cung cấp"
                open={createOpen}
                onOk={createSupplier}
                onCancel={() => {
                    setCreateOpen(false);
                    createForm.resetFields();
                }}
            >
                <Form form={createForm} layout="vertical">
                    <Form.Item label="Mã nhà cung cấp" name="supplierCode" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item label="Tên nhà cung cấp" name="name" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item label="Người liên hệ" name="contactPerson">
                        <Input />
                    </Form.Item>
                    <div className="flex gap-4 w-full">
                        <Form.Item className="flex-1" label="Email" name="email" rules={[{ type: "email" }]}>
                            <Input />
                        </Form.Item>
                        <Form.Item label="Điện thoại" name="phone">
                            <Input />
                        </Form.Item>
                    </div>
                    <Form.Item label="Địa chỉ" name="address">
                        <Input.TextArea rows={2} />
                    </Form.Item>
                    <Form.Item label="Thành phố" name="city">
                        <Input />
                    </Form.Item>
                    <Form.Item label="Quốc gia" name="country">
                        <Input />
                    </Form.Item>
                    <Form.Item label="Mã số thuế" name="taxId">
                        <Input />
                    </Form.Item>
                    <Form.Item label="Tài khoản ngân hàng" name="bankAccount">
                        <Input />
                    </Form.Item>
                    <Form.Item label="Điều khoản thanh toán" name="paymentTerms">
                        <Input />
                    </Form.Item>
                    <Form.Item label="Ghi chú" name="notes">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
}
