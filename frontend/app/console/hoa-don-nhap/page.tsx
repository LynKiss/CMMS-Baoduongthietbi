"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { App, Button, Card, Form, Input, Modal, Space, Table, Select, DatePicker, InputNumber, Tag } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { PaginatedResponse, PurchaseInvoiceRecord, SupplierRecord, PartRecord } from "@/lib/cmms-types";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DeleteOutlined } from "@ant-design/icons";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";

export default function HoaDonNhapPage() {
    const { message } = App.useApp();
    const token = authStorage.getToken();
    const [invoices, setInvoices] = useState<PurchaseInvoiceRecord[]>([]);
    const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
    const [parts, setParts] = useState<PartRecord[]>([]);
    const [filteredParts, setFilteredParts] = useState<PartRecord[]>([]);
    const [createOpen, setCreateOpen] = useState(false);
    const [createForm] = Form.useForm();
    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>();
    const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
    const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);
    const [details, setDetails] = useState<Array<{ partId: string; quantity: number; unitPrice: number }>>([]);

    const loadData = useCallback(async () => {
        if (!token) return;
        const [invoicesRes, suppliersRes, partsRes] = await Promise.all([
            apiRequest<PaginatedResponse<PurchaseInvoiceRecord>>("/purchase-invoices?limit=100", { token }),
            apiRequest<PaginatedResponse<SupplierRecord>>("/suppliers?limit=100", { token }),
            apiRequest<PaginatedResponse<PartRecord>>("/parts?limit=100", { token }),
        ]);
        setInvoices(invoicesRes.data);
        setSuppliers(suppliersRes.data);
        setParts(partsRes.data);
    }, [token]);

    useEffect(() => {
        if (!token) return;
        const timer = window.setTimeout(() => void loadData(), 0);
        return () => window.clearTimeout(timer);
    }, [loadData, token]);

    const handleSupplierChange = (supplierId: string) => {
        const supplierParts = parts.filter((p) => p.supplierId === supplierId);
        setFilteredParts(supplierParts);
    };

    const filteredInvoices = useMemo(
        () =>
            invoices.filter((invoice) => {
                const searchable = [invoice.invoiceNumber, invoice.supplier?.name || ""].join(" ").toLowerCase();
                return (
                    (!keyword || matchesKeyword(searchable, keyword)) &&
                    (!statusFilter || invoice.status === statusFilter) &&
                    matchesDateRange(invoice.createdAt, createdRange) &&
                    matchesDateRange(invoice.updatedAt, updatedRange)
                );
            }),
        [invoices, keyword, statusFilter, createdRange, updatedRange]
    );

    const createInvoice = async () => {
        if (!token) return;
        const values = await createForm.validateFields();
        const body = {
            ...values,
            invoiceDate: values.invoiceDate.format("YYYY-MM-DD"),
            expectedDeliveryDate: values.expectedDeliveryDate?.format("YYYY-MM-DD"),
            details: details.map((d) => ({
                ...d,
                totalPrice: d.quantity * d.unitPrice,
            })),
        };
        await apiRequest("/purchase-invoices", { method: "POST", token, body });
        message.success("Tạo hóa đơn nhập thành công");
        setCreateOpen(false);
        createForm.resetFields();
        setDetails([]);
        setFilteredParts([]);
        await loadData();
    };

    const deleteInvoice = async (id: string) => {
        if (!token) return;
        await apiRequest(`/purchase-invoices/${id}`, { method: "DELETE", token });
        message.success("Xóa hóa đơn nhập thành công");
        await loadData();
    };

    const statusColors = {
        PENDING: "orange",
        RECEIVED: "blue",
        CONFIRMED: "green",
        CANCELLED: "red",
    };

    const statusLabels = {
        PENDING: "Chưa xác nhận",
        RECEIVED: "Đã nhận",
        CONFIRMED: "Đã xác nhận",
        CANCELLED: "Đã hủy",
    };

    return (
        <Card
            title="Quản lý hóa đơn nhập"
            extra={<Button type="primary" onClick={() => setCreateOpen(true)}>Thêm hóa đơn nhập</Button>}
        >
            <ListFilterToolbar
                keyword={keyword}
                onKeywordChange={setKeyword}
                status={statusFilter}
                onStatusChange={setStatusFilter}
                statusOptions={[
                    { value: "PENDING", label: "Chưa xác nhận" },
                    { value: "RECEIVED", label: "Đã nhận" },
                    { value: "CONFIRMED", label: "Đã xác nhận" },
                    { value: "CANCELLED", label: "Đã hủy" },
                ]}
                createdRange={createdRange}
                onCreatedRangeChange={setCreatedRange}
                updatedRange={updatedRange}
                onUpdatedRangeChange={setUpdatedRange}
                searchPlaceholder="Tìm theo số hóa đơn, tên nhà cung cấp"
            />

            <Table
                columns={[
                    { title: "Số hóa đơn", dataIndex: "invoiceNumber", key: "invoiceNumber" },
                    {
                        title: "Nhà cung cấp",
                        key: "supplier",
                        render: (_, record: PurchaseInvoiceRecord) => record.supplier?.name || "N/A",
                    },
                    { title: "Ngày hóa đơn", dataIndex: "invoiceDate", key: "invoiceDate" },
                    {
                        title: "Số tiền",
                        key: "totalAmount",
                        render: (_, record: PurchaseInvoiceRecord) => `${parseFloat(record.totalAmount).toLocaleString("vi-VN")} ₫`,
                    },
                    {
                        title: "Trạng thái",
                        key: "status",
                        render: (_, record: PurchaseInvoiceRecord) => (
                            <Tag color={statusColors[record.status as keyof typeof statusColors]}>
                                {statusLabels[record.status as keyof typeof statusLabels]}
                            </Tag>
                        ),
                    },
                    {
                        title: "Hành động",
                        key: "action",
                        render: (_, record: PurchaseInvoiceRecord) => (
                            <Space>
                                <Link href={`/console/hoa-don-nhap/${record.id}`}>
                                    <Button type="link">Xem</Button>
                                </Link>
                                {record.status === "PENDING" && (
                                    <Button
                                        type="link"
                                        danger
                                        onClick={() => {
                                            Modal.confirm({
                                                title: "Xác nhận xóa",
                                                content: `Bạn có chắc muốn xóa hóa đơn "${record.invoiceNumber}"?`,
                                                okText: "Xóa",
                                                cancelText: "Hủy",
                                                onOk() {
                                                    deleteInvoice(record.id);
                                                },
                                            });
                                        }}
                                    >
                                        Xóa
                                    </Button>
                                )}
                            </Space>
                        ),
                    },
                ]}
                dataSource={filteredInvoices}
                rowKey="id"
                pagination={false}
            />

            <Modal
                title="Thêm hóa đơn nhập"
                open={createOpen}
                onOk={createInvoice}
                onCancel={() => {
                    setCreateOpen(false);
                    createForm.resetFields();
                    setDetails([]);
                    setFilteredParts([]);
                }}
                width={900}
            >
                <Form form={createForm} layout="vertical">
                    <Form.Item label="Nhà cung cấp" name="supplierId" rules={[{ required: true }]}>
                        <Select
                            placeholder="Chọn nhà cung cấp"
                            options={suppliers.map((s) => ({ label: s.name, value: s.id }))}
                            onChange={handleSupplierChange}
                        />
                    </Form.Item>
                    <div className="flex gap-4 w-full">
                        <Form.Item className="flex-1" label="Số hóa đơn" name="invoiceNumber" rules={[{ required: true }]}>
                            <Input />
                        </Form.Item>
                        <Form.Item label="Ngày hóa đơn" name="invoiceDate" rules={[{ required: true }]}>
                            <DatePicker format="DD/MM/YYYY" />
                        </Form.Item>
                        <Form.Item label="Ngày giao dự kiến" name="expectedDeliveryDate">
                            <DatePicker format="DD/MM/YYYY" />
                        </Form.Item>
                    </div>
                    <Form.Item label="Ghi chú" name="notes">
                        <Input.TextArea rows={2} />
                    </Form.Item>

                    <Card title="Chi tiết hóa đơn" size="small">
                        <Space direction="vertical" style={{ width: "100%" }}>
                            {details.map((detail, idx) => (
                                <div key={idx} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                    <label style={{ marginRight: "8px" }}>Vật tư:</label>
                                    <Select
                                        style={{ flex: 1 }}
                                        placeholder="Chọn vật tư"
                                        value={detail.partId}
                                        onChange={(value) => {
                                            const newDetails = [...details];
                                            newDetails[idx].partId = value;
                                            setDetails(newDetails);
                                        }}
                                        options={filteredParts.map((p) => ({ label: `${p.partCode} - ${p.name}`, value: p.id }))}
                                    />
                                    <label style={{ marginRight: "8px" }}>Số lượng:</label>
                                    <InputNumber
                                        placeholder="Số lượng"
                                        value={detail.quantity}
                                        onChange={(value) => {
                                            const newDetails = [...details];
                                            newDetails[idx].quantity = value || 0;
                                            setDetails(newDetails);
                                        }}
                                        style={{ width: "100px" }}
                                    />
                                    <label style={{ marginRight: "8px" }}>Đơn giá:</label>
                                    <InputNumber
                                        placeholder="Đơn giá"
                                        value={detail.unitPrice}
                                        onChange={(value) => {
                                            const newDetails = [...details];
                                            newDetails[idx].unitPrice = value || 0;
                                            setDetails(newDetails);
                                        }}
                                        style={{ width: "120px" }}
                                    />
                                    <Button
                                        danger
                                        onClick={() => {
                                            setDetails(details.filter((_, i) => i !== idx));
                                        }}
                                    >
                                        <DeleteOutlined />
                                    </Button>
                                </div>
                            ))}
                            <Button onClick={() => setDetails([...details, { partId: "", quantity: 0, unitPrice: 0 }])}>
                                Thêm chi tiết
                            </Button>
                        </Space>
                    </Card>
                </Form>
            </Modal>
        </Card>
    );
}
