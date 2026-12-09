import { useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { brand } from "../config/brand";
import { policies } from "../content/policies";
export default function Policy() {
  const { slug } = useParams(); const p = policies[slug || ""];
  useEffect(() => { if (p) document.title = `${p.title} | ${brand.name}`; }, [p]);
  if (!p) return <p>Page not found. <Link className="underline" to="/">Home</Link></p>;
  return (<article className="mx-auto max-w-2xl space-y-4">
    <h1 className="font-display text-3xl text-forest">{p.title}</h1>
    {!brand.policiesReviewed && <p className="rounded-xl bg-amber-100 p-3 text-sm">Draft: the owner must review and edit this text before launch.</p>}
    {p.sections.map((s) => <section key={s.h}><h2 className="font-semibold">{s.h}</h2><p className="text-stone-700">{s.p}</p></section>)}
    {(brand.address || brand.contactEmail || brand.contactPhone) && <p className="text-sm text-stone-500">{brand.name} · {brand.address} · {brand.contactEmail} · {brand.contactPhone}</p>}
  </article>);
}
