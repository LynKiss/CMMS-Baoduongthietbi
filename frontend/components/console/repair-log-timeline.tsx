"use client";

import { useState } from "react";
import {
  App,
  Avatar,
  Button,
  Empty,
  Form,
  Image,
  Input,
  Modal,
  Popconfirm,
  Space,
  Tag,
  Timeline,
  Tooltip,
  Typography,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  FileImageOutlined,
  HistoryOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { WorkOrderLogRecord } from "@/lib/cmms-types";

type RepairLogTimelineProps = {
  logs: WorkOrderLogRecord[];
  currentUserId?: string | null;
  currentUserRole?: string | null;
  onUpdate?: (logId: string, payload: { description: string; beforeImageUrl?: string; afterImageUrl?: string }) => Promise<void> | void;
  onDelete?: (logId: string) => Promise<void> | void;
};

export function RepairLogTimeline({
  logs,
  currentUserId,
  currentUserRole,
  onUpdate,
  onDelete,
}: RepairLogTimelineProps) {
  const { message } = App.useApp();
  const [editing, setEditing] = useState<WorkOrderLogRecord | null>(null);
  const [form] = Form.useForm();

  if (logs.length === 0) {
    return (
      <Empty
        description="Chưa có nhật ký sửa chữa nào"
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        style={{ padding: "32px 0" }}
      />
    );
  }

  const sorted = [...logs].sort(
    (a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()
  );

  const handleEditClick = (log: WorkOrderLogRecord) => {
    setEditing(log);
    form.setFieldsValue({
      description: log.description,
      beforeImageUrl: log.beforeImageUrl || "",
      afterImageUrl: log.afterImageUrl || "",
    });
  };

  const handleSubmit = async () => {
    if (!editing || !onUpdate) return;
    const values = await form.validateFields();
    try {
      await onUpdate(editing.id, values);
      message.success("Đã cập nhật nhật ký");
      setEditing(null);
      form.resetFields();
    } catch (err) {
      message.error((err as Error).message || "Cập nhật thất bại");
    }
  };

  return (
    <>
      <Timeline
        mode="left"
        items={sorted.map((log) => {
          const canEdit =
            !!onUpdate &&
            (currentUserRole === "ADMIN" || (currentUserId && log.userId === currentUserId));
          const canDelete =
            !!onDelete &&
            (currentUserRole === "ADMIN" || (currentUserId && log.userId === currentUserId));

          return {
            key: log.id,
            dot: (
              <div>
                <Avatar
                  size={28}
                  className="w-10 h-10"
                  style={{ background: "#184585" }}
                  icon={<HistoryOutlined />}
                />
              </div>
            ),
            label: (
              <Tooltip title={dayjs(log.loggedAt).format("DD/MM/YYYY HH:mm:ss")}>
                <Typography.Text strong>{dayjs(log.loggedAt).format("DD/MM HH:mm")}</Typography.Text>
                <br />
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {dayjs(log.loggedAt).fromNow ? dayjs(log.loggedAt).format("dddd") : ""}
                </Typography.Text>
              </Tooltip>
            ),
            children: (
              <div
                style={{
                  borderRadius: 12,
                  border: "1px solid var(--color-border, #f0f0f0)",
                  padding: 16,
                  background: "var(--color-surface, #fff)",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                  marginBottom: 8,
                }}
              >
                <Space wrap style={{ marginBottom: 8 }}>
                  <Avatar size="small" icon={<UserOutlined />} style={{ background: "#52c41a" }} />
                  <Typography.Text strong>{log.user?.name || "Kỹ thuật viên"}</Typography.Text>
                  {log.user?.role ? <Tag color="blue">{log.user.role}</Tag> : null}
                </Space>

                <Typography.Paragraph style={{ marginBottom: 12, whiteSpace: "pre-wrap" }}>
                  {log.description}
                </Typography.Paragraph>

                {(log.beforeImageUrl || log.afterImageUrl) && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: log.beforeImageUrl && log.afterImageUrl ? "1fr 1fr" : "1fr",
                      gap: 12,
                      marginBottom: 12,
                    }}
                  >
                    {log.beforeImageUrl ? (
                      <div>
                        <Tag color="orange" icon={<FileImageOutlined />} style={{ marginBottom: 6 }}>
                          Trước khi sửa
                        </Tag>
                        <Image
                          src={log.beforeImageUrl}
                          alt="before"
                          style={{ borderRadius: 8, maxHeight: 200, objectFit: "cover", width: "100%" }}
                          fallback="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/>"
                        />
                      </div>
                    ) : null}
                    {log.afterImageUrl ? (
                      <div>
                        <Tag color="green" icon={<FileImageOutlined />} style={{ marginBottom: 6 }}>
                          Sau khi sửa
                        </Tag>
                        <Image
                          src={log.afterImageUrl}
                          alt="after"
                          style={{ borderRadius: 8, maxHeight: 200, objectFit: "cover", width: "100%" }}
                          fallback="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/>"
                        />
                      </div>
                    ) : null}
                  </div>
                )}

                {(canEdit || canDelete) && (
                  <Space size={4}>
                    {canEdit ? (
                      <Button
                        size="small"
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => handleEditClick(log)}
                      >
                        Sửa
                      </Button>
                    ) : null}
                    {canDelete ? (
                      <Popconfirm
                        title="Xoá nhật ký này?"
                        description="Hành động này không thể hoàn tác."
                        okText="Xoá"
                        cancelText="Huỷ"
                        okButtonProps={{ danger: true }}
                        onConfirm={async () => {
                          try {
                            await onDelete?.(log.id);
                            message.success("Đã xoá nhật ký");
                          } catch (err) {
                            message.error((err as Error).message || "Xoá thất bại");
                          }
                        }}
                      >
                        <Button size="small" type="text" danger icon={<DeleteOutlined />}>
                          Xoá
                        </Button>
                      </Popconfirm>
                    ) : null}
                  </Space>
                )}
              </div>
            ),
          };
        })}
      />

      <Modal
        open={!!editing}
        title="Sửa nhật ký sửa chữa"
        onCancel={() => {
          setEditing(null);
          form.resetFields();
        }}
        onOk={() => void handleSubmit()}
        okText="Lưu thay đổi"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="description"
            label="Nội dung công việc"
            rules={[{ required: true, message: "Nhập nội dung" }]}
          >
            <Input.TextArea rows={5} />
          </Form.Item>
          <Form.Item name="beforeImageUrl" label="URL ảnh trước">
            <Input placeholder="https://..." />
          </Form.Item>
          <Form.Item name="afterImageUrl" label="URL ảnh sau">
            <Input placeholder="https://..." />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
