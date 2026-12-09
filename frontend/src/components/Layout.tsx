import { ReactNode, useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import LocationPicker from "./LocationPicker";
import SearchBox from "./SearchBox";
import { brand } from "../config/brand";
import { useAuth, useCart } from "../context/store";
export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth(); const { count } = useCart();
  const [q, setQ] = useState(""); const nav = useNavigate(); const loc = useLocation();
  useEffect(() => { const T: any = { "/products": "Shop", "/cart": "Your cart", "/checkout": "Checkout", "/login": "Login", "/account": "My account", "/admin": "Admin", "/forgot": "Forgot password", "/reset": "Reset password" };
    if (T[loc.pathname]) document.title = `${T[loc.pathname]} | ${brand.name}`; else if (loc.pathname === "/") document.title = `${brand.name} | ${brand.tagline}`; }, [loc.pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-forest py-1.5 text-center text-sm text-cream">{brand.tagline}</div>
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="font-display text-2xl font-bold text-forest">{brand.logoText}</Link>
          <SearchBox />
          <nav className="ml-auto flex items-center gap-4 text-sm font-medium">
            <LocationPicker />
            <Link to="/products">Shop</Link>
            {user?.role === "admin" && <Link to="/admin">Admin</Link>}
            {user && <Link to="/account">My account</Link>}
            {user ? <button onClick={logout}>Logout ({user.name.split(" ")[0]})</button> : <Link to="/login">Login</Link>}
            <Link to="/cart" className="btn px-4 py-1.5">Cart ({count})</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="mt-10 bg-forest py-8 text-center text-sm text-cream">
        <p className="font-display text-lg">{brand.name}</p><p>{brand.tagline}</p>
        <p className="mt-3 space-x-4 text-xs underline"><Link to="/policy/privacy">Privacy</Link><Link to="/policy/terms">Terms</Link><Link to="/policy/shipping">Shipping</Link><Link to="/policy/refunds">Refunds</Link></p>
        {brand.fssai && <p className="mt-2">FSSAI Lic. No. {brand.fssai}</p>}
      </footer>
      {brand.whatsapp && <a href={`https://wa.me/${brand.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-20 rounded-full bg-green-600 px-4 py-3 font-medium text-white shadow-lg">WhatsApp</a>}
    </div>
  );
}
