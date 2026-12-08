import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/store";

const empty = { name: "", category_id: 0, description: "", price: "", discount_price: "", weight: "", ingredients: "", allergens: "", shelf_life: "", storage: "", fssai_info: "", stock: "0", images: [] as string[], is_active: true };
const nn = (s: string) => (s.trim() === "" ? null : s.trim());

function Products() {
  const [list, setList] = useState<any[]>([]); const [cats, setCats] = useState<any[]>([]);
  const [f, setF] = useState<any>(empty); const [editId, setEditId] = useState<number | null>(null);
  const [msg, setMsg] = useState(""); const [n, setN] = useState(0); const [up, setUp] = useState(false);
  useEffect(() => { api("/api/admin/products").then(setList); api("/api/categories").then((c) => { setCats(c); setF((x: any) => x.category_id ? x : { ...x, category_id: c[0]?.id || 0 }); }); }, [n]);
  const on = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const edit = (p: any) => { setEditId(p.id); setMsg(""); setF({ ...empty, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? ""])), price: String(p.price), discount_price: p.discount_price ?? "", stock: String(p.stock), images: p.images || [] }); window.scrollTo(0, 0); };
  const reset = () => { setEditId(null); setF({ ...empty, category_id: cats[0]?.id || 0 }); };
  const upload = async (e: any) => { const file = e.target.files?.[0]; if (!file) return; setUp(true); setMsg("");
    try { const fd = new FormData(); fd.append("file", file); const r = await api("/api/admin/upload-image", { method: "POST", body: fd }); setF((x: any) => ({ ...x, images: [...x.images, r.url] })); }
    catch (x: any) { setMsg(x.message); } finally { setUp(false); e.target.value = ""; } };
  const save = async (e: any) => { e.preventDefault(); setMsg("");
    const body = { name: f.name, category_id: +f.category_id, description: f.description, price: +f.price, discount_price: f.discount_price === "" ? null : +f.discount_price,
      weight: nn(String(f.weight)), images: f.images, ingredients: nn(String(f.ingredients)), allergens: nn(String(f.allergens)), shelf_life: nn(String(f.shelf_life)),
      storage: nn(String(f.storage)), fssai_info: nn(String(f.fssai_info)), stock: +f.stock, is_active: !!f.is_active };
    try { await api(editId ? `/api/admin/products/${editId}` : "/api/admin/products", { method: editId ? "PUT" : "POST", body }); setMsg("Saved ✓"); reset(); setN(n + 1); }
    catch (x: any) { setMsg(x.message); } };
  const del = async (p: any) => { if (!confirm(`Delete "${p.name}"? Products with past orders are hidden instead.`)) return; await api(`/api/admin/products/${p.id}`, { method: "DELETE" }); setN(n + 1); };
  const stock = async (p: any) => { const v = prompt("New stock", String(p.stock)); if (v === null || isNaN(+v) || +v < 0) return; await api(`/api/admin/products/${p.id}/stock`, { method: "PATCH", body: { stock: +v } }); setN(n + 1); };
  return (<div className="space-y-6">
    <form onSubmit={save} className="grid gap-2 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-2">
      <h2 className="font-display text-xl text-forest md:col-span-2">{editId ? `Edit product #${editId}` : "Add product"}</h2>
      <input className="input" placeholder="Name" required value={f.name} onChange={on("name")} />
      <select className="input" value={f.category_id} onChange={on("category_id")}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input className="input" type="number" min="0.01" step="0.01" placeholder="Price ₹" required value={f.price} onChange={on("price")} />
      <input className="input" type="number" min="0.01" step="0.01" placeholder="Discount price ₹ (optional)" value={f.discount_price} onChange={on("discount_price")} />
      <input className="input" placeholder="Weight / quantity (e.g. 200 g)" value={f.weight} onChange={on("weight")} />
      <input className="input" type="number" min="0" placeholder="Stock" value={f.stock} onChange={on("stock")} />
      <textarea className="input md:col-span-2" placeholder="Description" value={f.description} onChange={on("description")} />
      <textarea className="input" placeholder="Ingredients (only if known)" value={f.ingredients} onChange={on("ingredients")} />
      <textarea className="input" placeholder="Allergen information (only if known)" value={f.allergens} onChange={on("allergens")} />
      <input className="input" placeholder="Shelf life" value={f.shelf_life} onChange={on("shelf_life")} />
      <input className="input" placeholder="Storage instructions" value={f.storage} onChange={on("storage")} />
      <input className="input" placeholder="FSSAI details (only if real)" value={f.fssai_info} onChange={on("fssai_info")} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={on("is_active")} />Visible in shop</label>
      <div className="md:col-span-2"><p className="text-sm">Images</p><div className="my-1 flex flex-wrap gap-2">{f.images.map((u: string) => <span key={u} className="relative"><img src={u} className="h-16 w-16 rounded object-cover" /><button type="button" className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1 text-xs text-white" onClick={() => setF({ ...f, images: f.images.filter((x: string) => x !== u) })}>✕</button></span>)}</div>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={up} /> {up && "Uploading…"}</div>
      <div className="flex items-center gap-3 md:col-span-2"><button className="btn">{editId ? "Update" : "Create"}</button>{editId && <button type="button" className="underline" onClick={reset}>Cancel edit</button>}<span className="text-sm">{msg}</span></div>
    </form>
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-2">Name</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>
      {list.map((p) => <tr key={p.id} className="border-t"><td className="p-2">{p.name}{p.is_sample && <i className="text-xs text-stone-500"> (sample)</i>}</td><td>₹{p.discount_price ?? p.price}</td><td>{p.stock}</td><td>{p.is_active ? "Visible" : "Hidden"}</td>
        <td className="space-x-2 p-2 text-right"><button className="underline" onClick={() => stock(p)}>Stock</button><button className="underline" onClick={() => edit(p)}>Edit</button><button className="text-red-600" onClick={() => del(p)}>Delete</button></td></tr>)}</tbody></table></div></div>);
}

const STATUSES = ["placed", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"];
function Orders() {
  const [o, setO] = useState<any[]>([]); const [err, setErr] = useState("");
  const load = () => api("/api/admin/orders").then(setO).catch((e) => setErr(e.message)); useEffect(() => { load(); }, []);
  const patch = async (id: number, body: any) => { setErr(""); try { await api(`/api/admin/orders/${id}`, { method: "PATCH", body }); load(); } catch (e: any) { setErr(e.message); } };
  return (<div className="space-y-3">{err && <p className="text-red-600">{err}</p>}{!o.length && <p>No orders yet.</p>}
    {o.map((x) => <div key={x.id} className="rounded-2xl bg-white p-4 text-sm shadow-sm"><b>#{x.id}</b> · ₹{x.total} · {x.payment_method.toUpperCase()} · {x.phone}
      <p>{x.address?.line1}, {x.address?.city}, {x.address?.state} {x.address?.pincode}{x.instructions && ` — Note: ${x.instructions}`}</p>
      <p>{x.items.map((i: any) => `${i.name} × ${i.quantity}`).join(", ")}</p>
      <div className="mt-2 flex gap-2"><select className="input w-auto" value={x.status} onChange={(e) => patch(x.id, { status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input w-auto" value={x.payment_status} onChange={(e) => patch(x.id, { payment_status: e.target.value })}>{["pending", "paid", "failed", "refunded"].map((s) => <option key={s}>{s}</option>)}</select></div></div>)}</div>);
}

function Customers() { const [c, setC] = useState<any[]>([]); useEffect(() => { api("/api/admin/customers").then(setC); }, []);
  return <table className="w-full rounded-2xl bg-white text-sm shadow-sm"><thead><tr className="text-left"><th className="p-2">Name</th><th>Email</th><th>Phone</th><th>Orders</th></tr></thead><tbody>{c.map((u) => <tr key={u.id} className="border-t"><td className="p-2">{u.name}</td><td>{u.email}</td><td>{u.phone}</td><td>{u.orders}</td></tr>)}</tbody></table>; }

function Sales() { const [s, setS] = useState<any>(null); useEffect(() => { api("/api/admin/reports/sales").then(setS); }, []); if (!s) return <p>Loading…</p>;
  return <div className="rounded-2xl bg-white p-4 shadow-sm"><p>Orders (excluding cancelled): <b>{s.orders}</b></p><p>Revenue: <b>₹{s.revenue}</b></p><p className="mt-2 font-medium">Top products</p>{s.top_products.map((t: any) => <p key={t.name} className="text-sm">{t.name} — {t.units} units</p>)}</div>; }

function Lists() {
  const [co, setCo] = useState<any[]>([]); const [ar, setAr] = useState<any[]>([]); const [n, setN] = useState(0); const [msg, setMsg] = useState("");
  useEffect(() => { api("/api/admin/coupons").then(setCo).catch((e) => setMsg(e.message)); api("/api/admin/delivery-areas").then(setAr).catch((e) => setMsg(e.message)); }, [n]);
  const act = async (fn: () => Promise<any>) => { setMsg(""); try { await fn(); setN(n + 1); } catch (e: any) { setMsg(e.message); } };
  return (<div className="space-y-3 text-sm"><button className="underline" onClick={() => setN(n + 1)}>Refresh lists</button><span className="ml-2 text-red-600">{msg}</span>
    <div><b>Coupons</b>{!co.length && <p className="text-stone-500">None yet.</p>}{co.map((c) => <p key={c.id} className="flex items-center gap-3 border-t py-1"><span className="flex-1">{c.code}: {c.percent_off ? `${c.percent_off}% off` : `₹${c.flat_off} off`}, min ₹{c.min_order} {c.is_active ? "" : "(inactive)"}</span>
      <button className="underline" onClick={() => act(() => api(`/api/admin/coupons/${c.id}`, { method: "PATCH", body: { is_active: !c.is_active } }))}>{c.is_active ? "Deactivate" : "Activate"}</button>
      <button className="text-red-600" onClick={() => confirm(`Delete ${c.code}?`) && act(() => api(`/api/admin/coupons/${c.id}`, { method: "DELETE" }))}>Delete</button></p>)}</div>
    <div><b>Delivery areas</b>{!ar.length && <p className="text-stone-500">None yet (all pincodes accepted, ₹40 delivery, free above ₹500).</p>}{ar.map((a) => <p key={a.id} className="flex items-center gap-3 border-t py-1"><span className="flex-1">{a.pincode}: ₹{a.charge}{a.free_above != null && `, free above ₹${a.free_above}`}</span>
      <button className="underline" onClick={() => { const c = prompt("Delivery charge ₹", String(a.charge)); if (c === null || isNaN(+c)) return; const f = prompt("Free above ₹ (blank for none)", a.free_above ?? ""); act(() => api(`/api/admin/delivery-areas/${a.id}`, { method: "PUT", body: { pincode: a.pincode, charge: +c, free_above: f === null || f === "" ? null : +f } })); }}>Edit</button>
      <button className="text-red-600" onClick={() => confirm(`Remove ${a.pincode}?`) && act(() => api(`/api/admin/delivery-areas/${a.id}`, { method: "DELETE" }))}>Delete</button></p>)}</div></div>);
}

function Settings() {
  const [m, setM] = useState(""); const [cat, setCat] = useState(""); const [co, setCo] = useState({ code: "", kind: "percent", value: "", min: "0" }); const [ar, setAr] = useState({ pincode: "", charge: "40", free: "" });
  const run = async (fn: () => Promise<any>) => { setM(""); try { await fn(); setM("Saved ✓"); } catch (e: any) { setM(e.message); } };
  return (<div className="grid max-w-2xl gap-4"><p className="text-sm">{m}</p>
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => api("/api/admin/categories", { method: "POST", body: { name: cat } })); }}><input className="input" required placeholder="New category name" value={cat} onChange={(e) => setCat(e.target.value)} /><button className="btn">Add</button></form>
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => api("/api/admin/coupons", { method: "POST", body: { code: co.code, [co.kind === "percent" ? "percent_off" : "flat_off"]: +co.value, min_order: +co.min } })); }}>
      <input className="input w-32" required placeholder="CODE" value={co.code} onChange={(e) => setCo({ ...co, code: e.target.value })} /><select className="input w-auto" value={co.kind} onChange={(e) => setCo({ ...co, kind: e.target.value })}><option value="percent">% off</option><option value="flat">₹ off</option></select>
      <input className="input w-24" type="number" required placeholder="Value" value={co.value} onChange={(e) => setCo({ ...co, value: e.target.value })} /><input className="input w-28" type="number" placeholder="Min order" value={co.min} onChange={(e) => setCo({ ...co, min: e.target.value })} /><button className="btn">Add coupon</button></form>
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => api("/api/admin/delivery-areas", { method: "POST", body: { pincode: ar.pincode, charge: +ar.charge, free_above: ar.free === "" ? null : +ar.free } })); }}>
      <input className="input w-32" required pattern="\d{6}" placeholder="Pincode" value={ar.pincode} onChange={(e) => setAr({ ...ar, pincode: e.target.value })} /><input className="input w-28" type="number" placeholder="Charge ₹" value={ar.charge} onChange={(e) => setAr({ ...ar, charge: e.target.value })} /><input className="input w-36" type="number" placeholder="Free above ₹" value={ar.free} onChange={(e) => setAr({ ...ar, free: e.target.value })} /><button className="btn">Add delivery area</button></form>
    <p className="text-xs text-stone-500">Note: once you add any delivery area, only listed pincodes can order.</p><Lists /></div>);
}

function Categories() {
  const [c, setC] = useState<any[]>([]); const [n, setN] = useState(0); const [msg, setMsg] = useState("");
  useEffect(() => { api("/api/categories").then(setC); }, [n]);
  const put = async (cat: any, name: string, image_url: string | null) => { setMsg(""); try { await api(`/api/admin/categories/${cat.id}`, { method: "PUT", body: { name, image_url } }); setN(n + 1); } catch (e: any) { setMsg(e.message); } };
  const image = async (cat: any, file: File) => { try { const fd = new FormData(); fd.append("file", file); const r = await api("/api/admin/upload-image", { method: "POST", body: fd }); await put(cat, cat.name, r.url); } catch (e: any) { setMsg(e.message); } };
  const del = async (cat: any) => { if (!confirm(`Delete "${cat.name}"?`)) return; setMsg(""); try { await api(`/api/admin/categories/${cat.id}`, { method: "DELETE" }); setN(n + 1); } catch (e: any) { setMsg(e.message); } };
  return (<div className="space-y-2"><p className="text-sm text-red-600">{msg}</p>{c.map((x) => (<div key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 text-sm shadow-sm">
    {x.image_url ? <img src={x.image_url} className="h-12 w-12 rounded object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded bg-stone-100">🌿</span>}<b className="flex-1">{x.name}</b>
    <button className="underline" onClick={() => { const v = prompt("Category name", x.name); if (v) put(x, v, x.image_url); }}>Rename</button>
    <label className="cursor-pointer underline">Set image<input type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && image(x, e.target.files[0])} /></label>
    <button className="text-red-600" onClick={() => del(x)}>Delete</button></div>))}<p className="text-xs text-stone-500">Add new categories on the Settings tab. A category with products cannot be deleted.</p></div>);
}

export default function Admin() {
  const { user, loading } = useAuth(); const [tab, setTab] = useState("products");
  if (loading) return <p>Loading…</p>;
  if (!user) return <p>Please <Link className="underline" to="/login">login</Link>.</p>;
  if (user.role !== "admin") return <p className="text-red-600">Admin access only.</p>;
  const T: any = { products: <Products />, categories: <Categories />, orders: <Orders />, customers: <Customers />, sales: <Sales />, settings: <Settings /> };
  return (<div><h1 className="font-display text-2xl text-forest">Admin dashboard</h1>
    <div className="my-4 flex flex-wrap gap-2">{Object.keys(T).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1 capitalize ${tab === t ? "bg-forest text-white" : "bg-white"}`}>{t}</button>)}</div>{T[tab]}</div>);
}
