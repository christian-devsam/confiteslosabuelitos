import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingBag, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

const NAV_LINKS = [
{ label: "Inicio", path: "/" },
{ label: "Catálogo", path: "/catalogo" },
{ label: "Nosotros", path: "/nosotros" }];


const LOGO_URL = "https://media.base44.com/images/public/69c531a8a8f92221f2f70354/52416eedd_Gemini_Generated_Image_e89n35e89n35e89n.png";

export default function Navbar({ cartCount = 0 }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-lg border-b border-border/50 shadow-sm">
      
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="https://media.base44.com/images/public/69c531a8a8f92221f2f70354/52416eedd_Gemini_Generated_Image_e89n35e89n35e89n.png" alt="Jardín de Sama" className="w-10 h-10 rounded-full object-cover" />
          <span className="font-heading text-xl font-semibold tracking-tight text-foreground">Plantas de Camila

          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) =>
          <Link
            key={link.path}
            to={link.path}
            className={`text-sm font-body font-medium tracking-wide transition-colors hover:text-primary ${
            location.pathname === link.path ? "text-primary" : "text-muted-foreground"}`
            }>
            
              {link.label}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/carrito" className="relative">
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 &&
              <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-primary text-primary-foreground">
                  {cartCount}
                </Badge>
              }
            </Button>
          </Link>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 pt-12">
              <div className="flex items-center gap-2 mb-8">
                <img src={LOGO_URL} alt="Jardín de Sama" className="w-10 h-10 rounded-full object-cover" />
                <span className="font-heading text-lg font-semibold">Jardín de Sama</span>
              </div>
              <nav className="flex flex-col gap-6">
                {NAV_LINKS.map((link) =>
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileOpen(false)}
                  className={`font-heading text-2xl transition-colors hover:text-primary ${
                  location.pathname === link.path ? "text-primary" : "text-foreground"}`
                  }>
                  
                    {link.label}
                  </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </motion.header>);

}