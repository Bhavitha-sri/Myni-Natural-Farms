import { Link } from "react-router-dom";
import { useCart } from "../context/store";
import { useToast } from "../context/toast";
export default function ProductCard({ p }: { p: any }) {
  const { add } = useCart(); const toast = useToast(); const price = p.discount_price ?? p.price;
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md">
      <Link to={`/products/${p.slug}`} className="relative block aspect-square bg-stone-100">
        {p.images?.[0] ? <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-4xl">🌿</div>}
        {p.is_sample && <span className="absolute left-2 top-2 rounded bg-earth px-2 py-0.5 text-xs text-white">Sample</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <Link to={`/products/${p.slug}`} className="font-medium leading-tight">{p.name}</Link>
        <span className="text-xs text-stone-500">{p.weight}</span>
        <div className="mt-auto flex items-baseline gap-2">
          <b>₹{price}</b>{p.discount_price != null && <s className="text-sm text-stone-400">₹{p.price}</s>}
        </div>
        <button className="btn mt-2 text-sm" disabled={!p.in_stock} onClick={() => { add(p); toast("Added to cart"); }}>{p.in_stock ? "Add to cart" : "Out of stock"}</button>
      </div>
    </div>
  );
}
