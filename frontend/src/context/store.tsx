import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "../api/client";

type User = { id: number; name: string; email: string; role: string } | null;
const AuthCtx = createContext<any>(null);
export const useAuth = () => useContext(AuthCtx);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(!!localStorage.getItem("token"));
  const load = () => api("/api/auth/me").then(setUser).catch(() => { localStorage.removeItem("token"); setUser(null); }).finally(() => setLoading(false));
  useEffect(() => { if (localStorage.getItem("token")) load(); }, []);
  const login = async (email: string, password: string) => {
    const f = new URLSearchParams({ username: email, password });
    const r = await api("/api/auth/login", { method: "POST", form: f });
    localStorage.setItem("token", r.access_token); await load();
  };
  const register = async (name: string, email: string, password: string, phone?: string) => {
    const r = await api("/api/auth/register", { method: "POST", body: { name, email, password, phone: phone || null } });
    localStorage.setItem("token", r.access_token); await load();
  };
  const logout = () => { localStorage.removeItem("token"); setUser(null); };
  return <AuthCtx.Provider value={{ user, loading, login, register, logout, refresh: load }}>{children}</AuthCtx.Provider>;
}

export type CartItem = { id: number; slug: string; name: string; price: number; image?: string; qty: number };
const CartCtx = createContext<any>(null);
export const useCart = () => useContext(CartCtx);
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => { try { return JSON.parse(localStorage.getItem("cart") || "[]"); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem("cart", JSON.stringify(items)); } catch {} }, [items]);
  const add = (p: any, qty = 1) => setItems((cur) => {
    const unit = p.discount_price ?? p.price; const ex = cur.find((i) => i.id === p.id);
    return ex ? cur.map((i) => i.id === p.id ? { ...i, qty: Math.min(i.qty + qty, 50) } : i)
              : [...cur, { id: p.id, slug: p.slug, name: p.name, price: unit, image: p.images?.[0], qty }];
  });
  const setQty = (id: number, qty: number) => setItems((c) => qty < 1 ? c.filter((i) => i.id !== id) : c.map((i) => i.id === id ? { ...i, qty: Math.min(qty, 50) } : i));
  const remove = (id: number) => setItems((c) => c.filter((i) => i.id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((n, i) => n + i.qty, 0);
  return <CartCtx.Provider value={{ items, add, setQty, remove, clear, count }}>{children}</CartCtx.Provider>;
}
