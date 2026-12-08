import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { brand } from "../config/brand";
import { payRazorpay } from "../lib/razorpay";
import { useAuth, useCart } from "../context/store";
export default function Checkout() {
  const { user, loading } = useAuth(); const { items, clear } = useCart();
  const [a, setA] = useState({ line1: "", city: "", state: "", pincode: localStorage.getItem("pincode") || "" });
  const [rz, setRz] = useState(false); useEffect(() => { api("/api/payments/config").then((c) => setRz(c.razorpay_enabled)).catch(() => {}); }, []);
  const [saved, setSaved] = useState<any[]>([]); useEffect(() => { api<any[]>("/api/me/addresses").then(setSaved).catch(() => {}); }, []);
  const [phone, setPhone] = useState(""); const [notes, setNotes] = useState(""); const [pay, setPay] = useState("cod"); const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<any>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState<any>(null);
  const lines = items.map((i: any) => ({ product_id: i.id, quantity: i.qty }));
  useEffect(() => { if (!lines.length) return;
    api("/api/orders/quote", { method: "POST", body: { items: lines, coupon_code: coupon || null, pincode: a.pincode || null } })
      .then((q) => { setQuote(q); setErr(""); }).catch((e) => { setQuote(null); setErr(e.message); }); }, [items, coupon, a.pincode]);
  if (done) return <div className="py-12 text-center"><h1 className="font-display text-3xl text-forest">Order #{done.id} placed</h1>
    <p className="mt-2">Total ₹{done.total} · Payment: {done.payment_method.toUpperCase()} ({done.payment_status})</p>
    <p className="mt-1 text-sm text-stone-600">Payment is confirmed manually by our team; your order shows as pending until then.</p>
    {done.payment_method === "razorpay" && done.payment_status !== "paid" && <button className="btn mt-3" onClick={() => payRazorpay(done, setDone).catch((e: any) => alert(e.message))}>Pay now</button>}
    {done.payment_method === "upi" && (brand.upiId ? <p className="mt-3">Pay ₹{done.total} to UPI ID <b>{brand.upiId}</b> and mention order #{done.id}. We mark it paid after we see the payment.</p> : <p className="mt-3">We will contact you with UPI payment details for this order.</p>)}
    {done.payment_method === "whatsapp" && (brand.whatsapp ? <a className="btn mt-3" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(`Hi, I placed order #${done.id} (₹${done.total}).`)}`}>Continue on WhatsApp</a> : <p className="mt-3">We will contact you on your phone to complete this order.</p>)}</div>;
  if (loading) return <p>Loading…</p>;
  if (!user) return <p>Please <Link className="underline" to="/login">login</Link> to check out.</p>;
  if (!items.length) return <p>Your cart is empty. <Link className="underline" to="/products">Shop</Link></p>;
  const on = (k: string) => (e: any) => setA({ ...a, [k]: e.target.value });
  const place = async (e: any) => { e.preventDefault(); setBusy(true); setErr("");
    try { const o = await api("/api/orders", { method: "POST", body: { items: lines, coupon_code: coupon || null, address: a, phone, instructions: notes || null, payment_method: pay } }); clear(); setDone(o); if (pay === "razorpay") await payRazorpay(o, setDone); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  return (<form onSubmit={place} className="grid max-w-3xl gap-6 md:grid-cols-2">
    <div className="space-y-3"><h1 className="font-display text-2xl text-forest">Delivery details</h1>
      {saved.length > 0 && <select className="input" defaultValue="" onChange={(e) => { const x = saved.find((s) => String(s.id) === e.target.value); if (x) setA({ line1: x.line1, city: x.city, state: x.state, pincode: x.pincode }); }}><option value="">Use a saved address…</option>{saved.map((s) => <option key={s.id} value={s.id}>{s.label}: {s.line1}, {s.city}</option>)}</select>}
      <input className="input" placeholder="Address" required value={a.line1} onChange={on("line1")} />
      <input className="input" placeholder="City" required value={a.city} onChange={on("city")} />
      <input className="input" placeholder="State" required value={a.state} onChange={on("state")} />
      <input className="input" placeholder="Pincode (6 digits)" required pattern="\d{6}" value={a.pincode} onChange={on("pincode")} />
      <input className="input" placeholder="Phone" required pattern="\+?\d{10,13}" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <textarea className="input" placeholder="Delivery instructions (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
    </div>
    <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm"><h2 className="font-display text-xl text-forest">Summary</h2>
      {items.map((i: any) => <p key={i.id} className="flex justify-between text-sm"><span>{i.name} × {i.qty}</span><span>₹{i.price * i.qty}</span></p>)}
      <input className="input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
      {quote && <div className="space-y-1 border-t pt-2 text-sm"><p className="flex justify-between"><span>Subtotal</span><span>₹{quote.subtotal}</span></p>
        <p className="flex justify-between"><span>Discount</span><span>−₹{quote.discount}</span></p><p className="flex justify-between"><span>Delivery</span><span>₹{quote.delivery_charge}</span></p>
        <p className="flex justify-between text-base font-bold"><span>Total</span><span>₹{quote.total}</span></p></div>}
      <select className="input" value={pay} onChange={(e) => setPay(e.target.value)}><option value="cod">Cash on Delivery</option><option value="upi">UPI (confirmed manually)</option><option value="whatsapp">WhatsApp-assisted order</option>{rz && <option value="razorpay">Pay online (Razorpay)</option>}</select>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy || !quote}>{busy ? "Placing…" : "Place order"}</button></div>
  </form>);
}
