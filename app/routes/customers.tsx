import { data, Form, Link, redirect, useNavigation } from "react-router";
import { accountForm, formText, requireManager } from "../auth.server";
import { normalizeSearch, RecordsError, RecordsLayout } from "../records-layout";
import { listCustomers, recordId, saveCustomer } from "../records.server";
import type { Route } from "./+types/customers";

const privateHeaders = { "Cache-Control": "no-store" };

export function meta() {
  return [{ title: "Khách hàng | Mộc Coffee" }];
}

export function headers() {
  return privateHeaders;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RecordsError error={error} />;
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireManager(request);
  const search = new URL(request.url).searchParams;
  const id = recordId(search.get("khach"));
  const query = (search.get("q") ?? "").trim().slice(0, 100);
  const normalized = normalizeSearch(query);
  const all = listCustomers();
  const selected = all.find((customer) => customer.id === id);
  if (id && !selected) throw new Response("Không tìm thấy khách hàng.", { status: 404 });
  const customers = all.filter(({ name, phone, email }) =>
    [name, phone, email].some((field) => normalizeSearch(field).includes(normalized)));
  return data({ customers, selected, query, count: all.length, saved: search.has("da-luu") }, { headers: privateHeaders });
}

export async function action({ request }: Route.ActionArgs) {
  await requireManager(request);
  const form = await accountForm(request);
  const id = recordId(formText(form, "id"));
  const name = formText(form, "name").trim();
  const phone = formText(form, "phone").trim();
  const email = formText(form, "email").trim();
  const note = formText(form, "note").trim();
  const options = { status: 400, headers: privateHeaders };

  if (!name || name.length > 100 || note.length > 500) {
    return data({ error: "Nhập tên khách hàng và ghi chú tối đa 500 ký tự." }, options);
  }
  if (phone && (phone.length > 30 || !/^\+?[\d\s().-]+$/.test(phone) || phone.replace(/\D/g, "").length < 6)) {
    return data({ error: "Số điện thoại chưa hợp lệ." }, options);
  }
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return data({ error: "Email chưa hợp lệ." }, options);
  }
  const saved = saveCustomer(id, { name, phone, email, note });
  if (!saved) throw new Response("Không tìm thấy khách hàng.", { status: 404 });
  return redirect(`/khach-hang?khach=${saved}&da-luu=1`, { status: 303, headers: privateHeaders });
}

export default function Customers({ loaderData, actionData }: Route.ComponentProps) {
  const { customers, selected, query, count, saved } = loaderData;
  const busy = useNavigation().state !== "idle";
  return (
    <RecordsLayout title="Khách hàng" description="Lưu thông tin liên hệ và ghi chú để chăm sóc khách hàng." saved={saved && !actionData}>
      <div className="menu-manager-grid">
        <section className="menu-manager-panel" aria-labelledby="customers-list">
          <div className="menu-manager-panel-heading">
            <h2 id="customers-list">Danh sách khách hàng</h2>
            <Link className="storefront-logout" to="/khach-hang#customer-form">Thêm khách hàng</Link>
          </div>
          <Form method="get" action="/khach-hang" className="menu-manager-form records-search" key={query}>
            <label>Tìm khách hàng<input type="search" name="q" defaultValue={query} maxLength={100} placeholder="Tên, số điện thoại hoặc email" /></label>
            <button className="storefront-logout" type="submit">Tìm</button>
          </Form>
          {customers.length ? <ul className="menu-manager-list records-list">
            {customers.map((customer) => {
              const search = new URLSearchParams({ khach: String(customer.id), q: query });
              return <li key={customer.id}>
                <Link to={`?${search}#customer-form`} aria-current={selected?.id === customer.id ? "page" : undefined}>
                  <span>{customer.name}<small>{[customer.phone, customer.email].filter(Boolean).join(" · ")}</small></span>
                </Link>
              </li>;
            })}
          </ul> : <p className="records-empty">{count ? "Không tìm thấy khách hàng phù hợp." : "Chưa có khách hàng. Thêm khách hàng đầu tiên để bắt đầu."}</p>}
        </section>
        <section className="menu-manager-panel" aria-labelledby="customer-form">
          <h2 id="customer-form">{selected ? "Chỉnh sửa khách hàng" : "Thêm khách hàng"}</h2>
          <Form method="post" className="menu-manager-form" key={selected?.id ?? "new"}>
            <input type="hidden" name="id" value={selected?.id ?? ""} />
            <label>Tên khách hàng<input name="name" defaultValue={selected?.name} maxLength={100} required /></label>
            <label>Số điện thoại<input name="phone" type="tel" defaultValue={selected?.phone} maxLength={30} /></label>
            <label>Email<input name="email" type="email" defaultValue={selected?.email} maxLength={254} /></label>
            <label>Ghi chú<textarea name="note" defaultValue={selected?.note} maxLength={500} rows={3} /></label>
            {actionData && <p role="alert" className="menu-manager-error">{actionData.error}</p>}
            <button type="submit" className="storefront-menu" disabled={busy}>Lưu khách hàng</button>
          </Form>
        </section>
      </div>
    </RecordsLayout>
  );
}
