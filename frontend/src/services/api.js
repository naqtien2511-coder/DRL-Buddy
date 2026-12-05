/**
 * Client API tập trung, async/await, cookie HttpOnly, lỗi có thông báo rõ ràng.
 * Mọi trang đều gọi qua đây (không fetch rải rác).
 */
const BASE = "/api/v1";

function formatDetail(data, status) {
  const d = data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    return d
      .map((e) => {
        const loc = Array.isArray(e.loc) ? e.loc.slice(1).join(".") : "";
        return loc ? `${loc}: ${e.msg}` : e.msg;
      })
      .join(" · ");
  }
  if (Array.isArray(data?.errors)) return data.errors.join(" · ");
  return data?.message || `Lỗi ${status}`;
}

/* Báo bận toàn cục → thanh loading kiểu YouTube ở đầu trang */
let busyN = 0;
const emitBusy = () => {
  try {
    window.dispatchEvent(new CustomEvent("api:busy", { detail: busyN > 0 }));
  } catch {
    /* noop */
  }
};

async function request(path, { method = "GET", body, formData } = {}) {
  const opts = { method, credentials: "include", headers: {} };
  // Inventory/auth reads are live state, never reuse a browser-cached snapshot.
  if (method === "GET") opts.cache = "no-store";
  if (formData) {
    opts.body = formData;
  } else if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  busyN += 1;
  emitBusy();
  try {
    let res;
    try {
      res = await fetch(BASE + path, opts);
    } catch {
      throw new Error("Không kết nối được máy chủ, server có đang chạy không?");
    }
    let data = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
    if (!res.ok) {
      const err = new Error(formatDetail(data, res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } finally {
    busyN = Math.max(0, busyN - 1);
    emitBusy();
  }
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  del: (path, body) => request(path, { method: "DELETE", body }),
  upload: (path, formData) => request(path, { method: "POST", formData }),
};

/** UI preferences only. Retire legacy browser AI secrets/config, never upload them. */
export function loadSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem("drl_settings") || "{}");
    if(settings && Object.hasOwn(settings,"ai")){ delete settings.ai; localStorage.setItem("drl_settings",JSON.stringify(settings)); }
    return settings || {};
  } catch {
    return {};
  }
}
export function saveSettings(patch) {
  const cur = loadSettings();
  const next = { ...cur, ...patch };
  localStorage.setItem("drl_settings", JSON.stringify(next));
  return next;
}
