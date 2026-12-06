import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/login.tsx"),
  route("dang-ky", "routes/register.tsx"),
  route("trang-chu", "routes/storefront.tsx"),
  route("danh-muc", "routes/home.tsx"),
  route("quan-ly-thuc-don", "routes/manage-menu.tsx"),
  route("don-hang", "routes/orders.tsx"),
  route("kho", "routes/inventory.tsx"),
  route("khach-hang", "routes/customers.tsx"),
  route("quan-tri", "routes/admin.tsx"),
  route("thong-bao", "routes/notifications.tsx"),
  route("thong-bao/so-chua-doc", "routes/notification-count.ts"),
  route("dat-mon", "routes/customer-orders.tsx"),
] satisfies RouteConfig;
