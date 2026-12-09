import { useState, useEffect } from "react";
import { pushRecent } from "../lib/recent";
import { jsonLd } from "../lib/seo";
import { useParams } from "react-router-dom";
import { brand } from "../config/brand";
import { useCart } from "../context/store";
import { useFetch } from "../components/useFetch";
import ProductCard from "../components/ProductCard";
import { WishlistButton, ReviewForm } from "../components/Extras";
export default function ProductDetail() {
  const { slug } = useParams(); const { data: p, loading, error } = useFetch<any>(`/api/products/${slug}`);
  const { add } = useCart(); const [qty, setQty] = useState(1); const [img, setImg] = useState(0); const [added, setAdded] = useState(false);
  useEffect(() => { if (p) { document.title = `${p.name} | ${brand.name}`; const m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute("content", (p.description || p.name).slice(0, 150)); pushRecent(p); jsonLd(p); } }, [p]);
  const rev = useFetch<any[]>(p ? `/api/products/${p.id}/reviews` : "/api/categories");
  if (loading) return <p>Loading…</p>; if (error || !p) return <p className="text-red-600">{error || "Not found"}</p>;
  const price = p.discount_price ?? p.price;
  const Fact = ({ k, v }: { k: string; v?: string }) => v ? <p><b>{k}:</b> {v}</p> : null;
  return (<div>
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <div className="aspect-square overflow-hidden rounded-2xl bg-stone-100">{p.images?.[img] ? <img src={p.images[img]} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-6xl">🌿</div>}</div>
        <div className="mt-2 flex gap-2">{p.images?.map((u: string, i: number) => <img key={u} src={u} onClick={() => setImg(i)} className="h-16 w-16 cursor-pointer rounded-lg object-cover" />)}</div>
      </div>
      <div className="space-y-3">
        <h1 className="font-display text-3xl text-forest">{p.name}</h1>
        {p.is_sample && <span className="rounded bg-earth px-2 py-0.5 text-xs text-white">Sample data</span>}
        <p className="text-2xl font-bold">₹{price} {p.discount_price != null && <s className="text-base font-normal text-stone-400">₹{p.price}</s>}</p>
        <p className="text-sm text-stone-600">{p.weight} · {p.in_stock ? `In stock (${p.stock})` : "Out of stock"}</p>
        <p>{p.description}</p>
        <WishlistButton pid={p.id} />
        <div className="space-y-1 text-sm"><Fact k="Ingredients" v={p.ingredients} /><Fact k="Allergens" v={p.allergens} /><Fact k="Shelf life" v={p.shelf_life} /><Fact k="Storage" v={p.storage} /><Fact k="FSSAI" v={p.fssai_info} /></div>
        <div className="flex items-center gap-3">
          <input type="number" min={1} max={Math.max(1, p.stock)} className="input w-20" value={qty} onChange={(e) => setQty(Math.max(1, +e.target.value || 1))} />
          <button className="btn" disabled={!p.in_stock} onClick={() => { add(p, qty); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>{added ? "Added ✓" : "Add to cart"}</button>
        </div>
      </div>
    </div>
    <ReviewForm pid={p.id} />
    <h2 className="mt-10 font-display text-xl text-forest">Reviews {p.rating ? `(${p.rating.toFixed(1)}★, ${p.review_count})` : ""}</h2>
    {Array.isArray(rev.data) && rev.data.length && rev.data[0].rating ? rev.data.map((r: any, i: number) => <p key={i} className="mt-2 text-sm"><b>{r.author}</b> {"★".repeat(r.rating)} {r.comment}</p>) : <p className="text-sm text-stone-500">No reviews yet.</p>}
    {!!p.related?.length && <><h2 className="mb-3 mt-10 font-display text-xl text-forest">Related products</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{p.related.map((r: any) => <ProductCard key={r.id} p={r} />)}</div></>}
  </div>);
}
