import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/store";
export default function Login() {
  const { login, register } = useAuth(); const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [f, setF] = useState({ name: "", email: "", password: "", phone: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: any) => { e.preventDefault(); setBusy(true); setErr("");
    try { mode === "login" ? await login(f.email, f.password) : await register(f.name, f.email, f.password, f.phone); nav("/"); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  const on = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (<form onSubmit={submit} className="mx-auto max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-sm">
    <h1 className="font-display text-2xl text-forest">{mode === "login" ? "Login" : "Create account"}</h1>
    {mode === "register" && <><input className="input" placeholder="Name" required value={f.name} onChange={on("name")} /><input className="input" placeholder="Phone (optional)" value={f.phone} onChange={on("phone")} /></>}
    <input className="input" type="email" placeholder="Email" required value={f.email} onChange={on("email")} />
    <input className="input" type="password" placeholder="Password (min 8)" required minLength={8} value={f.password} onChange={on("password")} />
    {err && <p className="text-sm text-red-600">{err}</p>}
    <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Login" : "Register"}</button>
    {mode === "login" && <Link to="/forgot" className="block text-sm underline">Forgot password?</Link>}
    <button type="button" className="text-sm underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "New here? Create an account" : "Have an account? Login"}</button>
  </form>);
}
