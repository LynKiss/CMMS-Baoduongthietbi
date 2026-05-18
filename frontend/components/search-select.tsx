"use client";

import { Select, SelectProps } from "antd";

type SearchSelectOption = {
  value: string;
  label: string;
};

type SearchSelectProps = {
  options: SearchSelectOption[];
  placeholder?: string;
} & Omit<SelectProps, "options">;

export function SearchSelect({
  options,
  placeholder = "Nhập để tìm kiếm",
  ...props
}: SearchSelectProps) {
  return (
    <Select
      showSearch
      allowClear
      optionFilterProp="label"
      placeholder={placeholder}
      options={options}
      filterOption={(input, option) =>
        String(option?.label ?? "")
          .toLowerCase()
          .includes(input.toLowerCase())
      }
      {...props}
    />
  );
}
