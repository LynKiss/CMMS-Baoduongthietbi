"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  App,
  Avatar,
  Button,
  Dropdown,
  Layout,
  Menu,
  Space,
  Spin,
  Typography,
} from "antd";
import {
  BarChartOutlined,
  CalendarOutlined,
  DashboardOutlined,
  LogoutOutlined,
  ToolOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
  WarningOutlined,
  ShoppingOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { NotificationBell } from "./notification-bell";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";

const { Header, Content, Sider } = Layout;

const menuItems = [
  { key: "/console", icon: <DashboardOutlined />, label: "Tổng quan" },
  { key: "/console/tai-san", icon: <ToolOutlined />, label: "Tài sản" },
  { key: "/console/su-co", icon: <WarningOutlined />, label: "Sự cố" },
  { key: "/console/cong-viec", icon: <SettingOutlined />, label: "Lệnh công việc" },
  { key: "/console/vat-tu", icon: <ToolOutlined />, label: "Vật tư" },
  { key: "/console/nha-cung-cap", icon: <ShoppingOutlined />, label: "Nhà cung cấp" },
  { key: "/console/hoa-don-nhap", icon: <FileTextOutlined />, label: "Hóa đơn nhập" },
  { key: "/console/lich-bao-tri", icon: <CalendarOutlined />, label: "Lịch bảo trì" },
  { key: "/console/bao-cao", icon: <BarChartOutlined />, label: "Báo cáo" },
  { key: "/console/nguoi-dung", icon: <TeamOutlined />, label: "Người dùng" },
];

export function ConsoleAppLayout({ children }: { children: ReactNode }) {
  const { message } = App.useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = authStorage.getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    apiRequest<AuthUser>("/auth/me", { token })
      .then((result) => {
        setUser(result);
        setLoading(false);
      })
      .catch(() => {
        authStorage.clearToken();
        message.error("Phiên đăng nhập đã hết hạn");
        router.replace("/login");
      });
  }, [message, router]);

  const selectedKey = useMemo(() => {
    const exact = menuItems.find((item) => pathname === item.key);
    if (exact) return exact.key;
    return menuItems.find((item) => pathname.startsWith(item.key))?.key ?? "/console";
  }, [pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-background-alt)]">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider width={260} breakpoint="lg" collapsedWidth={0}>
        <div style={{ padding: 24, borderBottom: "1px solid var(--color-border)" }}>
          <Typography.Title level={4} style={{ color: "var(--color-primary)", margin: 0 }}>
            CMMS
          </Typography.Title>
          <Typography.Text style={{ color: "var(--color-text-muted)" }}>
            Hệ thống quản trị bảo trì
          </Typography.Text>
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => router.push(key)}
          style={{ borderInlineEnd: 0, paddingTop: 12 }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              Console CMMS
            </Typography.Title>
          </div>

          <Space>
            <NotificationBell />
            <Dropdown
            menu={{
              items: [
                {
                  key: "profile",
                  icon: <UserOutlined />,
                  label: "Hồ sơ cá nhân",
                  onClick: () => {
                    router.push("/console/profile");
                  },
                },
                {
                  type: "divider",
                },
                {
                  key: "logout",
                  icon: <LogoutOutlined />,
                  label: "Đăng xuất",
                  onClick: () => {
                    authStorage.clearToken();
                    router.push("/login");
                  },
                },
              ],
            }}
          >
              <Button type="text">
                <Space>
                  <Avatar icon={<UserOutlined />} />
                  <span>{user.name}</span>
                </Space>
              </Button>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding: 24, background: "var(--color-background-alt)" }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
