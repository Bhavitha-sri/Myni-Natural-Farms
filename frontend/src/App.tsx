import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Checkout from "./pages/Checkout";
import Account from "./pages/Account";
import Admin from "./pages/Admin";
import Policy from "./pages/Policy";
import Category from "./pages/Category";
import { Forgot, Reset } from "./pages/Recover";
export default function App() {
  return (
    <Layout><Routes>
      <Route path="/" element={<Home />} />
      <Route path="/products" element={<Products />} />
      <Route path="/products/:slug" element={<ProductDetail />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/account" element={<Account />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/forgot" element={<Forgot />} />
      <Route path="/reset" element={<Reset />} />
      <Route path="/category/:slug" element={<Category />} />
      <Route path="/policy/:slug" element={<Policy />} />
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<p className="p-10 text-center">Page not found.</p>} />
    </Routes></Layout>
  );
}
