export function jsonLd(p: any) {
  try {
    document.getElementById("ld-product")?.remove();
    const data: any = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description || p.name, image: p.images || [],
      offers: { "@type": "Offer", priceCurrency: "INR", price: String(p.discount_price ?? p.price), availability: p.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: location.href } };
    if (p.rating && p.review_count > 0) data.aggregateRating = { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.review_count };
    const s = document.createElement("script"); s.id = "ld-product"; s.type = "application/ld+json"; s.textContent = JSON.stringify(data); document.head.appendChild(s);
  } catch {}
}
