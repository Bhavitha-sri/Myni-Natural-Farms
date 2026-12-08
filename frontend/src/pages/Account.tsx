import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/store";
import ProductCard from "../components/ProductCard";
const STEPS = ["placed", "confirmed", "packed", "out_for_delivery", "delivered"];
const label = (s: string) => s.replace(/_/g, " ");

function Orders() {
  const [o, setO] = useState<any[] | null>(null); const [err, setErr] = useState("");
  useEffect(() => { api("/api/orders").then(setO).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="text-red-600">{err}</p>; if (!o) return <p>Loading…</p>;
  if (!o.length) return <p>No orders yet. <Link className="underline" to="/products">Start shopping</Link></p>;
  return <div className="space-y-4">{o.map((x) => (<div key={x.id} className="rounded-2xl bg-white p-4 shadow-sm">
    <div className="flex justify-between"><b>Order #{x.id}</b><span className="text-sm">{x.created_at?.slice(0, 10)}</span></div>
    {x.status === "cancelled" ? <p className="mt-2 text-sm font-medium text-red-600">Cancelled</p> :
      <div className="mt-2 flex flex-wrap gap-1 text-xs">{STEPS.map((s, i) => <span key={s} className={`rounded-full px-2 py-0.5 ${i <= STEPS.indexOf(x.status) ? "bg-forest text-white" : "bg-stone-200"}`}>{label(s)}</span>)}</div>}
    <ul className="mt-2 text-sm">{x.items.map((i: any, k: number) => <li key={k}>{i.name} × {i.quantity} — ₹{i.unit_price * i.quantity}</li>)}</ul>
    <p className="mt-2 text-sm">Delivery ₹{x.delivery_charge} · Discount ₹{x.discount} · <b>Total ₹{x.total}</b></p>
    <p className="text-xs text-stone-500">{x.payment_method.toUpperCase()} · payment {x.payment_status}</p></div>))}</div>;
}

function Addresses() {
  const [list, setList] = useState<any[]>([]); const [n, setN] = useState(0); const [err, setErr] = useState("");
  const [f, setF] = useState({ label: "Home", line1: "", city: "", state: "", pincode: "" });
  useEffect(() => { api("/api/me/addresses").then(setList).catch((e) => setErr(e.message)); }, [n]);
  const add = async (e: any) => { e.preventDefault(); setErr(""); try { await api("/api/me/addresses", { method: "POST", body: f }); setF({ ...f, line1: "", city: "", state: "", pincode: "" }); setN(n + 1); } catch (x: any) { setErr(x.message); } };
  const del = async (id: number) => { await api(`/api/me/addresses/${id}`, { method: "DELETE" }); setN(n + 1); };
  const on = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (<div className="grid gap-6 md:grid-cols-2"><div className="space-y-2">
    {!list.length && <p>No saved addresses.</p>}
    {list.map((a) => <div key={a.id} className="flex justify-between rounded-2xl bg-white p-3 text-sm shadow-sm"><span><b>{a.label}</b><br />{a.line1}, {a.city}, {a.state} {a.pincode}</span><button className="text-red-600" onClick={() => del(a.id)}>Delete</button></div>)}</div>
    <form onSubmit={add} className="space-y-2"><input className="input" placeholder="Label (Home, Work)" value={f.label} onChange={on("label")} />
      <input className="input" placeholder="Address" required value={f.line1} onChange={on("line1")} /><input className="input" placeholder="City" required value={f.city} onChange={on("city")} />
      <input className="input" placeholder="State" required value={f.state} onChange={on("state")} /><input className="input" placeholder="Pincode" required pattern="\d{6}" value={f.pincode} onChange={on("pincode")} />
      {err && <p className="text-sm text-red-600">{err}</p>}<button className="btn">Save address</button></form></div>);
}

function Wishlist() {
  const [l, setL] = useState<any[] | null>(null);
  useEffect(() => { api("/api/wishlist").then(setL).catch(() => setL([])); }, []);
  if (!l) return <p>Loading…</p>; if (!l.length) return <p>Your wishlist is empty.</p>;
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{l.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}

function Profile() {
  const { user, refresh } = useAuth(); const [name, setName] = useState(user.name); const [phone, setPhone] = useState(user.phone || ""); const [msg, setMsg] = useState("");
  const save = async (e: any) => { e.preventDefault(); setMsg(""); try { await api("/api/me", { method: "PATCH", body: { name, phone: phone || null } }); await refresh(); setMsg("Saved ✓"); } catch (x: any) { setMsg(x.message); } };
  return (<form onSubmit={save} className="max-w-sm space-y-2"><p className="text-sm text-stone-500">Email: {user.email}</p><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /><input className="input" placeholder="Phone" pattern="\+?\d{10,13}" value={phone} onChange={(e) => setPhone(e.target.value)} /><button className="btn">Save profile</button><p className="text-sm">{msg}</p></form>);
}

export default function Account() {
  const { user, loading } = useAuth(); const [tab, setTab] = useState("orders");
  if (loading) return <p>Loading…</p>; if (!user) return <p>Please <Link className="underline" to="/login">login</Link>.</p>;
  return (<div><h1 className="font-display text-2xl text-forest">Hello, {user.name}</h1><p className="text-sm text-stone-500">{user.email}</p>
    <div className="my-4 flex gap-2">{["orders", "addresses", "wishlist", "profile"].map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1 capitalize ${tab === t ? "bg-forest text-white" : "bg-white"}`}>{t}</button>)}</div>
    {tab === "orders" ? <Orders /> : tab === "addresses" ? <Addresses /> : tab === "profile" ? <Profile /> : <Wishlist />}</div>);
}
