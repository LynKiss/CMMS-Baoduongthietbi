import dayjs, { Dayjs } from "dayjs";

export type DateRangeValue = [Dayjs | null, Dayjs | null] | null;

export const matchesKeyword = (value: string, keyword: string) =>
  value.toLowerCase().includes(keyword.trim().toLowerCase());

export const matchesDateRange = (value?: string, range?: DateRangeValue) => {
  if (!range || (!range[0] && !range[1])) {
    return true;
  }

  if (!value) {
    return false;
  }

  const date = dayjs(value);
  if (!date.isValid()) {
    return false;
  }

  const [from, to] = range;
  if (from && date.isBefore(from.startOf("day"))) {
    return false;
  }
  if (to && date.isAfter(to.endOf("day"))) {
    return false;
  }

  return true;
};
