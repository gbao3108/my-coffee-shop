import { Link } from "react-router";
import { endSession, requireAccount } from "../auth.server";
import { CupIcon } from "../brand";
import { WorkspaceHeader } from "../workspace-header";
import type { Route } from "./+types/storefront";
import "./storefront.css";

export function meta() {
  return [{ title: "Trang chủ | Mộc Coffee" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const { manager } = await requireAccount(request);
  return { manager };
}

export function action({ request }: Route.ActionArgs) {
  return endSession(request);
}

export default function Storefront({ loaderData }: Route.ComponentProps) {
  return (
    <div className="storefront">
      <WorkspaceHeader manager={loaderData.manager} />
      <main className="storefront-main">
        <div className="storefront-hero">
          <div className="storefront-intro">
            <span className="overview-icon"><CupIcon /></span>
            <h1>Chào mừng về<br /> Mộc Coffee<span>.</span></h1>
            <p>{loaderData.manager
              ? "Theo dõi đơn hàng, thực đơn và những việc cần xử lý tại quán."
              : "Xem thực đơn và theo dõi những món quán đang phục vụ hôm nay."}</p>
            <div className="storefront-actions">
              {loaderData.manager && <Link to="/quan-tri" className="storefront-menu">
                Mở trang quản trị <span aria-hidden="true">↗</span>
              </Link>}
              <Link to="/danh-muc" className={loaderData.manager ? "storefront-logout" : "storefront-menu"}>
                {loaderData.manager ? "Xem danh mục món" : "Đặt món"}
              </Link>
            </div>
          </div>
          <img
            className="storefront-image"
            src="https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=700&q=80"
            alt=""
            width={700}
            height={500}
          />
        </div>
      </main>
    </div>
  );
}
