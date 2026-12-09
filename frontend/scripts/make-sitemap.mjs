// Runs before the build. Writes public/sitemap.xml and public/robots.txt. Never fails the build.
import { writeFileSync, mkdirSync } from "node:fs";
const site = (process.env.SITE_URL || "").replace(/\/$/, "");
const api = (process.env.VITE_API_URL || "").replace(/\/$/, "");
mkdirSync("public", { recursive: true });
const rules = ["User-agent: *", "Allow: /", "Disallow: /admin", "Disallow: /checkout", "Disallow: /account", "Disallow: /cart"];
if (site) {
  const urls = ["/", "/products", "/policy/privacy", "/policy/terms", "/policy/shipping", "/policy/refunds"];
  if (api) {
    try {
      const cats = await (await fetch(api + "/api/categories", { signal: AbortSignal.timeout(90000) })).json(); cats.forEach((c) => urls.push("/category/" + encodeURIComponent(c.slug)));
      const prods = await (await fetch(api + "/api/products?limit=100", { signal: AbortSignal.timeout(90000) })).json(); prods.forEach((p) => urls.push("/products/" + encodeURIComponent(p.slug)));
    } catch (e) { console.warn("sitemap: could not load categories/products:", e.message); }
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => `  <url><loc>${site}${u}</loc></url>`).join("\n") + "\n</urlset>\n";
  writeFileSync("public/sitemap.xml", xml); rules.push("Sitemap: " + site + "/sitemap.xml");
}
writeFileSync("public/robots.txt", rules.join("\n") + "\n");
console.log("sitemap/robots written", site ? "for " + site : "(SITE_URL not set)");
