import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
export default function SearchBox() {
  const [q, setQ] = useState(""); const [sug, setSug] = useState<any[]>([]); const [open, setOpen] = useState(false); const nav = useNavigate();
  useEffect(() => { if (q.trim().length < 2) { setSug([]); return; }
    const t = setTimeout(() => api<any[]>(`/api/products?q=${encodeURIComponent(q.trim())}&limit=5`).then(setSug).catch(() => setSug([])), 250);
    return () => clearTimeout(t); }, [q]);
  const go = (path: string) => { setOpen(false); nav(path); };
  return (<form className="relative order-last w-full md:order-none md:flex-1" onSubmit={(e) => { e.preventDefault(); go(`/products?q=${encodeURIComponent(q)}`); }}>
    <input className="input rounded-full" placeholder="Search snacks, millets, pickles…" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onBlur={() => setTimeout(() => setOpen(false), 150)} onFocus={() => setOpen(true)} />
    {open && sug.length > 0 && <ul className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border bg-white shadow-lg">
      {sug.map((p) => <li key={p.id}><button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-stone-100" onMouseDown={() => go(`/products/${p.slug}`)}>{p.name} <span className="text-stone-500">· ₹{p.discount_price ?? p.price}</span></button></li>)}</ul>}
  </form>);
}
