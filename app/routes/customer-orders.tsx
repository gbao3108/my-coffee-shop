import { data, Link, redirect } from "react-router";
import { accountForm, formText, requireAccount } from "../auth.server";
import { formatOrderMoney, formatOrderTime, orderStatuses } from "../orders";
import { findOrder, listCustomerOrders, submitOrder } from "../orders.server";
import { RecordsError, RecordsLayout } from "../records-layout";
import type { Route } from "./+types/customer-orders";
import "./orders.css";

export function meta() {
  return [{ title: "Đơn của tôi | Mộc Coffee" }];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RecordsError error={error} />;
}

export async function loader({ request }: Route.LoaderArgs) {
  const { email, manager } = await requireAccount(request);
  if (manager) throw redirect("/don-hang");
  const search = new URL(request.url).searchParams;
  const number = search.get("don");
  const selected = number === null ? null : findOrder(Number(number), email);
  if (number !== null && !selected) throw new Response("Không tìm thấy đơn hàng.", { status: 404 });
  return {
    orders: listCustomerOrders(email), selected, placed: search.has("da-dat"),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const { email, manager } = await requireAccount(request);
  if (manager) throw redirect("/don-hang");
  const form = await accountForm(request);
  if (formText(form, "intent") !== "create") return data({ error: "Thao tác không hợp lệ." }, { status: 400 });
  const number = submitOrder(form, email);
  return typeof number === "number" ? redirect(`/dat-mon?don=${number}&da-dat=1#customer-order`, 303) : number;
}

export default function CustomerOrders({ loaderData }: Route.ComponentProps) {
  const { orders, selected, placed } = loaderData;
  return (
    <RecordsLayout manager={false} title="Đơn của tôi" description="Theo dõi trạng thái và xem chi tiết các đơn đã gửi.">
      <div className="menu-manager-grid">
        <section className="menu-manager-panel" aria-labelledby="customer-history">
          <div className="menu-manager-panel-heading">
            <h2 id="customer-history">Đơn của bạn</h2>
            <Link className="storefront-logout" to="/danh-muc">Đặt món mới</Link>
          </div>
          {orders.length ? <ul className="menu-manager-list">
            {orders.map((order) => <li key={order.number}>
              <Link to={`?don=${order.number}#customer-order`}
                aria-current={selected?.number === order.number ? "page" : undefined}>
                <span>Đơn #{order.number}<small>{formatOrderTime(order.createdAt)}</small></span>
                <span className="orders-list-price">{formatOrderMoney(order.total)}<small>{orderStatuses[order.status]}</small></span>
              </Link>
            </li>)}
          </ul> : <p className="records-empty">Bạn chưa có đơn hàng.</p>}
        </section>
        <section className="menu-manager-panel" aria-labelledby="customer-order">
          <div className="menu-manager-panel-heading">
            <h2 id="customer-order">{selected ? `Đơn #${selected.number}` : "Chi tiết đơn"}</h2>
            {selected && <span className="orders-badge">{orderStatuses[selected.status]}</span>}
          </div>
          {placed && selected && <p role="status" className="orders-muted">Đã gửi đơn đến Mộc Coffee.</p>}
          {selected ? <>
            <ul className="orders-lines">
              {selected.lines.map((line) => <li key={line.id}>
                <span>{line.name}<small>{line.quantity} × {formatOrderMoney(line.price)}</small></span>
                <strong>{formatOrderMoney(line.quantity * line.price)}</strong>
              </li>)}
            </ul>
            {selected.note && <p className="orders-note"><strong>Ghi chú</strong> {selected.note}</p>}
            <p className="orders-total"><span>Tổng tiền</span><strong>{formatOrderMoney(selected.total)}</strong></p>
          </> : <p className="records-empty">{orders.length
            ? "Chọn một đơn trong danh sách để xem chi tiết."
            : "Bạn có thể đặt món trực tiếp tại thực đơn."}</p>}
        </section>
      </div>
    </RecordsLayout>
  );
}
