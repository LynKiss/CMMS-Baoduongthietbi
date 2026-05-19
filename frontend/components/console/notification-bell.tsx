"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, List, Popover, Space, Tabs, Typography } from "antd";
import { BellOutlined, CheckCircleOutlined, ClockCircleOutlined } from "@ant-design/icons";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";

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

export function NotificationBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const token = authStorage.getToken();

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest<Notification[]>("/notifications?limit=10", { token });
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
    const timer = window.setTimeout(() => {
      if (open) {
        void fetchNotifications();
      }
      void fetchUnreadCount();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchNotifications, fetchUnreadCount, open]);

  const handleMarkAsRead = async (notificationId: string) => {
    if (!token) return;
    try {
      await apiRequest(`/notifications/${notificationId}/read`, {
        token,
        method: "PATCH",
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      fetchUnreadCount();
    } catch (error) {
      console.error("Failed to mark as read:", error);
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
      fetchUnreadCount();
    } catch (error) {
      console.error("Failed to mark all as read:", error);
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
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }
    const link = getNotificationLink(notification);
    if (link) {
      router.push(link);
      setOpen(false);
    }
  };

  const notificationContent = (
    <div style={{ width: 380 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>
          Thông báo
        </Typography.Title>
        {unreadCount > 0 && (
          <Button type="link" size="small" onClick={handleMarkAllAsRead}>
            Đánh dấu tất cả đã đọc
          </Button>
        )}
      </div>
      <Tabs
        size="small"
        items={[
          {
            key: "all",
            label: `Tất cả (${notifications.length})`,
            children: (
              <List
                dataSource={notifications}
                locale={{ emptyText: "Không có thông báo nào" }}
                renderItem={(notification) => (
                  <List.Item
                    style={{
                      background: notification.isRead ? "transparent" : "#f0f7ff",
                      cursor: "pointer",
                      padding: "12px 16px",
                    }}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <List.Item.Meta
                      avatar={getNotificationIcon(notification.type)}
                      title={
                        <Space direction="vertical" size="small" style={{ width: "100%" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <Typography.Text strong>{notification.title}</Typography.Text>
                            {!notification.isRead && (
                              <Badge dot style={{ marginTop: 6 }} />
                            )}
                          </div>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {notification.content}
                          </Typography.Text>
                          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                            {new Date(notification.sentAt).toLocaleString("vi-VN")}
                          </Typography.Text>
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ),
          },
          {
            key: "unread",
            label: `Chưa đọc (${unreadCount})`,
            children: (
              <List
                dataSource={notifications.filter((n) => !n.isRead)}
                locale={{ emptyText: "Không có thông báo chưa đọc" }}
                renderItem={(notification) => (
                  <List.Item
                    style={{
                      background: "#f0f7ff",
                      cursor: "pointer",
                      padding: "12px 16px",
                    }}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <List.Item.Meta
                      avatar={getNotificationIcon(notification.type)}
                      title={
                        <Space direction="vertical" size="small" style={{ width: "100%" }}>
                          <Typography.Text strong>{notification.title}</Typography.Text>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {notification.content}
                          </Typography.Text>
                          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                            {new Date(notification.sentAt).toLocaleString("vi-VN")}
                          </Typography.Text>
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ),
          },
        ]}
      />
      <div style={{ textAlign: "center", marginTop: 12 }}>
        <Button 
          type="link" 
          onClick={() => { setOpen(false); router.push("/console/profile"); }}
          style={{ color: "#1890ff", textDecoration: "underline" }}
        >
          Xem tất cả thông báo
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={notificationContent}
      title={null}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      overlayStyle={{ maxWidth: 400 }}
    >
      <Button
        type="text"
        icon={
          <Badge count={unreadCount} size="small" offset={[-5, 5]}>
            <BellOutlined style={{ fontSize: 20 }} />
          </Badge>
        }
      />
    </Popover>
  );
}
