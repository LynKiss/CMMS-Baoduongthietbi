"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { App, Button, Card, Form, Input, Space, Table, Modal, Tag, Divider } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { PurchaseInvoiceRecord, PurchaseInvoiceDetailRecord } from "@/lib/cmms-types";

export default function InvoiceDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { message } = App.useApp();
  const token = authStorage.getToken();
  const [invoice, setInvoice] = useState<PurchaseInvoiceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const loadInvoice = async () => {
      if (!token) return;
      try {
        const result = await apiRequest<PurchaseInvoiceRecord>(`/purchase-invoices/${params.id}`, { token });
        setInvoice(result);
      } finally {
        setLoading(false);
      }
    };

    loadInvoice();
  }, [token, params.id]);

  const handleConfirm = async () => {
    if (!token || !invoice) return;
    Modal.confirm({
      title: "Xác nhận hóa đơn nhập",
      content: `Bạn có chắc muốn xác nhận hóa đơn "${invoice.invoiceNumber}" này không? Số lượng vật tư sẽ được cập nhật vào kho.`,
      okText: "Xác nhận",
      cancelText: "Hủy",
      async onOk() {
        try {
          setConfirming(true);
          const result = await apiRequest<PurchaseInvoiceRecord>(`/purchase-invoices/${params.id}/confirm`, {
            method: "POST",
            token,
          });
          setInvoice(result);
          message.success("Xác nhận hóa đơn thành công! Số lượng vật tư đã được cập nhật.");
        } finally {
          setConfirming(false);
        }
      },
    });
  };

  const handleBack = () => {
    router.back();
  };

  if (loading) {
    return <Card loading />;
  }

  if (!invoice) {
    return <Card title="Không tìm thấy hóa đơn nhập" />;
  }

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
      title={`Chi tiết hóa đơn nhập - ${invoice.invoiceNumber}`}
      extra={
        <Space>
          <Button onClick={handleBack}>Quay lại</Button>
          {invoice.status === "PENDING" && (
            <Button type="primary" loading={confirming} onClick={handleConfirm}>
              Xác nhận hóa đơn
            </Button>
          )}
        </Space>
      }
    >
      <div style={{ marginBottom: "20px" }}>
        <Form layout="vertical">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
            <Form.Item label="Số hóa đơn">
              <Input value={invoice.invoiceNumber} disabled />
            </Form.Item>
            <Form.Item label="Nhà cung cấp">
              <Input value={invoice.supplier?.name} disabled />
            </Form.Item>
            <Form.Item label="Trạng thái">
              <Tag color={statusColors[invoice.status as keyof typeof statusColors]}>
                {statusLabels[invoice.status as keyof typeof statusLabels]}
              </Tag>
            </Form.Item>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
            <Form.Item label="Ngày hóa đơn">
              <Input value={invoice.invoiceDate} disabled />
            </Form.Item>
            <Form.Item label="Ngày giao dự kiến">
              <Input value={invoice.expectedDeliveryDate || "N/A"} disabled />
            </Form.Item>
            <Form.Item label="Ngày giao thực tế">
              <Input value={invoice.actualDeliveryDate || "N/A"} disabled />
            </Form.Item>
          </div>

          <Form.Item label="Số tiền">
            <Input
              value={`${parseFloat(invoice.totalAmount).toLocaleString("vi-VN")} ₫`}
              disabled
              style={{ fontWeight: "bold" }}
            />
          </Form.Item>

          {invoice.confirmedAt && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <Form.Item label="Xác nhận bởi">
                <Input value={invoice.confirmedByUser?.name || "N/A"} disabled />
              </Form.Item>
              <Form.Item label="Ngày xác nhận">
                <Input value={invoice.confirmedAt} disabled />
              </Form.Item>
            </div>
          )}

          {invoice.notes && (
            <Form.Item label="Ghi chú">
              <Input.TextArea value={invoice.notes} disabled rows={3} />
            </Form.Item>
          )}
        </Form>
      </div>

      <Divider />

      <div style={{ marginTop: "20px" }}>
        <h3>Chi tiết hóa đơn</h3>
        <Table
          columns={[
            { title: "Mã vật tư", dataIndex: ["part", "partCode"], key: "partCode" },
            { title: "Tên vật tư", dataIndex: ["part", "name"], key: "name" },
            { title: "Đơn vị", dataIndex: ["part", "unit"], key: "unit" },
            { title: "Số lượng", dataIndex: "quantity", key: "quantity" },
            { title: "Đơn giá", key: "unitPrice", render: (_, record: PurchaseInvoiceDetailRecord) => `${parseFloat(record.unitPrice).toLocaleString("vi-VN")} ₫` },
            { title: "Thành tiền", key: "totalPrice", render: (_, record: PurchaseInvoiceDetailRecord) => `${parseFloat(record.totalPrice).toLocaleString("vi-VN")} ₫` },
          ]}
          dataSource={invoice.details}
          rowKey="id"
          pagination={false}
        />
      </div>
    </Card>
  );
}
