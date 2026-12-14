import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ShoppingBag, Menu, Store, Truck } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { motion, AnimatePresence } from "framer-motion";
import Logo from "@/components/brand/Logo";
import { SITE } from "@/lib/siteConfig";

const NAV_LINKS = [
  { label: "Inicio", path: "/" },
  { label: "Dulces", path: "/catalogo" },
  { label: "Ofertas", path: "/catalogo?ofertas=1" },
  { label: "Nosotros", path: "/nosotros" },
];

const linkClass = ({ isActive }) =>
  `relative font-heading text-[15px] font-medium transition-colors hover:text-primary ${
    isActive ? "text-primary" : "text-foreground/80"
  }`;

export default function Navbar({ cartCount = 0, bump = 0, isAdmin = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      {!isAdmin && (
        <div className="h-10 bg-foreground text-background overflow-hidden flex items-center">
          <div className="flex whitespace-nowrap animate-marquee font-heading text-sm">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={k === 1}>
                <span className="flex items-center gap-2"><Truck className="w-4 h-4 text-secondary" /> Despacho a toda la Región Metropolitana</span>
                <span>🍭</span>
                <span className="flex items-center gap-2"><Store className="w-4 h-4 text-secondary" /> Retiro gratis en {SITE.address}, {SITE.commune}</span>
                <span>🍫</span>
                <span>Paga con MercadoPago o coordina por WhatsApp</span>
                <span>🐻</span>
                <span>Cajas de regalo para cumpleaños y fechas especiales</span>
                <span>🍬</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-background/90 backdrop-blur-lg border-b-2 border-foreground/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label={`Inicio ${SITE.fullName}`}>
            <Logo />
          </Link>

          {isAdmin ? (
            <Link to="/" className="font-heading text-sm text-muted-foreground hover:text-primary flex items-center gap-1.5">
              <Store className="w-4 h-4" /> Ver tienda
            </Link>
          ) : (
            <>
              <nav className="hidden md:flex items-center gap-8">
                {NAV_LINKS.map((link) => (
                  <NavLink key={link.path} to={link.path} end={link.path === "/"} className={linkClass}>
                    {link.label}
                  </NavLink>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <Link
                  to="/carrito"
                  className="relative flex items-center gap-2 bg-primary text-primary-foreground rounded-full pl-3 pr-4 h-10 sticker sticker-hover font-heading text-sm"
                  aria-label={`Carrito (${cartCount} productos)`}
                >
                  <motion.span key={bump} animate={bump ? { rotate: [0, -20, 20, -10, 0], scale: [1, 1.3, 1] } : {}} transition={{ duration: 0.5 }}>
                    <ShoppingBag className="w-5 h-5" />
                  </motion.span>
                  <span className="hidden sm:inline">Carrito</span>
                  <AnimatePresence>
                    {cartCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="min-w-6 h-6 px-1.5 rounded-full bg-secondary text-secondary-foreground text-xs font-bold flex items-center justify-center"
                      >
                        {cartCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>

                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger asChild>
                    <button className="md:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted" aria-label="Abrir menú">
                      <Menu className="w-5 h-5" />
                    </button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-72 pt-12 bg-background sprinkles">
                    <SheetTitle className="sr-only">Menú</SheetTitle>
                    <div className="mb-10"><Logo /></div>
                    <nav className="flex flex-col gap-6">
                      {NAV_LINKS.map((link) => (
                        <NavLink
                          key={link.path}
                          to={link.path}
                          end={link.path === "/"}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            `font-heading text-3xl font-semibold transition-colors hover:text-primary ${isActive ? "text-primary" : "text-foreground"}`
                          }
                        >
                          {link.label}
                        </NavLink>
                      ))}
                    </nav>
                  </SheetContent>
                </Sheet>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
