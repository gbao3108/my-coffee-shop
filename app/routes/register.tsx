import { data, Form, Link, redirect, useNavigation } from "react-router";
import { AccountLayout } from "../account-layout";
import { accountEmail, accountForm, createAccount, formText } from "../auth.server";
import type { Route } from "./+types/register";

export function meta() {
  return [{ title: "Tạo tài khoản | Mộc Coffee" }];
}

export async function action({ request }: Route.ActionArgs) {
  const form = await accountForm(request);
  const email = accountEmail(form);
  const password = formText(form, "password");

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return data({ email, error: "Vui lòng nhập email hợp lệ." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 128) {
    return data({ email, error: "Mật khẩu phải có từ 8 đến 128 ký tự." }, { status: 400 });
  }
  if (password !== formText(form, "confirmation")) {
    return data({ email, error: "Mật khẩu xác nhận chưa khớp." }, { status: 400 });
  }
  if (!await createAccount(email, password)) {
    return data({ email, error: "Email này đã có tài khoản. Bạn có thể đăng nhập." }, { status: 409 });
  }

  return redirect("/?da-tao-tai-khoan=1", 303);
}

export default function Register({ actionData }: Route.ComponentProps) {
  const submitting = useNavigation().state !== "idle";

  return (
    <AccountLayout title="Tạo tài khoản" description="Đăng ký bằng email để bắt đầu sử dụng Mộc Coffee.">
      <Form method="post" className="login-form">
        <label htmlFor="register-email">Email</label>
        <input id="register-email" name="email" type="email" autoComplete="username"
          defaultValue={actionData?.email} maxLength={254} required />

        <label htmlFor="register-password">Mật khẩu</label>
        <input id="register-password" name="password" type="password" autoComplete="new-password"
          minLength={8} maxLength={128} aria-describedby="register-password-hint" required />
        <p id="register-password-hint" className="account-field-hint">Từ 8 đến 128 ký tự.</p>

        <label htmlFor="register-confirmation">Xác nhận mật khẩu</label>
        <input id="register-confirmation" name="confirmation" type="password"
          autoComplete="new-password" maxLength={128} required />

        {actionData?.error && <p className="login-feedback" role="alert">{actionData.error}</p>}
        <button type="submit" className="login-submit" disabled={submitting}>
          {submitting ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        </button>
      </Form>
      <p className="account-switch">
        Đã có tài khoản? <Link to="/">Đăng nhập</Link>
      </p>
    </AccountLayout>
  );
}
