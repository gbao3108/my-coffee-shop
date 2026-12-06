import type { ReactNode } from "react";
import { Brand } from "./brand";
import "./routes/login.css";

export function AccountLayout({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="login-page">
      <div className="login-layout">
        <div className="login-main">
          <Brand />
          <div className="login-content">
            <div className="page-heading">
              <div>
                <h1>{title}<span>.</span></h1>
                <p>{description}</p>
              </div>
            </div>
            {children}
          </div>
        </div>
        <div className="login-visual" aria-hidden="true">
          <div className="login-visual-caption">
            <span>✳</span>
            <p>Mỗi ngày một chút Mộc.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
