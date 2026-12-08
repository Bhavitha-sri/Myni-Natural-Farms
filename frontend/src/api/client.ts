const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const getToken = () => localStorage.getItem("token");
export async function api<T = any>(path: string, opts: { method?: string; body?: any; form?: URLSearchParams } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const t = getToken(); if (t) headers.Authorization = `Bearer ${t}`;
  let body: any;
  if (opts.form) { body = opts.form; } else if (opts.body instanceof FormData) { body = opts.body; } else if (opts.body !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(opts.body); }
  const res = await fetch(BASE + path, { method: opts.method || "GET", headers, body });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data.detail;
    throw new Error(typeof d === "string" ? d : Array.isArray(d) ? d.map((e: any) => e.msg).join(", ") : "Request failed");
  }
  return data;
}
