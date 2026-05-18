"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { App, Button, Card, Form, Input, Space } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { SupplierRecord } from "@/lib/cmms-types";

export default function SupplierDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { message } = App.useApp();
  const token = authStorage.getToken();
  const [supplier, setSupplier] = useState<SupplierRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [form] = Form.useForm();

  useEffect(() => {
    const loadSupplier = async () => {
      if (!token) return;
      try {
        const result = await apiRequest<SupplierRecord>(`/suppliers/${params.id}`, { token });
        setSupplier(result);
        form.setFieldsValue(result);
      } finally {
        setLoading(false);
      }
    };

    loadSupplier();
  }, [token, params.id, form]);

  const handleUpdate = async () => {
    if (!token) return;
    const values = await form.validateFields();
    await apiRequest(`/suppliers/${params.id}`, { method: "PATCH", token, body: values });
    message.success("Cập nhật nhà cung cấp thành công");
  };

  const handleBack = () => {
    router.back();
  };

  if (loading) {
    return <Card loading />;
  }

  if (!supplier) {
    return <Card title="Không tìm thấy nhà cung cấp" />;
  }

  return (
    <Card
      title={`Chi tiết nhà cung cấp - ${supplier.name}`}
      extra={
        <Space>
          <Button onClick={handleBack}>Quay lại</Button>
          <Button type="primary" onClick={handleUpdate}>Lưu</Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item label="Mã nhà cung cấp" name="supplierCode" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Tên nhà cung cấp" name="name" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Người liên hệ" name="contactPerson">
          <Input />
        </Form.Item>
        <Form.Item label="Email" name="email" rules={[{ type: "email" }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Điện thoại" name="phone">
          <Input />
        </Form.Item>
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
    </Card>
  );
}
