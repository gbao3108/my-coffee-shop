import { Link } from "react-router";
import { requireManager } from "../auth.server";
import { operationalAlerts } from "../notifications.server";
import { countPreparingOrders } from "../orders.server";
import { RecordsError, RecordsLayout } from "../records-layout";
import { countCustomers } from "../records.server";
import type { Route } from "./+types/admin";
import "../operations.css";

export function meta() {
  return [{ title: "Quản trị | Mộc Coffee" }];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RecordsError error={error} />;
}

export async function loader({ request }: Route.LoaderArgs) {
  const { email } = await requireManager(request);
  const { items, orders, stock } = operationalAlerts(email);
  const unread = items.filter((item) => !item.read);
  return {
    newOrders: orders,
    preparing: countPreparingOrders(),
    stock,
    customers: countCustomers(),
    unread: unread.length,
    highlights: unread.slice(0, 3),
  };
}

export default function Admin({ loaderData }: Route.ComponentProps) {
  const { newOrders, preparing, stock, customers, unread, highlights } = loaderData;
  const metrics = [
    { name: "Đơn mới", value: newOrders, href: "/don-hang?trang-thai=new" },
    { name: "Đang pha chế", value: preparing, href: "/don-hang?trang-thai=preparing" },
    { name: "Mặt hàng cần bổ sung", value: stock, href: "/kho" },
    { name: "Hồ sơ khách hàng", value: customers, href: "/khach-hang" },
  ];

  return (
    <RecordsLayout title="Quản trị" description="Theo dõi công việc đang chờ xử lý tại Mộc Coffee.">
      <section className="operations-metrics" aria-label="Tổng quan cửa hàng">
        {metrics.map(({ name, value, href }) => (
          <Link key={name} to={href}>
            <span>{name}</span>
            <span className="operations-value">{value.toLocaleString("vi-VN")}</span>
            <span className="operations-arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </section>
      <div className="menu-manager-grid">
        <section className="menu-manager-panel" aria-labelledby="admin-alerts">
          <div className="menu-manager-panel-heading">
            <h2 id="admin-alerts">Thông báo chưa đọc</h2>
            <Link to="/thong-bao?loc=chua-doc" className="menu-manager-link">Xem tất cả ({unread})</Link>
          </div>
          {highlights.length ? (
            <ul className="menu-manager-list records-list">
              {highlights.map((item) => <li key={item.id}>
                <Link to={item.href}><span>{item.title}<small>{item.detail}</small></span></Link>
              </li>)}
            </ul>
          ) : <p className="records-empty">Bạn không có thông báo chưa đọc.</p>}
        </section>
        <section className="menu-manager-panel" aria-labelledby="admin-shortcuts">
          <h2 id="admin-shortcuts">Thao tác nhanh</h2>
          <ul className="menu-manager-list operations-shortcuts">
            <li><Link to="/don-hang">Tạo đơn hàng <span aria-hidden="true">↗</span></Link></li>
            <li><Link to="/quan-ly-thuc-don">Chỉnh sửa thực đơn <span aria-hidden="true">↗</span></Link></li>
            <li><Link to="/kho#stock-form">Thêm mặt hàng vào kho <span aria-hidden="true">↗</span></Link></li>
            <li><Link to="/khach-hang#customer-form">Thêm khách hàng <span aria-hidden="true">↗</span></Link></li>
          </ul>
        </section>
      </div>
    </RecordsLayout>
  );
}
