import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/store";

export function WishlistButton({ pid }: { pid: number }) {
  const { user } = useAuth(); const [on, setOn] = useState(false); const [msg, setMsg] = useState("");
  useEffect(() => { if (user) api<any[]>("/api/wishlist").then((l) => setOn(l.some((p) => p.id === pid))).catch(() => {}); }, [user, pid]);
  if (!user) return <p className="text-sm text-stone-500">Login to save to your wishlist.</p>;
  const toggle = async () => { try { await api(`/api/wishlist/${pid}`, { method: on ? "DELETE" : "PUT" }); setOn(!on); setMsg(""); } catch (e: any) { setMsg(e.message); } };
  return <div><button className="rounded-full border border-forest px-4 py-1 text-sm text-forest" onClick={toggle}>{on ? "♥ In wishlist" : "♡ Add to wishlist"}</button>{msg && <span className="ml-2 text-sm text-red-600">{msg}</span>}</div>;
}

export function ReviewForm({ pid }: { pid: number }) {
  const { user } = useAuth(); const [rating, setRating] = useState(5); const [comment, setComment] = useState(""); const [msg, setMsg] = useState("");
  if (!user) return null;
  const submit = async (e: any) => { e.preventDefault(); setMsg("");
    try { await api(`/api/products/${pid}/reviews`, { method: "POST", body: { rating, comment } }); setMsg("Thanks! Review saved. Refresh to see it."); }
    catch (x: any) { setMsg(x.message); } };
  return (<form onSubmit={submit} className="mt-4 max-w-md space-y-2 rounded-2xl bg-white p-4 shadow-sm">
    <p className="font-medium">Write a review <span className="text-xs font-normal text-stone-500">(only for delivered orders)</span></p>
    <select className="input" value={rating} onChange={(e) => setRating(+e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
    <textarea className="input" maxLength={1000} placeholder="Your experience" value={comment} onChange={(e) => setComment(e.target.value)} />
    <button className="btn">Submit review</button>{msg && <p className="text-sm">{msg}</p>}</form>);
}
