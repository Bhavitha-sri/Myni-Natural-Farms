import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api } from "../api/client";
export function Forgot() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: any) => { e.preventDefault(); setBusy(true); try { const r = await api("/api/auth/forgot", { method: "POST", body: { email } }); setMsg(r.message); } catch (x: any) { setMsg(x.message); } finally { setBusy(false); } };
  return (<form onSubmit={submit} className="mx-auto max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-sm"><h1 className="font-display text-2xl text-forest">Forgot password</h1>
    <input className="input" type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="btn w-full" disabled={busy}>Send reset link</button>
    {msg && <p className="text-sm">{msg}</p>}<Link to="/reset" className="block text-sm underline">I already have a reset code</Link></form>);
}
export function Reset() {
  const [sp] = useSearchParams(); const [token, setToken] = useState(sp.get("token") || ""); const [pw, setPw] = useState(""); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false);
  const submit = async (e: any) => { e.preventDefault(); setMsg(""); try { const r = await api("/api/auth/reset", { method: "POST", body: { token, new_password: pw } }); setMsg(r.message); setOk(true); } catch (x: any) { setMsg(x.message); } };
  return (<form onSubmit={submit} className="mx-auto max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-sm"><h1 className="font-display text-2xl text-forest">Reset password</h1>
    <input className="input" required placeholder="Reset code" value={token} onChange={(e) => setToken(e.target.value)} /><input className="input" type="password" required minLength={8} placeholder="New password (min 8)" value={pw} onChange={(e) => setPw(e.target.value)} />
    <button className="btn w-full">Update password</button>{msg && <p className="text-sm">{msg}</p>}{ok && <Link to="/login" className="underline">Go to login</Link>}</form>);
}
