"use client";

import { DatePicker, Input, Select, Space } from "antd";
import { DateRangeValue } from "@/lib/list-filters";

type StatusOption = {
  value: string;
  label: string;
};

type ListFilterToolbarProps = {
  keyword: string;
  onKeywordChange: (value: string) => void;
  status?: string;
  onStatusChange?: (value?: string) => void;
  statusOptions?: StatusOption[];
  createdRange: DateRangeValue;
  onCreatedRangeChange: (value: DateRangeValue) => void;
  updatedRange: DateRangeValue;
  onUpdatedRangeChange: (value: DateRangeValue) => void;
  searchPlaceholder?: string;
};

export function ListFilterToolbar({
  keyword,
  onKeywordChange,
  status,
  onStatusChange,
  statusOptions = [],
  createdRange,
  onCreatedRangeChange,
  updatedRange,
  onUpdatedRangeChange,
  searchPlaceholder = "Tìm kiếm",
}: ListFilterToolbarProps) {
  return (
    <Space wrap style={{ marginBottom: 16 }}>
      <Input.Search
        allowClear
        placeholder={searchPlaceholder}
        value={keyword}
        onChange={(event) => onKeywordChange(event.target.value)}
        style={{ width: 280 }}
      />

      {onStatusChange ? (
        <Select
          allowClear
          placeholder="Lọc theo trạng thái"
          value={status}
          onChange={(value) => onStatusChange(value)}
          options={statusOptions}
          style={{ width: 220 }}
        />
      ) : null}

      <DatePicker.RangePicker
        placeholder={["Ngày thêm từ", "Ngày thêm đến"]}
        value={createdRange}
        onChange={(value) => onCreatedRangeChange((value as DateRangeValue) ?? null)}
      />

      <DatePicker.RangePicker
        placeholder={["Ngày sửa từ", "Ngày sửa đến"]}
        value={updatedRange}
        onChange={(value) => onUpdatedRangeChange((value as DateRangeValue) ?? null)}
      />
    </Space>
  );
}
