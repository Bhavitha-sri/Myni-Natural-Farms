import { brand } from "../config/brand";
const contact = [brand.contactEmail, brand.contactPhone].filter(Boolean).join(" / ") || "the contact details shown on this site";
const window_ = brand.refundWindow || "a short time";
type Policy = { title: string; sections: { h: string; p: string }[] };
// DRAFT TEXT: replace with terms that match how you actually run your business, and have a professional review it.
export const policies: Record<string, Policy> = {
  privacy: { title: "Privacy Policy", sections: [
    { h: "What we collect", p: "When you register or order we collect your name, email, phone number, delivery address and order details. If you subscribe to updates we store your email address." },
    { h: "How we use it", p: "We use this information to create your account, deliver and support your orders, and send order-related messages. We do not sell your personal information." },
    { h: "Payments", p: "Online card/UPI payments, when enabled, are processed by the payment provider. We do not store card details." },
    { h: "Your choices", p: `To correct or delete your information, contact us at ${contact}.` }] },
  terms: { title: "Terms of Use", sections: [
    { h: "Using this site", p: `${brand.name} sells homemade and handcrafted products. By placing an order you confirm the details you give are correct.` },
    { h: "Products and prices", p: "Product details, prices and availability are shown on each product page and may change. The price shown at checkout is the price you pay." },
    { h: "Orders", p: "An order is confirmed once we accept it. We may cancel an order if an item is unavailable, and will tell you if that happens." },
    { h: "Contact", p: `Questions about these terms: ${contact}.` }] },
  shipping: { title: "Shipping and Delivery", sections: [
    { h: "Where we deliver", p: "We deliver to the pincodes accepted at checkout. Use the location button at the top of the site to check your pincode." },
    { h: "Charges", p: "Delivery charges and any free-delivery threshold are shown before you place your order." },
    { h: "Delivery time", p: `Delivery times depend on your location and the product. Contact us at ${contact} for your order's status.` }] },
  refunds: { title: "Cancellation and Refunds", sections: [
    { h: "Problems with an order", p: `If an item arrives damaged or is not what you ordered, contact us within ${window_} of delivery at ${contact} with your order number.` },
    { h: "Cancellations", p: "You can ask to cancel an order before it is packed. Contact us with your order number." },
    { h: "Refunds", p: "Approved refunds are returned to the original payment method or as agreed with you." }] },
};
