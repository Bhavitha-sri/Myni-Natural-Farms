import { api } from "../api/client";
import { brand } from "../config/brand";
function loadScript(): Promise<void> {
  return new Promise((res, rej) => { if ((window as any).Razorpay) return res(); const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => res(); s.onerror = () => rej(new Error("Could not load Razorpay")); document.body.appendChild(s); });
}
export async function payRazorpay(order: any, update: (o: any) => void) {
  await loadScript();
  const r = await api(`/api/payments/razorpay/${order.id}/start`, { method: "POST" });
  await new Promise<void>((resolve, reject) => {
    const rz = new (window as any).Razorpay({ key: r.key_id, amount: r.amount, currency: r.currency, order_id: r.razorpay_order_id, name: brand.name,
      handler: async (resp: any) => { try { update(await api("/api/payments/razorpay/verify", { method: "POST", body: { order_id: order.id, ...resp } })); resolve(); } catch (e) { reject(e); } },
      modal: { ondismiss: () => resolve() } });
    rz.open();
  });
}
