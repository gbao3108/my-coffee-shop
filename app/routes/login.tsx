import { useState } from "react";
import { data, Form, Link, useNavigation, useSearchParams } from "react-router";
import { AccountLayout } from "../account-layout";
import { accountEmail, accountForm, formText, startSession, verifyPassword } from "../auth.server";
import type { Route } from "./+types/login";

export function meta() {
  return [{ title: "Đăng nhập | Mộc Coffee" }];
}

export async function action({ request }: Route.ActionArgs) {
  const form = await accountForm(request);
  const email = accountEmail(form);
  const password = formText(form, "password");

  if (!email || email.length > 254 || !password || password.length > 128 ||
      !await verifyPassword(email, password)) {
    return data({ email, error: "Email hoặc mật khẩu không đúng." }, { status: 400 });
  }

  return startSession(request, email);
}

export default function Login({ actionData }: Route.ComponentProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const submitting = useNavigation().state !== "idle";

  return (
    <AccountLayout title="Đăng nhập" description="Chào mừng bạn trở lại không gian làm việc của Mộc.">
      <Form method="post" className="login-form">
        {searchParams.has("da-tao-tai-khoan") && <p className="account-field-hint" role="status">
          Tài khoản đã được tạo. Bạn có thể đăng nhập.
        </p>}
        <label htmlFor="login-email">Email</label>
        <input id="login-email" name="email" type="email" autoComplete="username"
          defaultValue={actionData?.email} maxLength={254} required />

        <label htmlFor="login-password">Mật khẩu</label>
        <div className="login-password">
          <input id="login-password" name="password" type={showPassword ? "text" : "password"}
            autoComplete="current-password" maxLength={128} required />
          <button type="button" onClick={() => setShowPassword((visible) => !visible)}
            aria-controls="login-password" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
            {showPassword ? "Ẩn" : "Hiện"}
          </button>
        </div>

        {actionData?.error && <p className="login-feedback" role="alert">{actionData.error}</p>}
        <button type="submit" className="login-submit" disabled={submitting}>
          {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </Form>
      <p className="account-switch">
        Chưa có tài khoản? <Link to="/dang-ky">Tạo tài khoản</Link>
      </p>
    </AccountLayout>
  );
}
