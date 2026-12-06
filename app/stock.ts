export const stockLabels = { stocked: "Đủ tồn", low: "Sắp hết", empty: "Hết hàng" };

export const formatQuantity = (value: number) => value.toLocaleString("vi-VN", { maximumFractionDigits: 3 });

export function stockLevel({ quantity, minimum }: { quantity: number; minimum: number }) {
  if (quantity === 0) return "empty";
  return quantity <= minimum ? "low" : "stocked";
}
