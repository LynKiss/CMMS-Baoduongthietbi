"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { App, Button, Card, Form, Input, Typography } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthResponse } from "@/lib/auth/types";

type AuthMode = "login" | "register";

type AuthFormProps = {
  mode: AuthMode;
};

const publicRegisterEnabled = process.env.NEXT_PUBLIC_ALLOW_PUBLIC_REGISTER === "true";

export function AuthForm({ mode }: AuthFormProps) {
  const { message } = App.useApp();
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  useEffect(() => {
    if (isRegister && !publicRegisterEnabled) {
      router.replace("/login");
    }
  }, [isRegister, router]);

  const handleSubmit = async () => {
    if (isRegister && !publicRegisterEnabled) {
      setError("Đăng ký công khai đã bị tắt. Vui lòng liên hệ quản trị viên.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const payload = isRegister
        ? {
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            phone: form.phone.trim() || null,
          }
        : {
            email: form.email.trim(),
            password: form.password,
          };

      const result = await apiRequest<AuthResponse>(isRegister ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: payload,
      });

      authStorage.setToken(result.token);
      message.success(isRegister ? "Đăng ký thành công" : "Đăng nhập thành công");
      router.push("/console");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Xác thực thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-background-alt)] p-6">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1fr_520px]">
        <Card style={{ borderRadius: 24 }}>
          <Typography.Text type="secondary">
            {isRegister ? "Đăng ký tài khoản" : "Đăng nhập hệ thống"}
          </Typography.Text>
          <Typography.Title level={1} style={{ marginTop: 12 }}>
            {isRegister ? "Bắt đầu sử dụng hệ thống CMMS" : "Truy cập console quản trị CMMS"}
          </Typography.Title>
          <Typography.Paragraph style={{ fontSize: 16 }}>
            Hệ thống hỗ trợ quản lý tài sản, sự cố, bảo trì định kỳ, vật tư thay thế và báo cáo độ tin cậy thiết bị.
          </Typography.Paragraph>
          <ul style={{ paddingInlineStart: 18, color: "var(--color-text-muted)" }}>
            <li>Kết nối trực tiếp tới backend CMMS</li>
            <li>Quản trị theo vai trò Quản trị viên, Kỹ thuật viên, Người dùng</li>
            <li>Giao diện vận hành riêng biệt với landing page</li>
          </ul>
        </Card>

        <Card style={{ borderRadius: 24 }}>
          <Typography.Title level={3}>{isRegister ? "Tạo tài khoản mới" : "Đăng nhập"}</Typography.Title>
          <Form layout="vertical">
            {isRegister ? (
              <Form.Item label="Họ và tên" required>
                <Input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Nguyễn Văn A"
                />
              </Form.Item>
            ) : null}

            <Form.Item label="Email" required>
              <Input
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="admin@cmms.local"
              />
            </Form.Item>

            {isRegister ? (
              <Form.Item label="Số điện thoại">
                <Input
                  value={form.phone}
                  onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                  placeholder="0900000000"
                />
              </Form.Item>
            ) : null}

            <Form.Item label="Mật khẩu" required>
              <Input.Password
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                placeholder="Nhập mật khẩu"
              />
            </Form.Item>

            {error ? <Typography.Paragraph type="danger">{error}</Typography.Paragraph> : null}

            <Button type="primary" loading={loading} block size="large" onClick={() => void handleSubmit()}>
              {isRegister ? "Đăng ký" : "Đăng nhập"}
            </Button>
          </Form>

          <Typography.Paragraph style={{ marginTop: 16, marginBottom: 0 }}>
            {isRegister ? "Đã có tài khoản?" : publicRegisterEnabled ? "Chưa có tài khoản?" : "Chưa có tài khoản? Liên hệ quản trị viên."}{" "}
            {isRegister ? (
              <Link href="/login">Đăng nhập ngay</Link>
            ) : publicRegisterEnabled ? (
              <Link href="/register">Đăng ký ngay</Link>
            ) : null}
          </Typography.Paragraph>
        </Card>
      </div>
    </div>
  );
}
