import React, { useState, createContext, useContext, useEffect, useCallback } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useToast } from "@/components/ui/use-toast";
import { productImages, whatsappLink } from "@/lib/siteConfig";

const CartContext = createContext(null);
const CART_KEY = "abuelitos_cart";

export function useCart() {
  return useContext(CartContext);
}

const maxFor = (stock) => (typeof stock === "number" && stock > 0 ? stock : 99);

function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43a9.38 9.38 0 0 1 9.43 9.44c0 5.2-4.23 9.43-9.44 9.43m8.03-17.47A11.28 11.28 0 0 0 12.05.7C5.8.7.7 5.8.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.3l5.72-1.5a11.33 11.33 0 0 0 5.42 1.38h.01c6.25 0 11.35-5.1 11.35-11.35 0-3.03-1.18-5.88-3.32-8.02" />
    </svg>
  );
}

export { WhatsAppIcon };

export default function AppLayout() {
  const { toast } = useToast();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  });
  const [bump, setBump] = useState(0);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const addToCart = useCallback((product, quantity = 1) => {
    const max = maxFor(product.stock);
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id
            ? { ...item, stock: product.stock, quantity: Math.min(max, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          price: Number(product.price),
          image_url: productImages(product)[0] || null,
          category: product.category,
          stock: product.stock,
          quantity: Math.min(max, quantity),
        },
      ];
    });
    setBump((b) => b + 1);
    toast({ title: "¡Al carrito! 🍬", description: `${product.name} x${quantity}` });
  }, [toast]);

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) return removeFromCart(productId);
    setCart((prev) =>
      prev.map((item) =>
        item.product_id === productId ? { ...item, quantity: Math.min(maxFor(item.stock), quantity) } : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
      <div className="min-h-screen flex flex-col">
        <Navbar cartCount={cartCount} bump={bump} isAdmin={isAdmin} />
        <main className={`flex-1 ${isAdmin ? "pt-16" : "pt-[6.5rem]"}`}>
          <Outlet />
        </main>
        {!isAdmin && <Footer />}

        {!isAdmin && (
          <motion.a
            href={whatsappLink("¡Hola Los Abuelitos! 🍬 Tengo una consulta")}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1, type: "spring" }}
            whileHover={{ scale: 1.1, rotate: -6 }}
            className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center sticker"
            aria-label="Escríbenos por WhatsApp"
          >
            <WhatsAppIcon className="w-7 h-7" />
          </motion.a>
        )}
      </div>
    </CartContext.Provider>
  );
}
