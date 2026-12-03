import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

const ToastCtx = createContext(() => {});

const ICONS = {
  ok: CheckCircle2,
  err: AlertTriangle,
  info: Info,
};
const TONES = {
  ok: "border-l-emerald-500",
  err: "border-l-red-500",
  info: "border-l-ocean",
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);

  const toast = useCallback((msg, type = "ok", action = null) => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, msg: String(msg ?? ""), type, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 7000 : 3800);
  }, []);

  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-[120] flex w-[min(360px,92vw)] flex-col gap-2">
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          return (
            <div
              key={t.id}
              role="status"
              className={`card flex items-start gap-2.5 border-l-4 px-3.5 py-3 text-sm leading-snug text-ink ${TONES[t.type] || TONES.info} animate-[fadeIn_.2s_ease]`}
            >
              <Icon
                size={16}
                className={
                  t.type === "ok"
                    ? "mt-0.5 shrink-0 text-emerald-600"
                    : t.type === "err"
                    ? "mt-0.5 shrink-0 text-red-600"
                    : "mt-0.5 shrink-0 text-ocean"
                }
              />
              <span className="flex-1 break-words">{t.msg}</span>
              {t.action && <button type="button" className="shrink-0 font-bold text-teal-700 underline underline-offset-2 dark:text-teal-200" onClick={async event => { event.currentTarget.disabled = true; try { await t.action.onClick(); } finally { dismiss(t.id); } }}>{t.action.label}</button>}
              <button
                onClick={() => dismiss(t.id)}
                className="text-slate-400 hover:text-ink"
                aria-label="Đóng"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
