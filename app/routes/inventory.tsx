import { data, Form, Link, redirect, useNavigation } from "react-router";
import { accountForm, formText, requireManager } from "../auth.server";
import { normalizeSearch, RecordsError, RecordsLayout } from "../records-layout";
import { listStock, recordId, saveStock } from "../records.server";
import { formatQuantity, stockLabels, stockLevel } from "../stock";
import type { Route } from "./+types/inventory";

export function meta() {
  return [{ title: "Quản lý kho | Mộc Coffee" }];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RecordsError error={error} />;
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireManager(request);
  const search = new URL(request.url).searchParams;
  const id = recordId(search.get("muc"));
  const all = listStock();
  const selected = all.find((item) => item.id === id);
  if (id && !selected) throw new Response("Không tìm thấy mặt hàng.", { status: 404 });

  const query = (search.get("q") ?? "").trim().slice(0, 100);
  const filter = search.get("tinh-trang") ?? "";
  const normalized = normalizeSearch(query);
  const items = all.filter((item) => normalizeSearch(item.name).includes(normalized) &&
    (!Object.hasOwn(stockLabels, filter) || stockLevel(item) === filter));
  return {
    selected, items, query, filter, saved: search.has("da-luu"), count: all.length,
    low: all.filter((item) => stockLevel(item) === "low").length,
    empty: all.filter((item) => stockLevel(item) === "empty").length,
  };
}

export async function action({ request }: Route.ActionArgs) {
  await requireManager(request);
  const form = await accountForm(request);
  const id = recordId(formText(form, "id"));
  const name = formText(form, "name").trim();
  const unit = formText(form, "unit").trim();
  const quantity = formText(form, "quantity").trim();
  const minimum = formText(form, "minimum").trim();
  const validAmount = /^\d{1,7}(?:\.\d{1,3})?$/;
  if (!name || name.length > 100 || !unit || unit.length > 25 ||
      !validAmount.test(quantity) || !validAmount.test(minimum) ||
      Number(quantity) > 1000000 || Number(minimum) > 1000000) {
    return data({ error: "Nhập tên, đơn vị và số lượng từ 0 đến 1.000.000 với tối đa 3 chữ số thập phân." }, { status: 400 });
  }
  const saved = saveStock(id, { name, unit, quantity: Number(quantity), minimum: Number(minimum) });
  if (!saved) throw new Response("Không tìm thấy mặt hàng.", { status: 404 });
  return redirect(`/kho?muc=${saved}&da-luu=1`, 303);
}

export default function Inventory({ loaderData, actionData }: Route.ComponentProps) {
  const { selected, items, query, filter, saved, count, low, empty } = loaderData;
  const busy = useNavigation().state !== "idle";
  return (
    <RecordsLayout title="Quản lý kho" description="Theo dõi tồn kho và các mặt hàng cần bổ sung." saved={saved && !actionData}>
      <dl className="records-summary">
        <div><dt>Mặt hàng</dt><dd>{count}</dd></div>
        <div><dt>Sắp hết</dt><dd>{low}</dd></div>
        <div><dt>Hết hàng</dt><dd>{empty}</dd></div>
      </dl>
      <div className="menu-manager-grid">
        <section className="menu-manager-panel" aria-labelledby="stock-list">
          <div className="menu-manager-panel-heading">
            <h2 id="stock-list">Danh sách tồn kho</h2>
            <Link className="storefront-logout" to="/kho#stock-form">Thêm mặt hàng</Link>
          </div>
          <Form method="get" action="/kho" className="menu-manager-form records-search" key={`${query}:${filter}`}>
            <label>Tìm mặt hàng<input type="search" name="q" defaultValue={query} maxLength={100} placeholder="Ví dụ: cà phê hạt" /></label>
            <button className="storefront-logout" type="submit">Lọc</button>
            <label className="records-filter">Tình trạng
              <select name="tinh-trang" defaultValue={filter}>
                <option value="">Tất cả</option>
                {Object.entries(stockLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </Form>
          {items.length ? <ul className="menu-manager-list records-list">
            {items.map((item) => {
              const level = stockLevel(item);
              const search = new URLSearchParams({ muc: String(item.id), q: query, "tinh-trang": filter });
              return <li key={item.id}>
                <Link to={`?${search}#stock-form`} aria-current={selected?.id === item.id ? "page" : undefined}>
                  <span>{item.name}<small>{formatQuantity(item.quantity)} {item.unit} · Ngưỡng {formatQuantity(item.minimum)}</small></span>
                  <small className="records-badge" data-level={level}>{stockLabels[level]}</small>
                </Link>
              </li>;
            })}
          </ul> : <p className="records-empty">{count ? "Không tìm thấy mặt hàng phù hợp." : "Kho chưa có mặt hàng. Thêm mặt hàng đầu tiên để bắt đầu theo dõi."}</p>}
        </section>
        <section className="menu-manager-panel" aria-labelledby="stock-form">
          <h2 id="stock-form">{selected ? "Cập nhật tồn kho" : "Thêm mặt hàng"}</h2>
          <Form method="post" className="menu-manager-form" key={selected?.id ?? "new"}>
            <input type="hidden" name="id" value={selected?.id ?? ""} />
            <label>Tên mặt hàng<input name="name" defaultValue={selected?.name} maxLength={100} required /></label>
            <label>Đơn vị tính<input name="unit" defaultValue={selected?.unit} placeholder="kg, lít, cái…" maxLength={25} required /></label>
            <div className="records-form-pair">
              <label>Số lượng tồn<input name="quantity" type="number" defaultValue={selected?.quantity ?? 0} min={0} max={1000000} step={0.001} required /></label>
              <label>Ngưỡng sắp hết<input name="minimum" type="number" defaultValue={selected?.minimum ?? 0} min={0} max={1000000} step={0.001} required /></label>
            </div>
            {actionData && <p role="alert" className="menu-manager-error">{actionData.error}</p>}
            <button type="submit" className="storefront-menu" disabled={busy}>Lưu mặt hàng</button>
          </Form>
        </section>
      </div>
    </RecordsLayout>
  );
}
