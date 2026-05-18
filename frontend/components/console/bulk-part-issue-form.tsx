"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Input,
  InputNumber,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { SearchSelect } from "@/components/search-select";
import { PartRecord } from "@/lib/cmms-types";

type IssueLine = {
  rowId: string;
  partId?: string;
  quantity: number;
  notes?: string;
};

type BulkPartIssueFormProps = {
  open: boolean;
  parts: PartRecord[];
  workOrderCode?: string;
  onCancel: () => void;
  onSubmit: (lines: { partId: string; quantity: number; notes?: string }[]) => Promise<void> | void;
};

const newRow = (): IssueLine => ({
  rowId: Math.random().toString(36).slice(2, 10),
  quantity: 1,
});

export function BulkPartIssueForm({
  open,
  parts,
  workOrderCode,
  onCancel,
  onSubmit,
}: BulkPartIssueFormProps) {
  const { message } = App.useApp();
  const [lines, setLines] = useState<IssueLine[]>([newRow()]);
  const [submitting, setSubmitting] = useState(false);

  const partsById = useMemo(() => {
    const map = new Map<string, PartRecord>();
    parts.forEach((part) => map.set(part.id, part));
    return map;
  }, [parts]);

  const handleChange = (rowId: string, patch: Partial<IssueLine>) => {
    setLines((prev) => prev.map((line) => (line.rowId === rowId ? { ...line, ...patch } : line)));
  };

  const handleRemove = (rowId: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((line) => line.rowId !== rowId) : prev));
  };

  const handleAdd = () => setLines((prev) => [...prev, newRow()]);

  const totalCost = lines.reduce((sum, line) => {
    if (!line.partId) return sum;
    const part = partsById.get(line.partId);
    if (!part) return sum;
    return sum + Number(part.averageUnitCost || 0) * Number(line.quantity || 0);
  }, 0);

  const stockIssues = lines
    .map((line) => {
      if (!line.partId) return null;
      const part = partsById.get(line.partId);
      if (!part) return null;
      const qty = Number(line.quantity || 0);
      if (qty <= 0) return `Số lượng cho ${part.name} phải lớn hơn 0`;
      if (qty > part.stockOnHand)
        return `${part.name} không đủ tồn (còn ${part.stockOnHand}, cần ${qty})`;
      return null;
    })
    .filter(Boolean) as string[];

  const usedPartIds = new Set(lines.map((line) => line.partId).filter(Boolean) as string[]);

  const handleSubmit = async () => {
    const validLines = lines.filter((line) => line.partId && line.quantity > 0);
    if (validLines.length === 0) {
      message.error("Vui lòng chọn ít nhất một vật tư");
      return;
    }
    if (stockIssues.length > 0) {
      message.error(stockIssues[0]);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(
        validLines.map((line) => ({
          partId: line.partId!,
          quantity: line.quantity,
          notes: line.notes,
        }))
      );
      setLines([newRow()]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setLines([newRow()]);
    onCancel();
  };

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      onOk={() => void handleSubmit()}
      okText={`Xuất ${lines.filter((l) => l.partId).length} dòng`}
      cancelText="Huỷ"
      okButtonProps={{
        loading: submitting,
        disabled: stockIssues.length > 0 || lines.every((l) => !l.partId),
      }}
      width={920}
      title={
        <Space>
          <Typography.Text strong>Xuất vật tư cho lệnh</Typography.Text>
          {workOrderCode ? <Tag color="processing">{workOrderCode}</Tag> : null}
        </Space>
      }
      destroyOnHidden
    >
      {stockIssues.length > 0 ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message="Có dòng chưa hợp lệ"
          description={stockIssues.map((msg) => (
            <div key={msg}>• {msg}</div>
          ))}
        />
      ) : null}

      <Card size="small" style={{ marginBottom: 12 }}>
        <Table<IssueLine>
          rowKey="rowId"
          size="small"
          pagination={false}
          dataSource={lines}
          locale={{ emptyText: <Empty description="Chưa có dòng nào" /> }}
          columns={[
            {
              title: "Vật tư",
              dataIndex: "partId",
              width: 320,
              render: (_value, row) => (
                <SearchSelect
                  style={{ width: "100%" }}
                  placeholder="Tìm theo mã/tên vật tư"
                  options={parts
                    .filter((part) => part.isActive)
                    .map((part) => ({
                      value: part.id,
                      label: `${part.partCode} · ${part.name} (tồn ${part.stockOnHand})`,
                      disabled: usedPartIds.has(part.id) && part.id !== row.partId,
                    }))}
                  value={row.partId}
                  onChange={(value) => handleChange(row.rowId, { partId: value as string })}
                />
              ),
            },
            {
              title: "Tồn",
              width: 90,
              render: (_v, row) => {
                if (!row.partId) return "—";
                const part = partsById.get(row.partId);
                if (!part) return "—";
                const low = part.stockOnHand <= part.reorderPoint;
                return (
                  <Tag color={low ? "orange" : "green"}>
                    {part.stockOnHand} {part.unit}
                  </Tag>
                );
              },
            },
            {
              title: "Số lượng",
              dataIndex: "quantity",
              width: 130,
              render: (_v, row) => (
                <InputNumber
                  min={1}
                  value={row.quantity}
                  style={{ width: "100%" }}
                  onChange={(value) => handleChange(row.rowId, { quantity: Number(value || 0) })}
                />
              ),
            },
            {
              title: "Đơn giá",
              width: 130,
              render: (_v, row) => {
                if (!row.partId) return "—";
                const part = partsById.get(row.partId);
                if (!part) return "—";
                return new Intl.NumberFormat("vi-VN").format(Number(part.averageUnitCost || 0));
              },
            },
            {
              title: "Thành tiền",
              width: 140,
              render: (_v, row) => {
                if (!row.partId) return "—";
                const part = partsById.get(row.partId);
                if (!part) return "—";
                const value = Number(part.averageUnitCost || 0) * Number(row.quantity || 0);
                return (
                  <Typography.Text strong>
                    {new Intl.NumberFormat("vi-VN").format(value)} đ
                  </Typography.Text>
                );
              },
            },
            {
              title: "Ghi chú",
              dataIndex: "notes",
              render: (_v, row) => (
                <Input
                  placeholder="Tuỳ chọn"
                  value={row.notes}
                  onChange={(event) => handleChange(row.rowId, { notes: event.target.value })}
                />
              ),
            },
            {
              title: "",
              width: 60,
              render: (_v, row) => (
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  disabled={lines.length === 1}
                  onClick={() => handleRemove(row.rowId)}
                />
              ),
            },
          ]}
        />
        <Button
          type="dashed"
          block
          icon={<PlusOutlined />}
          onClick={handleAdd}
          style={{ marginTop: 12 }}
        >
          Thêm dòng vật tư
        </Button>
      </Card>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 12px",
          background: "var(--color-surface-muted, #fafafa)",
          borderRadius: 12,
        }}
      >
        <Typography.Text type="secondary">
          {lines.filter((l) => l.partId).length} dòng · Tổng chi phí dự kiến
        </Typography.Text>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {new Intl.NumberFormat("vi-VN").format(totalCost)} đ
        </Typography.Title>
      </div>
    </Modal>
  );
}
