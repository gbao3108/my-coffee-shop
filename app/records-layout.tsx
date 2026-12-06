import type { ReactNode } from "react";
import { isRouteErrorResponse, Link } from "react-router";
import { WorkspaceHeader } from "./workspace-header";
import "./routes/storefront.css";
import "./routes/manage-menu.css";
import "./records.css";

export function RecordsLayout({ title, description, saved = false, manager = true, unread, children }: {
  title: string;
  description: string;
  saved?: boolean;
  manager?: boolean;
  unread?: number;
  children: ReactNode;
}) {
  return (
    <>
      <WorkspaceHeader manager={manager} unread={unread} />
      <main className="storefront-main menu-manager records-page">
        <div className="page-heading">
          <div><h1>{title}<span>.</span></h1><p>{description}</p></div>
        </div>
        {saved && <p role="status" className="records-feedback">Đã lưu thay đổi.</p>}
        {children}
      </main>
    </>
  );
}

export function RecordsError({ error }: { error: unknown }) {
  const message = isRouteErrorResponse(error) && typeof error.data === "string"
    ? error.data : "Không thể tải dữ liệu. Vui lòng thử lại.";
  return (
    <main className="storefront-main">
      <h1>{message}</h1>
      <Link to="/trang-chu" className="menu-manager-link">Về trang chủ</Link>
    </main>
  );
}

export function normalizeSearch(value: string) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}
