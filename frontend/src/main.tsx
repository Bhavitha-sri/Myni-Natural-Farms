import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { brand } from "./config/brand";
import { AuthProvider, CartProvider } from "./context/store";
import { ToastProvider } from "./context/toast";
import "./index.css";
const r = document.documentElement.style;
r.setProperty("--cream", brand.colors.cream); r.setProperty("--forest", brand.colors.forest);
r.setProperty("--earth", brand.colors.earth); document.title = brand.name;
ReactDOM.createRoot(document.getElementById("root")!).render(
  <BrowserRouter><AuthProvider><CartProvider><ToastProvider><App /></ToastProvider></CartProvider></AuthProvider></BrowserRouter>);
