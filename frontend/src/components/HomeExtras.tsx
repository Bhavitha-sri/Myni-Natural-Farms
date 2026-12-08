import { useState } from "react";
import { brand } from "../config/brand";
import { api } from "../api/client";
import { useFetch } from "./useFetch";
import ProductCard from "./ProductCard";
import { getRecent } from "../lib/recent";

export function Why() {
  return (<section className="mt-10"><h2 className="mb-4 font-display text-2xl text-forest">Why choose {brand.name}</h2>
    <div className="grid gap-4 md:grid-cols-3">{brand.whyUs.map((w) => <div key={w.title} className="rounded-2xl bg-white p-5 shadow-sm"><h3 className="font-semibold text-forest">{w.title}</h3><p className="mt-1 text-sm text-stone-600">{w.text}</p></div>)}</div></section>);
}

export function Testimonials() {
  const { data } = useFetch<any[]>("/api/testimonials");
  if (!data?.length) return null; // shown only when real reviews exist
  return (<section className="mt-10"><h2 className="mb-4 font-display text-2xl text-forest">What customers say</h2>
    <div className="grid gap-4 md:grid-cols-3">{data.map((t, i) => <figure key={i} className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-earth">{"★".repeat(t.rating)}</p><blockquote className="mt-1 text-sm">{t.comment}</blockquote><figcaption className="mt-2 text-xs text-stone-500">— {t.author}, on {t.product}</figcaption></figure>)}</div></section>);
}

export function Newsletter() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState("");
  const submit = async (e: any) => { e.preventDefault(); setMsg(""); try { await api("/api/newsletter", { method: "POST", body: { email } }); setMsg("Thanks for subscribing!"); setEmail(""); } catch (x: any) { setMsg(x.message); } };
  return (<section className="mt-10 rounded-3xl bg-white p-8 text-center shadow-sm"><h2 className="font-display text-2xl text-forest">Stay in the loop</h2>
    <p className="text-sm text-stone-600">Get updates on new products and offers.</p>
    <form onSubmit={submit} className="mx-auto mt-4 flex max-w-md gap-2"><input className="input" type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="btn">Subscribe</button></form>
    {msg && <p className="mt-2 text-sm">{msg}</p>}</section>);
}

export function RecentlyViewed() {
  const items = getRecent(); if (!items.length) return null;
  return (<section className="mt-10"><h2 className="mb-4 font-display text-2xl text-forest">Recently viewed</h2>
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{items.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}</div></section>);
}
