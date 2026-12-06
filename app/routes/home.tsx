import { randomUUID } from "node:crypto";
import { useEffect, useMemo, useRef, useState } from "react";
import { Form, Link, useFetcher } from "react-router";
import { endSession, requireAccount } from "../auth.server";
import "./storefront.css";
import { Brand, CupIcon } from "../brand";
import { menuCategories, type Product } from "../menu";
import { CatalogueCart, ProductCard } from "../catalogue-order";
import { listMenuItems } from "../menu.server";
import type { Route } from "./+types/home";

export async function loader({ request }: Route.LoaderArgs) {
  const { manager } = await requireAccount(request);
  return { manager, products: listMenuItems(), requestId: manager ? "" : randomUUID() };
}

export function action({ request }: Route.ActionArgs) {
  return endSession(request);
}

export function meta({}: Route.MetaArgs) {
  return [{ title: "Danh mục món | Mộc Coffee" }, { name: "description", content: "Danh mục món của Mộc Coffee" }];
}

const normalize = (value: string) => value.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const price = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + "đ";
const categories = ["Tất cả", ...menuCategories];

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  if (name === "cup") return <CupIcon size={size} />;
  const paths: Record<string, React.ReactNode> = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></>, grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>, leaf: <><path d="M20 4C11 4 5 7 5 14a5 5 0 0 0 5 5c7 0 10-6 10-15ZM4 21c2-5 6-8 11-10"/></>, cake: <><path d="M4 11h16v9H4zM4 15h16M7 11V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3M12 6V3"/></>, sparkle: <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/>, chevron: <path d="m9 18 6-6-6-6"/>, menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>, close: <path d="M6 6l12 12M18 6 6 18"/>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { manager, products } = loaderData;
  const [requestId] = useState(loaderData.requestId);
  const [cart, setCart] = useState<Record<string, { item: Product; quantity: number }>>({});
  const checkout = useFetcher({ key: "catalogue-checkout" });
  const busy = checkout.state !== "idle";
  const currentProducts = new Map(products.map((item) => [item.id, item]));
  const cartLines = Object.values(cart).map((line) => {
    const current = currentProducts.get(line.item.id);
    return { ...line, item: current ?? line.item, unavailable: !current?.available };
  });

  function removeFromCart(id: string) {
    setCart((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function changeQuantity(item: Product, delta: number) {
    setCart((current) => {
      const quantity = Math.min(99, (current[item.id]?.quantity ?? 0) + delta);
      const next = { ...current };
      if (quantity > 0) next[item.id] = { item, quantity };
      else delete next[item.id];
      return next;
    });
  }

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenuButton = useRef<HTMLButtonElement>(null);
  const closeMenuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (menuOpen) closeMenuButton.current?.focus();
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
    openMenuButton.current?.focus();
  }
  const filtered = useMemo(() => products.filter((item) => (category === "Tất cả" || item.category === category) && (!availableOnly || item.available) && normalize(item.name).includes(normalize(query.trim()))), [products, query, category, availableOnly]);
  const reset = () => { setQuery(""); setCategory("Tất cả"); setAvailableOnly(false); };
  const categoryIcons = ["grid", "cup", "leaf", "sparkle", "cake"];
  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`} id="catalogue-sidebar" aria-label="Danh mục điều hướng" onKeyDown={(event) => { if (event.key === "Escape" && menuOpen) closeMenu(); }}>
      <Brand><button className="close-menu" ref={closeMenuButton} onClick={closeMenu} aria-label="Đóng menu"><Icon name="close"/></button></Brand>
      <div className="sidebar-label">KHÔNG GIAN LÀM VIỆC</div>
      <Link className="workspace-home" to="/trang-chu">Trang chủ</Link>
      <div className="nav-current"><Icon name="grid" size={19}/><span>Danh mục món</span><span className="nav-dot"/></div>
      {manager ? <Link className="workspace-home" to="/quan-ly-thuc-don">Quản lý thực đơn</Link> : <Link className="workspace-home" to="/dat-mon">Đơn của tôi</Link>}
      <Link className="workspace-home" to="/thong-bao">Thông báo</Link>
      <div className="sidebar-bottom"><div className="sidebar-note"><span className="note-icon"><Icon name="sparkle" size={19}/></span><strong>Mỗi ngày một chút Mộc.</strong><p>Chăm chút từng món ngon, cho những cuộc gặp thêm trọn vẹn.</p></div><div className="profile"><div className="avatar">M</div><div><strong>Mộc Coffee</strong><small>Không gian của bạn</small></div></div><Form method="post" className="mt-3"><button type="submit" className="filter">Đăng xuất</button></Form></div>
    </aside>
    {menuOpen && <button className="backdrop" onClick={closeMenu} tabIndex={-1} aria-hidden="true"/>}
    <main className="main-content"><header className="topbar"><button className="mobile-menu" ref={openMenuButton} onClick={() => setMenuOpen(true)} aria-label="Mở menu" aria-expanded={menuOpen} aria-controls="catalogue-sidebar"><Icon name="menu"/></button><div className="breadcrumb">Không gian làm việc <Icon name="chevron" size={14}/> <strong>Danh mục món</strong></div><div className="top-right"><span className="online-dot"/> Cửa hàng đang hoạt động <div className="top-avatar">M</div></div></header>
      <div className="page-content"><div className="page-heading"><div><div className="eyebrow"><span/> THỰC ĐƠN CỦA MỘC</div><h1>Danh mục món<span>.</span></h1><p>{manager ? "Quản lý và theo dõi những món ngon của quán." : "Chọn món bạn thích và gửi đơn ngay tại thực đơn."}</p></div>{manager ? <div className="heading-stamp"><Icon name="cup" size={22}/><span>ĐƯỢC PHA<br/><b>BẰNG TẤM LÒNG</b></span></div> : <Link to="/dat-mon" className="storefront-logout">Đơn của tôi</Link>}</div>
      <section className="overview" aria-label="Tổng quan thực đơn"><div className="overview-intro"><span className="overview-icon"><Icon name="cup" size={24}/></span><div><small>THỰC ĐƠN HÔM NAY</small><strong>Một chút gì ngon nhé?</strong></div></div><div className="overview-stat"><strong>{products.length.toString().padStart(2, "0")}</strong><span>Tổng số món</span></div><div className="overview-stat"><strong>{products.filter(p => p.available).length.toString().padStart(2, "0")}</strong><span>Đang phục vụ</span></div><div className="overview-stat"><strong>{products.filter(p => !p.available).length.toString().padStart(2, "0")}</strong><span>Tạm hết món</span></div><div className="overview-decoration">✳</div></section>
      <section className="catalogue" aria-labelledby="catalogue-title"><div className="section-heading"><div><div className="eyebrow muted">MENU / DANH SÁCH MÓN</div><h2 id="catalogue-title">Tất cả món <span>{filtered.length}</span></h2><p>Khám phá thực đơn và tình trạng phục vụ của từng món.</p></div></div>
      <div className="controls"><div className="search-wrap"><Icon name="search" size={19}/><label className="sr-only" htmlFor="search">Tìm kiếm theo tên món</label><input id="search" type="search" placeholder="Tìm kiếm tên món..." value={query} onChange={e => setQuery(e.target.value)}/><span className="search-hint">TÌM KIẾM</span></div><label className="availability"><input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)}/><span className="switch"/> Chỉ hiện món còn</label></div>
      <div className="filters" aria-label="Lọc theo danh mục">{categories.map((item, index) => <button key={item} className={category === item ? "filter active" : "filter"} onClick={() => setCategory(item)} aria-pressed={category === item}><Icon name={categoryIcons[index]} size={16}/>{item}<span>{item === "Tất cả" ? products.length : products.filter(p => p.category === item).length}</span></button>)}</div>
      <div className="results-line"><p aria-live="polite">Hiển thị <strong>{filtered.length}</strong> món {category !== "Tất cả" && <>trong <strong>{category}</strong></>}</p><span>ĐƯỢC CHỌN LỌC BỞI MỘC <span className="results-spark">✳</span></span></div>
      {filtered.length ? <div className="product-grid">{filtered.map((item) => <ProductCard key={item.id} item={item} quantity={cart[item.id]?.quantity ?? 0}
        change={manager ? undefined : changeQuantity} busy={busy} />)}</div> : <div className="empty-state" role="status"><div className="empty-icon"><Icon name="search" size={26}/></div><h3>Chưa tìm thấy món phù hợp</h3><p>Thử tìm bằng tên khác hoặc thay đổi bộ lọc nhé.</p><button onClick={reset}>Xóa bộ lọc</button></div>}
      </section>
      {!manager && cartLines.length > 0 && <CatalogueCart lines={cartLines} requestId={requestId} remove={removeFromCart} />}
      <footer><span>© MỘC COFFEE <i>✳</i> CHÚT BÌNH YÊN TRONG TỪNG TÁCH</span><span>Được làm với sự tận tâm.</span></footer></div>
    </main></div>;
}
