"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table, Tag } from "antd";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AssetRecord, PaginatedResponse, ScheduleRecord } from "@/lib/cmms-types";
import { SearchSelect } from "@/components/search-select";
import { ListFilterToolbar } from "@/components/list-filter-toolbar";
import { DateRangeValue, matchesDateRange, matchesKeyword } from "@/lib/list-filters";

export default function LichBaoTriPage() {
  const { message } = App.useApp();
  const token = authStorage.getToken();
  const searchParams = useSearchParams();
  const initialOpenCreate = searchParams.get("openCreate") === "1";
  const initialAssetId = searchParams.get("assetId") || undefined;
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [open, setOpen] = useState(initialOpenCreate);
  const [form] = Form.useForm();
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>();
  const [createdRange, setCreatedRange] = useState<DateRangeValue>(null);
  const [updatedRange, setUpdatedRange] = useState<DateRangeValue>(null);

  const loadData = async () => {
    if (!token) return;
    const [scheduleResult, assetResult] = await Promise.all([
      apiRequest<ScheduleRecord[]>("/schedules", { token }),
      apiRequest<PaginatedResponse<AssetRecord>>("/assets?limit=100", { token }),
    ]);
    setSchedules(scheduleResult);
    setAssets(assetResult.data);
  };

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiRequest<ScheduleRecord[]>("/schedules", { token }),
      apiRequest<PaginatedResponse<AssetRecord>>("/assets?limit=100", { token }),
    ]).then(([scheduleResult, assetResult]) => {
      setSchedules(scheduleResult);
      setAssets(assetResult.data);
    });
  }, [token]);

  const filteredSchedules = useMemo(
    () =>
      schedules.filter((schedule) => {
        const searchable = [schedule.title, schedule.asset?.name || "", schedule.scheduleType, schedule.frequencyUnit]
          .join(" ")
          .toLowerCase();
        const normalizedStatus = schedule.isActive ? "ACTIVE" : "INACTIVE";
        return (
          (!keyword || matchesKeyword(searchable, keyword)) &&
          (!statusFilter || normalizedStatus === statusFilter) &&
          matchesDateRange(schedule.createdAt, createdRange) &&
          matchesDateRange(schedule.updatedAt, updatedRange)
        );
      }),
    [schedules, keyword, statusFilter, createdRange, updatedRange]
  );

  const createSchedule = async () => {
    if (!token) return;
    const values = await form.validateFields();
    await apiRequest("/schedules", { method: "POST", token, body: values });
    message.success("Tạo lịch bảo trì thành công");
    setOpen(false);
    form.resetFields();
    await loadData();
  };

  const generateWorkOrder = async (schedule: ScheduleRecord) => {
    if (!token) return;
    await apiRequest(`/schedules/${schedule.id}/generate-work-order`, { method: "POST", token, body: {} });
    message.success("Đã sinh Work Order PM");
  };

  return (
    <Card title="Lịch bảo trì định kỳ" extra={<Button type="primary" onClick={() => setOpen(true)}>Tạo lịch</Button>}>
      <ListFilterToolbar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: "ACTIVE", label: "Đang hoạt động" },
          { value: "INACTIVE", label: "Ngưng sử dụng" },
        ]}
        createdRange={createdRange}
        onCreatedRangeChange={setCreatedRange}
        updatedRange={updatedRange}
        onUpdatedRangeChange={setUpdatedRange}
        searchPlaceholder="Tìm theo tiêu đề lịch, tài sản, loại lịch"
      />

      <Table
        rowKey="id"
        dataSource={filteredSchedules}
        columns={[
          { title: "Tiêu đề", dataIndex: "title" },
          { title: "Tài sản", render: (_, record) => record.asset?.name ?? record.assetId },
          { title: "Loại lịch", dataIndex: "scheduleType", render: (value: string) => <Tag>{value}</Tag> },
          { title: "Tần suất", render: (_, record) => `${record.frequencyValue} ${record.frequencyUnit}` },
          { title: "Ngày đến hạn", dataIndex: "nextDueDate" },
          {
            title: "Thao tác",
            render: (_, record: ScheduleRecord) => (
              <Space>
                <Button>
                  <Link href={`/console/lich-bao-tri/${record.id}`}>Chi tiết</Link>
                </Button>
                <Button onClick={() => void generateWorkOrder(record)}>Sinh Work Order</Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal open={open} title="Tạo lịch bảo trì" onCancel={() => setOpen(false)} onOk={() => void createSchedule()} destroyOnHidden>
        <Form form={form} layout="vertical" initialValues={{ assetId: initialAssetId }}>
          <Form.Item name="assetId" label="Tài sản" rules={[{ required: true }]}>
            <SearchSelect
              options={assets.map((item) => ({ value: item.id, label: `${item.assetCode} - ${item.name}` }))}
              placeholder="Nhập mã hoặc tên tài sản"
            />
          </Form.Item>
          <Form.Item name="title" label="Tiêu đề lịch" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="scheduleType" label="Loại lịch" rules={[{ required: true }]}>
            <Select options={[
              { value: "TIME_BASED", label: "Theo thời gian" },
              { value: "METER_BASED", label: "Theo giờ chạy" },
            ]} />
          </Form.Item>
          <Form.Item name="frequencyValue" label="Giá trị tần suất" rules={[{ required: true }]}><InputNumber min={1} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="frequencyUnit" label="Đơn vị tần suất" rules={[{ required: true }]}>
            <Select options={["DAY", "WEEK", "MONTH", "QUARTER", "YEAR", "RUN_HOUR"].map((value) => ({ value, label: value }))} />
          </Form.Item>
          <Form.Item name="nextDueDate" label="Ngày đến hạn kế tiếp"><Input type="date" /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
