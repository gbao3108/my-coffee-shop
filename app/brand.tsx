import type { ReactNode } from "react";

export function CupIcon({ size = 25 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8ZM17 10h2a2 2 0 0 1 0 4h-2M7 3v2M11 3v2M15 3v2" />
    </svg>
  );
}

export function Brand({ children }: { children?: ReactNode }) {
  return (
    <div className="brand">
      <div className="brand-mark"><CupIcon /></div>
      <div>
        <strong>MỘC <span>COFFEE</span></strong>
        <small>QUẢN LÝ QUÁN</small>
      </div>
      {children}
    </div>
  );
}
