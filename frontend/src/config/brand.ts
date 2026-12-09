// Single source of truth for brand identity. Edit here to rebrand.
export const brand = {
  name: "Myni Natural Farms",
  tagline: "Freshness from Home. Crafted with Love.",
  logoText: "Myni Natural Farms",
  whatsapp: "", // e.g. "919876543210"
  contactEmail: "",   // shown on policy pages
  contactPhone: "",
  address: "",        // business address for policy pages
  refundWindow: "",   // e.g. "2 days": how long customers have to report a problem
  policiesReviewed: false, // set true ONLY after you have read and approved the policy text
  upiId: "",    // your real UPI ID; shown to customers who choose UPI
  fssai: "",    // fill with real licence number; shown only if non-empty
  // Only list things that are true of the site. Edit freely; do not add unverified claims.
  whyUs: [
    { title: "Clear product details", text: "Ingredients, allergens, shelf life and storage shown on each product page." },
    { title: "Simple ordering", text: "Pay by UPI, Cash on Delivery, or order through WhatsApp." },
    { title: "No surprises", text: "Delivery charges and discounts are shown before you place the order." },
  ],
  colors: { cream: "#FAF5EA", forest: "#2F5D3A", earth: "#B5803F" },
};
