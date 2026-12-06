import { randomUUID } from "node:crypto";
import { OrderForm } from "../order-form";
import { data, Form, isRouteErrorResponse, Link, redirect, useNavigation } from "react-router";
import { accountForm, formText, requireManager } from "../auth.server";
import { WorkspaceHeader } from "../workspace-header";
import { formatOrderMoney, formatOrderTime, orderStatuses, orderTransitions, type OrderStatus } from "../orders";
import { changeOrderStatus, findOrder, getOrderMenu, listOrders, submitOrder } from "../orders.server";
import type { Route } from "./+types/orders";
import "./storefront.css";
import "./manage-menu.css";
import "./orders.css";

const ordersPath = "/don-hang";
const isStatus = (value: string): value is OrderStatus => Object.hasOwn(orderStatuses, value);

export function meta() {
  return [{ title: "Đơn hàng | Mộc Coffee" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireManager(request);
  const search = new URL(request.url).searchParams;
  const filter = search.get("trang-thai") ?? "";
  const status = isStatus(filter) ? filter : "";
  const requestedPage = Number(search.get("trang"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1000000 ? requestedPage : 1;
  const number = search.get("don");
  const selected = number ? findOrder(Number(number)) : null;
  if (number && !selected) throw new Response("Không tìm thấy đơn hàng.", { status: 404 });
  const orders = listOrders(status, page);
  return {
    selected, status, page, orders: orders.slice(0, 20), hasNext: orders.length > 20,
    menu: selected ? [] : getOrderMenu(),
    requestId: selected ? "" : randomUUID(),
  };
}

export async function action({ request }: Route.ActionArgs) {
  await requireManager(request);
  const form = await accountForm(request);
  const intent = formText(form, "intent");

  if (intent === "status") {
    const number = Number(formText(form, "number"));
    const current = formText(form, "current");
    const next = formText(form, "next");
    if (!Number.isSafeInteger(number) || number < 1 || !isStatus(current) || !isStatus(next)) {
      return data({ error: "Trạng thái đơn không hợp lệ." }, { status: 400 });
    }
    if (!changeOrderStatus(number, current, next)) {
      return data({ error: "Đơn đã thay đổi hoặc không thể chuyển sang trạng thái này." }, { status: 409 });
    }
    return redirect(ordersPath + new URL(request.url).search, 303);
  }

  if (intent !== "create") return data({ error: "Thao tác không hợp lệ." }, { status: 400 });

  const number = submitOrder(form);
  if (typeof number !== "number") return number;
  return redirect(`${ordersPath}?don=${number}`, 303);
}

function orderLink(status: string, page: number, number?: number) {
  const search = new URLSearchParams();
  if (status) search.set("trang-thai", status);
  if (page > 1) search.set("trang", String(page));
  if (number) search.set("don", String(number));
  return search.size ? `${ordersPath}?${search}` : ordersPath;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const message = isRouteErrorResponse(error) && typeof error.data === "string"
    ? error.data : "Không thể tải đơn hàng.";
  return (
    <main className="storefront-main">
      <h1>{message}</h1>
      <Link to="/trang-chu" className="menu-manager-link">Về trang chủ</Link>
    </main>
  );
}

export default function Orders({ loaderData, actionData }: Route.ComponentProps) {
  const { selected, status, page, orders, hasNext, menu, requestId } = loaderData;
  const busy = useNavigation().state !== "idle";
  return (
    <>
      <WorkspaceHeader />
      <main className="storefront-main menu-manager orders-page">
        <div className="page-heading"><h1>Đơn hàng<span>.</span></h1></div>
        <div className="menu-manager-grid">
          <section className="menu-manager-panel" aria-labelledby="orders-list">
            <div className="menu-manager-panel-heading">
              <h2 id="orders-list">Danh sách đơn</h2>
              <Link to={orderLink(status, page) + "#order-title"} className="storefront-logout">Tạo đơn</Link>
            </div>
            <nav className="orders-filters" aria-label="Lọc trạng thái đơn">
              <Link to={ordersPath} aria-current={!status ? "page" : undefined}>Tất cả</Link>
              {Object.entries(orderStatuses).map(([value, label]) => (
                <Link key={value} to={orderLink(value, 1)} aria-current={status === value ? "page" : undefined}>{label}</Link>
              ))}
            </nav>
            {orders.length === 0 && <p className="orders-muted">Chưa có đơn hàng trong danh sách này.</p>}
            <ul className="menu-manager-list">
              {orders.map((order) => (
                <li key={order.number}>
                  <Link to={orderLink(status, page, order.number) + "#order-title"} aria-current={selected?.number === order.number ? "page" : undefined}>
                    <span>Đơn #{order.number}<small>{formatOrderTime(order.createdAt)}</small></span>
                    <span className="orders-list-price">{formatOrderMoney(order.total)}<small>{orderStatuses[order.status]}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
            {(page > 1 || hasNext) && <nav className="orders-pagination" aria-label="Trang danh sách đơn">
              {page > 1 && <Link className="menu-manager-link" to={orderLink(status, page - 1)}>Trang trước</Link>}
              {hasNext && <Link className="menu-manager-link" to={orderLink(status, page + 1)}>Trang sau</Link>}
            </nav>}
          </section>
          <section className="menu-manager-panel" aria-labelledby="order-title">
            <div className="menu-manager-panel-heading">
              <h2 id="order-title">{selected ? `Đơn #${selected.number}` : "Tạo đơn hàng"}</h2>
              {selected && <span className="orders-badge">{orderStatuses[selected.status]}</span>}
            </div>
            {actionData && <p role="alert" className="menu-manager-error">{actionData.error}</p>}
            {selected ? (
              <>
                <p className="orders-muted">{formatOrderTime(selected.createdAt)}</p>
                {selected.customerEmail && <p className="orders-muted">Khách đặt qua ứng dụng · {selected.customerEmail}</p>}
                <ul className="orders-lines">
                  {selected.lines.map((line) => (
                    <li key={line.id}><span>{line.name}<small>{line.quantity} × {formatOrderMoney(line.price)}</small></span>
                      <strong>{formatOrderMoney(line.quantity * line.price)}</strong>
                    </li>
                  ))}
                </ul>
                {selected.note && <p className="orders-note"><strong>Ghi chú</strong> {selected.note}</p>}
                <p className="orders-total"><span>Tổng tiền</span><strong>{formatOrderMoney(selected.total)}</strong></p>
                {orderTransitions[selected.status].length > 0 && (
                  <Form method="post" className="orders-status-form">
                    <input type="hidden" name="intent" value="status" />
                    <input type="hidden" name="number" value={selected.number} />
                    <input type="hidden" name="current" value={selected.status} />
                    {orderTransitions[selected.status].map((next) => (
                      <button key={next} type="submit" name="next" value={next} disabled={busy}
                        className={next === "cancelled" ? "storefront-logout order-cancel" : "storefront-menu"}>
                        {next === "cancelled" ? "Hủy đơn" : next === "preparing" ? "Bắt đầu pha chế" : "Hoàn tất đơn"}
                      </button>
                    ))}
                  </Form>
                )}
              </>
            ) : <OrderForm menu={menu} requestId={requestId} busy={busy} />}
          </section>
        </div>
      </main>
    </>
  );
}
