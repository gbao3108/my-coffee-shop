import { useEffect } from "react";
import { data, Form, Link, redirect, useNavigation, useRevalidator } from "react-router";
import { accountForm, formText, requireAccount } from "../auth.server";
import { alertsForAccount, markAlertsRead } from "../notifications.server";
import { RecordsError, RecordsLayout } from "../records-layout";
import type { Route } from "./+types/notifications";
import "../operations.css";

export function meta() {
  return [{ title: "Thông báo | Mộc Coffee" }];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RecordsError error={error} />;
}

export async function loader({ request }: Route.LoaderArgs) {
  const { email, manager } = await requireAccount(request);
  const unreadOnly = new URL(request.url).searchParams.get("loc") === "chua-doc";
  const items = alertsForAccount(email, manager);
  const unread = items.filter((item) => !item.read);
  return { items: unreadOnly ? unread : items, unreadOnly, unread: unread.length, manager };
}

export async function action({ request }: Route.ActionArgs) {
  const { email, manager } = await requireAccount(request);
  const form = await accountForm(request);
  const items = alertsForAccount(email, manager);
  const id = formText(form, "notification");
  const intent = formText(form, "intent");
  if (intent !== "all" && (intent !== "one" || !items.some((item) => item.id === id))) {
    return data({ error: "Thông báo đã thay đổi. Vui lòng kiểm tra lại danh sách." }, { status: 409 });
  }
  const ids = intent === "all" ? items.filter((item) => !item.read).map((item) => item.id) : [id];
  if (ids.length) markAlertsRead(email, ids, manager);

  const unreadOnly = new URL(request.url).searchParams.get("loc") === "chua-doc";
  return redirect(unreadOnly ? "/thong-bao?loc=chua-doc" : "/thong-bao", 303);
}

export default function Notifications({ loaderData, actionData }: Route.ComponentProps) {
  const { items, unreadOnly, unread, manager } = loaderData;
  const busy = useNavigation().state !== "idle";
  const { revalidate, state } = useRevalidator();
  useEffect(() => {
    if (busy || state !== "idle") return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void revalidate();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [busy, revalidate, state]);
  return (
    <RecordsLayout manager={manager} unread={unread} title="Thông báo"
      description={manager ? "Cảnh báo từ kho và đơn hàng mới cần xử lý." : "Món mới vừa có trên thực đơn Mộc Coffee."}>
      <section className="menu-manager-panel" aria-label="Thông báo của bạn">
        <div className="menu-manager-panel-heading">
          <nav className="operations-filters" aria-label="Lọc thông báo">
            <Link to="/thong-bao" aria-current={!unreadOnly ? "page" : undefined}>Tất cả</Link>
            <Link to="/thong-bao?loc=chua-doc" aria-current={unreadOnly ? "page" : undefined}>Chưa đọc ({unread})</Link>
          </nav>
          {unread > 0 && <Form method="post">
            <button type="submit" name="intent" value="all" className="storefront-logout" disabled={busy}>
              Đánh dấu tất cả đã đọc
            </button>
          </Form>}
        </div>
        {actionData && <p role="alert" className="menu-manager-error">{actionData.error}</p>}
        {items.length ? (
          <ul className="operations-alerts">
            {items.map((item) => (
              <li key={item.id}>
                <div>
                  <p className="operations-source">{item.kind === "stock" ? "Kho" : item.kind === "menu" ? "Thực đơn" : "Đơn hàng"}</p>
                  <Link className="operations-alert-title" to={item.href}>{item.title}</Link>
                  <p>{item.detail}</p>
                </div>
                {item.read ? <span className="operations-read">Đã đọc</span> : (
                  <Form method="post">
                    <input type="hidden" name="notification" value={item.id} />
                    <button type="submit" name="intent" value="one" className="storefront-logout" disabled={busy}
                      aria-label={`Đánh dấu đã đọc: ${item.title}`}>Đánh dấu đã đọc</button>
                  </Form>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="records-empty">
          {unreadOnly ? "Bạn không có thông báo chưa đọc." : "Hiện chưa có thông báo."}
        </p>}
      </section>
    </RecordsLayout>
  );
}
