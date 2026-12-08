const K = "recent";
export function getRecent(): any[] { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; } }
export function pushRecent(p: any) {
  try { const slim = { id: p.id, slug: p.slug, name: p.name, price: p.price, discount_price: p.discount_price, weight: p.weight, images: p.images, in_stock: p.in_stock, is_sample: p.is_sample };
    localStorage.setItem(K, JSON.stringify([slim, ...getRecent().filter((x) => x.id !== p.id)].slice(0, 8))); } catch {}
}
