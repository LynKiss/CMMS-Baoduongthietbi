"use client";

import { Tag } from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import { WorkOrderStatus } from "@/lib/cmms-types";

type StatusMeta = {
  label: string;
  color: string;
  icon: ReactNode;
};

const STATUS_META: Record<WorkOrderStatus, StatusMeta> = {
  OPEN: { label: "Đang mở", color: "blue", icon: <ClockCircleOutlined /> },
  PLANNED: { label: "Đã lập kế hoạch", color: "cyan", icon: <ClockCircleOutlined /> },
  SCHEDULED: { label: "Đã lên lịch", color: "purple", icon: <ClockCircleOutlined /> },
  IN_PROGRESS: { label: "Đang thực hiện", color: "gold", icon: <PlayCircleOutlined /> },
  COMPLETED: { label: "Hoàn thành", color: "green", icon: <CheckCircleOutlined /> },
  VERIFIED: { label: "Đã nghiệm thu", color: "success", icon: <SafetyCertificateOutlined /> },
  CLOSED: { label: "Đã đóng", color: "default", icon: <PauseCircleOutlined /> },
  CANCELLED: { label: "Đã huỷ", color: "red", icon: <CloseCircleOutlined /> },
};

export function WorkOrderStatusTag({ status }: { status: WorkOrderStatus | string }) {
  const meta = STATUS_META[status as WorkOrderStatus] ?? {
    label: status,
    color: "default",
    icon: <ClockCircleOutlined />,
  };

  return (
    <Tag color={meta.color} icon={meta.icon} style={{ fontWeight: 600 }}>
      {meta.label}
    </Tag>
  );
}

export function WorkOrderTypeTag({ type }: { type: "PM" | "CM" | string }) {
  if (type === "PM") {
    return (
      <Tag color="geekblue" style={{ fontWeight: 600 }}>
        PM - Bảo trì định kỳ
      </Tag>
    );
  }
  if (type === "CM") {
    return (
      <Tag color="volcano" style={{ fontWeight: 600 }}>
        CM - Sửa chữa khắc phục
      </Tag>
    );
  }
  return <Tag>{type}</Tag>;
}

export const WORK_ORDER_STATUS_LABEL = Object.fromEntries(
  (Object.keys(STATUS_META) as WorkOrderStatus[]).map((key) => [key, STATUS_META[key].label])
) as Record<WorkOrderStatus, string>;
