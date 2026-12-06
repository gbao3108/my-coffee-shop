export const orderStatuses = {
  new: "Đơn mới",
  preparing: "Đang pha chế",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
} as const;

export type OrderStatus = keyof typeof orderStatuses;

export const orderTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const formatOrderMoney = (value: number) => new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
}).format(value);

export const formatOrderTime = (value: number) => new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
}).format(value);
