import { data, Form, isRouteErrorResponse, Link, redirect, useNavigation } from "react-router";
import { accountForm, formText, requireManager } from "../auth.server";
import { WorkspaceHeader } from "../workspace-header";
import { menuCategories } from "../menu";
import { listMenuItems, saveMenuItem } from "../menu.server";
import type { Route } from "./+types/manage-menu";
import "./storefront.css";
import "./manage-menu.css";

export function meta() {
  return [{ title: "Quản lý thực đơn | Mộc Coffee" }];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const message = isRouteErrorResponse(error) && typeof error.data === "string"
    ? error.data
    : "Không thể tải trang quản lý thực đơn.";
  return (
    <main className="storefront-main">
      <h1>{message}</h1>
      <Link className="menu-manager-link" to="/trang-chu">Về trang chủ</Link>
    </main>
  );
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireManager(request);
  const items = listMenuItems(true);
  const search = new URL(request.url).searchParams;
  const id = search.get("mon");
  const selected = items.find((item) => item.id === id);
  if (id && !selected) throw new Response("Không tìm thấy món.", { status: 404 });
  return { items, selected, saved: search.has("da-luu") };
}

export async function action({ request }: Route.ActionArgs) {
  await requireManager(request);
  const form = await accountForm(request);
  const id = formText(form, "id");
  const name = formText(form, "name").trim();
  const description = formText(form, "description").trim();
  const category = formText(form, "category");
  const priceText = formText(form, "price");
  const price = Number(priceText);
  const image = formText(form, "image").trim();
  const available = formText(form, "available") === "on";
  const hidden = formText(form, "hidden") === "on";
  const values = { id, name, description, category, price, image, available, hidden };

  if (!name || name.length > 100 || description.length > 500 || !menuCategories.includes(category) ||
      !/^\d{1,9}$/.test(priceText)) {
    return data({ values, error: "Vui lòng kiểm tra tên món, nhóm món và giá bán." }, { status: 400 });
  }

  if (image && (image.length > 2048 || !["https:", "http:"].includes(URL.parse(image)?.protocol ?? ""))) {
    return data({ values, error: "Ảnh món cần dùng đường dẫn HTTP hoặc HTTPS hợp lệ." }, { status: 400 });
  }
  const savedId = saveMenuItem(id, values);
  if (!savedId) throw new Response("Không tìm thấy món.", { status: 404 });

  const search = new URLSearchParams({ "da-luu": "1", mon: savedId });
  return redirect(`/quan-ly-thuc-don?${search}`, 303);
}

export default function ManageMenu({ loaderData, actionData }: Route.ComponentProps) {
  const { items, selected, saved } = loaderData;
  const values = actionData?.values ?? selected;
  const navigation = useNavigation();

  return (
    <>
      <WorkspaceHeader />
      <main className="storefront-main menu-manager">
        <div className="page-heading">
          <div><h1>Quản lý thực đơn<span>.</span></h1></div>
        </div>
        {saved && !actionData && <p className="menu-manager-status" role="status">Đã lưu thay đổi vào thực đơn.</p>}
        <div className="menu-manager-grid">
          <section className="menu-manager-panel" aria-labelledby="manage-items">
            <div className="menu-manager-panel-heading">
              <h2 id="manage-items">Danh sách món</h2>
              <Link to="/danh-muc" className="menu-manager-link">Xem danh mục</Link>
              <Link to="/quan-ly-thuc-don#manage-form" className="storefront-logout">Thêm món</Link>
            </div>
            <ul className="menu-manager-list">
              {items.map((item) => (
                <li key={item.id}>
                  <Link to={`?mon=${item.id}#manage-form`} aria-current={selected?.id === item.id ? "page" : undefined}>
                    <span>{item.name}<small>{item.category} · {item.price.toLocaleString("vi-VN")} đ</small></span>
                    <small>{item.hidden ? "Đã ẩn" : item.available ? "Còn món" : "Hết món"}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="menu-manager-panel" aria-labelledby="manage-form">
            <h2 id="manage-form">{selected ? "Chỉnh sửa món" : "Thêm món"}</h2>
            <Form method="post" className="menu-manager-form" key={selected?.id ?? (saved ? "saved" : "new")}>
              <input type="hidden" name="id" value={selected?.id ?? ""} />
              <label>Tên món<input name="name" defaultValue={values?.name} maxLength={100} required /></label>
              <label>Nhóm món
                <select name="category" defaultValue={values?.category}>
                  {menuCategories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label>Giá bán (đ)
                <input name="price" type="number" min={0} max={999999999} step={1} defaultValue={values?.price} required />
              </label>
              <label>Mô tả<textarea name="description" defaultValue={values?.description} maxLength={500} rows={3} /></label>
              <label>Đường dẫn ảnh<input name="image" type="url" defaultValue={values?.image} maxLength={2048} /></label>
              <label className="menu-manager-check"><input name="available" type="checkbox" defaultChecked={values?.available ?? true} /> Còn món</label>
              <label className="menu-manager-check"><input name="hidden" type="checkbox" defaultChecked={values?.hidden ?? false} /> Ẩn khỏi thực đơn</label>
              {actionData && <p role="alert" className="menu-manager-error">{actionData.error}</p>}
              <button type="submit" className="storefront-menu" disabled={navigation.state !== "idle"}>Lưu món</button>
            </Form>
          </section>
        </div>
      </main>
    </>
  );
}
