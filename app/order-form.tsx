import { useState } from "react";
import { Form } from "react-router";
import type { Product } from "./menu";
import { formatOrderMoney } from "./orders";

export function OrderForm({ menu, requestId, busy }: { menu: Pick<Product, "id" | "name" | "price">[]; requestId: string; busy: boolean }) {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const total = menu.reduce((sum, item) => sum + item.price * (Number(quantities[item.id]) || 0), 0);
  if (!menu.length) return <p className="orders-muted">Hiện chưa có món đang phục vụ.</p>;

  return (
    <Form method="post" className="menu-manager-form">
      <input type="hidden" name="intent" value="create" />
      <input type="hidden" name="requestId" value={requestId} />
      <fieldset className="orders-picker">
        <legend>Chọn số lượng món</legend>
        {menu.map((item) => (
          <label key={item.id} className="orders-item">
            <span>{item.name}<small>{formatOrderMoney(item.price)}</small></span>
            <input name={`quantity:${item.id}`} type="number" min={0} max={99} step={1}
              aria-label={`Số lượng ${item.name}`} value={quantities[item.id] ?? ""}
              placeholder="0" onChange={(event) => {
                const value = event.currentTarget.value;
                setQuantities((current) => ({ ...current, [item.id]: value }));
              }} />
          </label>
        ))}
      </fieldset>
      <label>Ghi chú (tùy chọn)<textarea name="note" rows={2} maxLength={500} /></label>
      <p className="orders-total"><span>Tổng tiền</span><output aria-live="polite">{formatOrderMoney(total)}</output></p>
      <button type="submit" className="storefront-menu" disabled={busy}>Lưu đơn hàng</button>
    </Form>
  );
}
