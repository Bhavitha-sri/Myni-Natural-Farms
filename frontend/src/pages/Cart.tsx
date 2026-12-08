import { Link } from "react-router-dom";
import { useCart } from "../context/store";
export default function Cart() {
  const { items, setQty, remove } = useCart();
  const sub = items.reduce((n: number, i: any) => n + i.price * i.qty, 0);
  if (!items.length) return <div className="py-16 text-center"><p className="text-lg">Your cart is empty.</p><Link to="/products" className="btn mt-4">Start shopping</Link></div>;
  return (<div className="max-w-2xl space-y-3">
    <h1 className="font-display text-2xl text-forest">Your cart</h1>
    {items.map((i: any) => (<div key={i.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
      <Link to={`/products/${i.slug}`} className="flex-1 font-medium">{i.name}<br /><span className="text-sm font-normal text-stone-500">₹{i.price}</span></Link>
      <button className="rounded-full border px-3" onClick={() => setQty(i.id, i.qty - 1)}>−</button><span>{i.qty}</span>
      <button className="rounded-full border px-3" onClick={() => setQty(i.id, i.qty + 1)}>+</button>
      <b className="w-20 text-right">₹{i.price * i.qty}</b><button className="text-red-600" onClick={() => remove(i.id)}>✕</button></div>))}
    <p className="text-right text-lg">Subtotal: <b>₹{sub}</b> <span className="block text-xs text-stone-500">Delivery and coupon discounts are calculated at checkout.</span></p>
    <div className="text-right"><Link to="/checkout" className="btn">Proceed to checkout</Link></div>
  </div>);
}
