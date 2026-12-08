import { useParams } from "react-router-dom";
import { brand } from "../config/brand";
import ProductCard from "../components/ProductCard";
import { useFetch } from "../components/useFetch";
import { useEffect } from "react";
export default function Category() {
  const { slug } = useParams(); const cats = useFetch<any[]>("/api/categories"); const { data, loading, error } = useFetch<any[]>(`/api/products?category=${slug}&limit=100`);
  const cat = cats.data?.find((c) => c.slug === slug);
  useEffect(() => { if (cat) document.title = `${cat.name} | ${brand.name}`; }, [cat]);
  return (<div>
    <div className="relative mb-6 overflow-hidden rounded-3xl bg-forest text-cream">{cat?.image_url && <img src={cat.image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
      <h1 className="relative px-6 py-10 font-display text-3xl">{cat?.name || "Category"}</h1></div>
    {loading ? <p>Loading…</p> : error ? <p className="text-red-600">{error}</p> : !data?.length ? <p>No products in this category yet.</p> :
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{data.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
  </div>);
}
