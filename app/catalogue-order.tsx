import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import type { Product } from "./menu";
import { formatOrderMoney } from "./orders";
import type { action } from "./routes/customer-orders";
import "./catalogue-order.css";

export function ProductCard({ item, quantity, change, busy }: {
  item: Product;
  quantity: number;
  change?: (item: Product, delta: number) => void;
  busy: boolean;
}) {
  return (
    <article className="product-card" id={`mon-${item.id}`}>
      <div className="product-image">
        {item.image && <img src={item.image} alt={item.name} loading="lazy"
          onError={(event) => { event.currentTarget.style.display = "none"; }} />}
        <span className={`status ${item.available ? "in-stock" : "out-stock"}`}>
          <i />{item.available ? "Còn món" : "Hết món"}
        </span>
        <span className="image-index">{item.id}</span>
      </div>
      <div className="product-info">
        <div className="product-category">{item.category}</div>
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="product-footer"><strong>{formatOrderMoney(item.price)}</strong><span> / món</span></div>
        {change && <div className={`product-order${quantity > 0 && item.available ? " product-order-selected" : ""}`}>
          {quantity > 0 && item.available && <>
            <button type="button" className="product-quantity-button" onClick={() => change(item, -1)} disabled={busy}
              aria-label={`Giảm số lượng ${item.name}`}>−</button>
            <output aria-label={`Số lượng ${item.name}`}>{quantity}</output>
          </>}
          <button type="button" className={quantity > 0 && item.available ? "product-quantity-button" : "storefront-menu"}
            onClick={() => change(item, 1)} disabled={busy || !item.available || quantity >= 99}
            aria-label={item.available ? `${quantity ? "Tăng số lượng" : "Đặt món"} ${item.name}` : `${item.name} đã hết món`}>
            {item.available ? quantity > 0 ? "+" : "Đặt món" : "Hết món"}
          </button>
        </div>}
      </div>
    </article>
  );
}

export type CartLine = { item: Product; quantity: number; unavailable: boolean };

export function CatalogueCart({ lines, requestId, remove }: {
  lines: CartLine[];
  requestId: string;
  remove: (id: string) => void;
}) {
  const checkout = useFetcher<typeof action>({ key: "catalogue-checkout" });
  const cart = useRef<HTMLElement>(null);
  const [cartVisible, setCartVisible] = useState(false);
  const busy = checkout.state !== "idle";
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  const total = lines.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
  const unavailable = lines.some((line) => line.unavailable);
  useEffect(() => {
    if (!cart.current) return;
    const observer = new IntersectionObserver(([entry]) => setCartVisible(entry.isIntersecting), {
      rootMargin: "0px 0px -72px 0px",
    });
    observer.observe(cart.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <section ref={cart} id="gio-hang" tabIndex={-1} className="catalogue-cart" aria-labelledby="catalogue-cart-title">
        <div className="catalogue-cart-header">
          <h2 id="catalogue-cart-title">Giỏ món</h2>
          <span>{count} món</span>
        </div>
        <checkout.Form method="post" action="/dat-mon" className="catalogue-checkout">
          <input type="hidden" name="intent" value="create" />
          <input type="hidden" name="requestId" value={requestId} />
          <ul>
            {lines.map(({ item, quantity, unavailable }) => <li key={item.id}>
              <input type="hidden" name={`quantity:${item.id}`} value={quantity} />
              <span><strong>{item.name}</strong><small>
                {unavailable ? "Món không còn phục vụ" : `${quantity} × ${formatOrderMoney(item.price)}`}
              </small></span>
              <button type="button" className="catalogue-remove" onClick={() => remove(item.id)}
                disabled={busy} aria-label={`Bỏ ${item.name} khỏi giỏ`}>Bỏ món</button>
            </li>)}
          </ul>
          <label>Ghi chú (tùy chọn)<textarea name="note" rows={2} maxLength={500} /></label>
          {unavailable && <p role="alert" className="catalogue-checkout-error">Bỏ món không còn phục vụ để gửi đơn.</p>}
          {checkout.data?.error && <p role="alert" className="catalogue-checkout-error">{checkout.data.error}</p>}
          <div className="catalogue-cart-total">
            <span>Tổng tiền <strong>{formatOrderMoney(total)}</strong></span>
            <button type="submit" className="storefront-menu" disabled={busy || unavailable}>
              {busy ? "Đang gửi đơn…" : "Gửi đơn đặt món"}
            </button>
          </div>
        </checkout.Form>
      </section>
      <div className="catalogue-cart-dock" data-cart-visible={cartVisible}>
        <p aria-live="polite"><strong>{count} món</strong><span>{formatOrderMoney(total)}</span></p>
        <a className="storefront-menu" href="#gio-hang">Xem giỏ món</a>
      </div>
    </>
  );
}
