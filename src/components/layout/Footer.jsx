import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Clock, Phone } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { SITE, fullAddress, mapsUrl, whatsappLink } from "@/lib/siteConfig";
import { WhatsAppIcon } from "./AppLayout";

export default function Footer() {
  return (
    <footer className="relative bg-foreground text-white mt-10">
      {/* Borde superior ondulado tipo glaseado */}
      <svg className="absolute -top-[38px] left-0 w-full h-10 text-foreground" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">
        <path fill="currentColor" d="M0 40 V20 Q 60 0 120 20 T 240 20 T 360 20 T 480 20 T 600 20 T 720 20 T 840 20 T 960 20 T 1080 20 T 1200 20 T 1320 20 T 1440 20 V40 Z" />
      </svg>

      <div className="max-w-7xl mx-auto px-6 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <div className="mb-4"><Logo light size="lg" /></div>
            <p className="font-body text-sm text-white/70 leading-relaxed mb-5 max-w-xs">
              {SITE.tagline}. Chocolates, gomitas, dulces tradicionales chilenos, alfajores y cajas de regalo.
            </p>
            <a
              href={whatsappLink("¡Hola Los Abuelitos! 🍬")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] text-white text-sm font-heading font-medium px-4 py-2 rounded-full hover:brightness-110 transition"
            >
              <WhatsAppIcon className="w-4 h-4" />
              Escríbenos por WhatsApp
            </a>
          </div>

          <div>
            <h4 className="font-heading text-lg font-semibold mb-4 text-secondary">Navega</h4>
            <nav className="flex flex-col gap-3 font-body text-sm">
              <Link to="/" className="text-white/70 hover:text-secondary transition-colors">Inicio</Link>
              <Link to="/catalogo" className="text-white/70 hover:text-secondary transition-colors">Todos los dulces</Link>
              <Link to="/catalogo?ofertas=1" className="text-white/70 hover:text-secondary transition-colors">Ofertas</Link>
              <Link to="/nosotros" className="text-white/70 hover:text-secondary transition-colors">Nosotros y ubicación</Link>
              <Link to="/carrito" className="text-white/70 hover:text-secondary transition-colors">Mi carrito</Link>
            </nav>
          </div>

          <div>
            <h4 className="font-heading text-lg font-semibold mb-4 text-secondary">Visítanos</h4>
            <div className="space-y-3 font-body text-sm">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 text-white/70 hover:text-white">
                <MapPin className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <span>{fullAddress}</span>
              </a>
              <div className="flex items-start gap-3 text-white/70">
                <Clock className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <span>
                  {SITE.hours.map((h) => (
                    <span key={h.days} className="block">{h.days}: {h.time}</span>
                  ))}
                </span>
              </div>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 text-white/70 hover:text-white">
                <Phone className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <span>{SITE.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-body text-xs text-white/40 text-center">
            © {new Date().getFullYear()} {SITE.fullName} · {SITE.commune}, Chile · Hecho con 🍬 por{" "}
            <a
              href="https://christian-devsam.github.io/myPortfolioChristianDev/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              ChristianDEV
            </a>
          </p>
          <Link to="/admin" className="font-body text-xs text-white/30 hover:text-white/70">Acceso administración</Link>
        </div>
      </div>
    </footer>
  );
}
