import { data } from "react-router";
import { requireAccount } from "../auth.server";
import { alertsForAccount } from "../notifications.server";
import type { Route } from "./+types/notification-count";

export async function loader({ request }: Route.LoaderArgs) {
  const { email, manager } = await requireAccount(request);
  const unread = alertsForAccount(email, manager).filter((item) => !item.read).length;
  return data({ unread }, { headers: { "Cache-Control": "no-store" } });
}
