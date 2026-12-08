import { Link } from "react-router-dom";
import { brand } from "../config/brand";
import ProductCard from "../components/ProductCard";
import { useFetch } from "../components/useFetch";
import { Why, Testimonials, Newsletter, RecentlyViewed } from "../components/HomeExtras";
function Row({ title, path }: { title: string; path: string }) {
  const { data, loading, error } = useFetch<any[]>(path);
  return (<section className="mt-10"><h2 className="mb-4 font-display text-2xl text-forest">{title}</h2>
    {loading ? <p>Loading…</p> : error ? <p className="text-red-600">{error}</p> : !data?.length ? <p className="text-stone-500">Nothing here yet.</p> :
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{data.map((p) => <ProductCard key={p.id} p={p} />)}</div>}</section>);
}
export default function Home() {
  const cats = useFetch<any[]>("/api/categories");
  return (<>
    <section className="rounded-3xl bg-forest px-6 py-14 text-center text-cream md:py-20">
      <h1 className="font-display text-4xl md:text-5xl">{brand.tagline}</h1>
      <p className="mx-auto mt-3 max-w-xl opacity-90">Homemade snacks, millet products, pickles, powders and handcrafted gifts.</p>
      <Link to="/products" className="mt-6 inline-block rounded-full bg-earth px-8 py-3 font-semibold text-white">Shop now</Link>
    </section>
    <section className="mt-10"><h2 className="mb-4 font-display text-2xl text-forest">Shop by category</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cats.data?.map((c) => (<Link key={c.id} to={`/category/${c.slug}`} className="overflow-hidden rounded-2xl bg-white text-center font-medium shadow-sm hover:shadow-md">{c.image_url ? <img src={c.image_url} alt={c.name} className="h-24 w-full object-cover" /> : <div className="flex h-24 items-center justify-center bg-stone-100 text-3xl">🌿</div>}<p className="p-3">{c.name}</p></Link>))}
      </div></section>
    <Row title="Best sellers" path="/api/products?sort=popular&limit=8" />
    <Row title="Fresh and healthy" path="/api/products?category=healthy-snacks&limit=4" />
    <Row title="Handmade collection" path="/api/products?category=handmade-crafts&limit=4" />
    <Row title="Special discounts" path="/api/products?on_sale=true&limit=4" />
    <Row title="New arrivals" path="/api/products?sort=new&limit=4" />
    <Why />
    <Testimonials />
    <RecentlyViewed />
    <Newsletter />
  </>);
}
