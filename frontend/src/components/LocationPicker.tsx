import { useState } from "react";
import { api } from "../api/client";
export default function LocationPicker() {
  const [pin, setPin] = useState(localStorage.getItem("pincode") || ""); const [open, setOpen] = useState(false); const [val, setVal] = useState(pin); const [msg, setMsg] = useState("");
  const check = async (e: any) => { e.preventDefault(); setMsg("");
    try { const r = await api(`/api/delivery/check?pincode=${val}`); if (r.deliverable) { localStorage.setItem("pincode", val); setPin(val); setOpen(false); } else setMsg("Sorry, we do not deliver here yet."); }
    catch (x: any) { setMsg(x.message); } };
  return (<div className="relative"><button type="button" onClick={() => setOpen(!open)}>📍 {pin || "Set location"}</button>
    {open && <form onSubmit={check} className="absolute right-0 top-full z-20 mt-2 w-56 space-y-2 rounded-xl border bg-white p-3 shadow-lg"><input className="input" pattern="\d{6}" required placeholder="6-digit pincode" value={val} onChange={(e) => setVal(e.target.value)} /><button className="btn w-full">Check delivery</button>{msg && <p className="text-xs text-red-600">{msg}</p>}</form>}</div>);
}
