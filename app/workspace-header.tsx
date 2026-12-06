import { useEffect } from "react";
import { Form, Link, NavLink, useFetcher } from "react-router";
import { Brand } from "./brand";
import "./routes/storefront.css";

const managerLinks = [
  ["/quan-tri", "Quản trị"],
  ["/quan-ly-thuc-don", "Thực đơn"],
  ["/don-hang", "Đơn hàng"],
  ["/kho", "Kho"],
  ["/khach-hang", "Khách hàng"],
];

const customerLinks = [
  ["/danh-muc", "Thực đơn"],
  ["/dat-mon", "Đơn của tôi"],
];

export function WorkspaceHeader({ manager = true, unread }: { manager?: boolean; unread?: number }) {
  const { data, load } = useFetcher<{ unread: number }>();
  const hasUnreadCount = unread !== undefined;
  const count = unread ?? data?.unread ?? 0;
  useEffect(() => {
    if (hasUnreadCount) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void load("/thong-bao/so-chua-doc");
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [hasUnreadCount, load]);

  return (
    <header className="storefront-header">
      <Link className="workspace-brand" to="/trang-chu" aria-label="Mộc Coffee, trang chủ">
        <Brand />
      </Link>
      <nav className="workspace-nav" aria-label={manager ? "Không gian làm việc" : "Cửa hàng"}>
        {(manager ? managerLinks : customerLinks).map(([path, label]) => <NavLink key={path} to={path}>{label}</NavLink>)}
        <NavLink to="/thong-bao">Thông báo
          {count > 0 && <span className="workspace-unread" aria-label={`${count} chưa đọc`}>{count}</span>}
        </NavLink>
      </nav>
      <Form className="workspace-logout" method="post" action="/trang-chu">
        <button type="submit" className="storefront-logout">Đăng xuất</button>
      </Form>
    </header>
  );
}
