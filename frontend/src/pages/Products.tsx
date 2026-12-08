import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useFetch } from "../components/useFetch";
export default function Products() {
  const [sp, setSp] = useSearchParams();
  const cats = useFetch<any[]>("/api/categories");
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n); };
  const qs = new URLSearchParams(); ["q", "category", "sort", "max_price", "in_stock"].forEach((k) => sp.get(k) && qs.set(k, sp.get(k)!));
  const { data, loading, error } = useFetch<any[]>(`/api/products?${qs}`);
  return (<div>
    <div className="mb-4 flex flex-wrap gap-2">
      <select className="input w-auto" value={sp.get("category") || ""} onChange={(e) => set("category", e.target.value)}>
        <option value="">All categories</option>{cats.data?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
      <select className="input w-auto" value={sp.get("sort") || "new"} onChange={(e) => set("sort", e.target.value)}>
        <option value="new">Newest</option><option value="popular">Popular</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
      <input className="input w-32" type="number" min="0" placeholder="Max ₹" value={sp.get("max_price") || ""} onChange={(e) => set("max_price", e.target.value)} />
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={sp.get("in_stock") === "true"} onChange={(e) => set("in_stock", e.target.checked ? "true" : "")} />In stock only</label>
    </div>
    {sp.get("q") && <p className="mb-3 text-sm">Results for “{sp.get("q")}”</p>}
    {loading ? <p>Loading…</p> : error ? <p className="text-red-600">{error}</p> : !data?.length ? <p>No products found.</p> :
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{data.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
  </div>);
}
