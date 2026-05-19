"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  App,
  Avatar,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Switch,
  Tabs,
  Typography,
  List,
  Badge,
  Space,
  Spin,
} from "antd";
import {
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  BellOutlined,
  LockOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";

interface Notification {
  id: string;
  type: string;
  title: string;
  content: string;
  isRead: boolean;
  sentAt: string;
  entityType?: string;
  entityId?: string;
  actor?: {
    id: string;
    name: string;
  };
  metadata?: {
    ticketCode?: string;
    workOrderCode?: string;
    assignedBy?: string;
  };
}

export default function ProfilePage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const token = authStorage.getToken();

  const fetchUserProfile = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest<AuthUser>("/profile", { token });
      setUser(data);
      form.setFieldsValue({
        name: data.name,
        email: data.email,
        phone: data.phone,
        jobTitle: data.jobTitle,
        notifyInApp: data.notifyInApp,
        notifyEmail: data.notifyEmail,
        notifyAssignment: data.notifyAssignment,
        notifySchedule: data.notifySchedule,
      });
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    } finally {
      setLoading(false);
    }
  }, [form, token]);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest<Notification[]>("/notifications?limit=20", { token });
      setNotifications(data);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [token]);

  const fetchUnreadCount = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest<{ count: number }>("/notifications/unread-count", { token });
      setUnreadCount(data.count);
    } catch (error) {
      console.error("Failed to fetch unread count:", error);
    }
  }, [token]);

  useEffect(() => {
    fetchUserProfile();
    fetchNotifications();
    fetchUnreadCount();
  }, [fetchNotifications, fetchUnreadCount, fetchUserProfile]);

  const handleUpdateProfile = async (values: Record<string, unknown>) => {
    if (!token) return;
    setSavingProfile(true);
    try {
      const updatedUser = await apiRequest<AuthUser>("/profile", {
        token,
        method: "PATCH",
        body: values,
      });
      setUser(updatedUser);
      message.success("Cập nhật hồ sơ thành công");
    } catch (error: unknown) {
      message.error("Cập nhật hồ sơ thất bại: " + (error instanceof Error ? error.message : "Lỗi không xác định"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values: Record<string, unknown>) => {
    if (!token) return;
    setSavingPassword(true);
    try {
      await apiRequest("/profile/change-password", {
        token,
        method: "POST",
        body: values,
      });
      message.success("Đổi mật khẩu thành công");
      passwordForm.resetFields();
    } catch (error: unknown) {
      message.error("Đổi mật khẩu thất bại: " + (error instanceof Error ? error.message : "Lỗi không xác định"));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!token) return;
    try {
      await apiRequest("/notifications/read-all", {
        token,
        method: "PATCH",
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      message.success("Đã đánh dấu tất cả là đã đọc");
    } catch {
      message.error("Thao tác thất bại");
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "ASSIGNMENT":
        return <CheckCircleOutlined style={{ color: "#52c41a" }} />;
      case "SCHEDULE":
        return <ClockCircleOutlined style={{ color: "#1890ff" }} />;
      default:
        return <BellOutlined style={{ color: "#faad14" }} />;
    }
  };

  const getNotificationLink = (notification: Notification) => {
    const entityType = notification.entityType;
    const entityId = notification.entityId;
    if (entityType === "Ticket" && entityId) {
      return `/console/su-co/${entityId}`;
    }
    if (entityType === "WorkOrder" && entityId) {
      return `/console/cong-viec/${entityId}`;
    }
    return null;
  };

  const handleNotificationClick = (notification: Notification) => {
    const link = getNotificationLink(notification);
    if (link) {
      router.push(link);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <Typography.Title level={3}>Hồ sơ của tôi</Typography.Title>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={8}>
          <Card>
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <Avatar
                size={80}
                icon={<UserOutlined />}
                style={{ marginBottom: 16 }}
              />
              <Typography.Title level={4} style={{ margin: "8px 0 4px" }}>
                {user?.name}
              </Typography.Title>
              <Typography.Text type="secondary">{user?.email}</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Badge
                  count={user?.role === "ADMIN" ? "Quản trị viên" : "Kỹ thuật viên"}
                  style={{ backgroundColor: user?.role === "ADMIN" ? "#1890ff" : "#52c41a" }}
                />
              </div>
            </div>
            <Divider />
            <List
              dataSource={[
                { icon: <MailOutlined />, label: "Email", value: user?.email },
                { icon: <PhoneOutlined />, label: "Điện thoại", value: user?.phone || "Chưa cập nhật" },
                { icon: <UserOutlined />, label: "Chức vụ", value: user?.jobTitle || "Chưa cập nhật" },
              ]}
              renderItem={(item) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={item.icon}
                    title={item.label}
                    description={item.value}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Tabs
            items={[
              {
                key: "profile",
                label: "Thông tin cá nhân",
                children: (
                  <Card title={<><UserOutlined /> Thông tin hồ sơ</>}>
                    <Form
                      form={form}
                      layout="vertical"
                      onFinish={handleUpdateProfile}
                      initialValues={{
                        notifyInApp: true,
                        notifyAssignment: true,
                        notifySchedule: true,
                      }}
                    >
                      <Row gutter={16}>
                        <Col span={12}>
                          <Form.Item
                            name="name"
                            label="Họ và tên"
                            rules={[{ required: true, message: "Vui lòng nhập họ và tên" }]}
                          >
                            <Input placeholder="Nhập họ và tên" />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item name="email" label="Email">
                            <Input disabled placeholder="Email" />
                          </Form.Item>
                        </Col>
                      </Row>
                      <Row gutter={16}>
                        <Col span={12}>
                          <Form.Item name="phone" label="Số điện thoại">
                            <Input placeholder="Nhập số điện thoại" />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item name="jobTitle" label="Chức vụ">
                            <Input placeholder="Nhập chức vụ" />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Divider />

                      <Typography.Title level={5}>
                        <BellOutlined /> Cài đặt thông báo
                      </Typography.Title>

                      <Form.Item name="notifyInApp" valuePropName="checked" label="Thông báo trong ứng dụng">
                        <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                      </Form.Item>

                      <Form.Item name="notifyAssignment" valuePropName="checked" label="Thông báo khi được phân công">
                        <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                      </Form.Item>

                      <Form.Item name="notifySchedule" valuePropName="checked" label="Thông báo lịch bảo trì">
                        <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                      </Form.Item>

                      <Form.Item>
                        <Button type="primary" htmlType="submit" loading={savingProfile}>
                          Lưu thay đổi
                        </Button>
                      </Form.Item>
                    </Form>
                  </Card>
                ),
              },
              {
                key: "password",
                label: "Đổi mật khẩu",
                children: (
                  <Card title={<><LockOutlined /> Đổi mật khẩu</>}>
                    <Form
                      form={passwordForm}
                      layout="vertical"
                      onFinish={handleChangePassword}
                    >
                      <Form.Item
                        name="currentPassword"
                        label="Mật khẩu hiện tại"
                        rules={[{ required: true, message: "Vui lòng nhập mật khẩu hiện tại" }]}
                      >
                        <Input.Password placeholder="Nhập mật khẩu hiện tại" />
                      </Form.Item>
                      <Form.Item
                        name="newPassword"
                        label="Mật khẩu mới"
                        rules={[
                          { required: true, message: "Vui lòng nhập mật khẩu mới" },
                          { min: 6, message: "Mật khẩu phải có ít nhất 6 ký tự" },
                        ]}
                      >
                        <Input.Password placeholder="Nhập mật khẩu mới" />
                      </Form.Item>
                      <Form.Item
                        name="confirmPassword"
                        label="Xác nhận mật khẩu mới"
                        dependencies={["newPassword"]}
                        rules={[
                          { required: true, message: "Vui lòng xác nhận mật khẩu mới" },
                          ({ getFieldValue }) => ({
                            validator(_, value) {
                              if (!value || getFieldValue("newPassword") === value) {
                                return Promise.resolve();
                              }
                              return Promise.reject(new Error("Mật khẩu xác nhận không khớp"));
                            },
                          }),
                        ]}
                      >
                        <Input.Password placeholder="Nhập lại mật khẩu mới" />
                      </Form.Item>
                      <Form.Item>
                        <Button type="primary" htmlType="submit" loading={savingPassword}>
                          Đổi mật khẩu
                        </Button>
                      </Form.Item>
                    </Form>
                  </Card>
                ),
              },
              {
                key: "notifications",
                label: `Thông báo (${unreadCount})`,
                children: (
                  <Card
                    title={<><BellOutlined /> Thông báo</>}
                    extra={
                      unreadCount > 0 && (
                        <Button 
                          type="link" 
                          size="small" 
                          onClick={handleMarkAllAsRead}
                          style={{ color: "#1890ff", textDecoration: "underline" }}
                        >
                          Đánh dấu tất cả đã đọc
                        </Button>
                      )
                    }
                  >
                    <List
                      dataSource={notifications}
                      locale={{ emptyText: "Không có thông báo nào" }}
                      renderItem={(notification) => (
                        <List.Item
                          style={{
                            background: notification.isRead ? "transparent" : "#f0f7ff",
                            cursor: notification.entityType ? "pointer" : "default",
                            padding: "16px",
                            marginBottom: 8,
                            borderRadius: 8,
                          }}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <List.Item.Meta
                            avatar={getNotificationIcon(notification.type)}
                            title={
                              <Space direction="vertical" size="small" style={{ width: "100%" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                  <Typography.Text strong>{notification.title}</Typography.Text>
                                  {!notification.isRead && <Badge dot style={{ marginTop: 6 }} />}
                                </div>
                                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                                  {notification.content}
                                </Typography.Text>
                                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                  {new Date(notification.sentAt).toLocaleString("vi-VN")}
                                  {notification.actor?.name && ` • ${notification.actor.name}`}
                                </Typography.Text>
                              </Space>
                            }
                          />
                        </List.Item>
                      )}
                    />
                  </Card>
                ),
              },
            ]}
          />
        </Col>
      </Row>
    </div>
  );
}
