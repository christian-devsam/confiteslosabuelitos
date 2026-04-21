import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Clock, MessageCircle } from "lucide-react";

const LOGO_URL = "https://media.base44.com/images/public/69c531a8a8f92221f2f70354/d04e0fadc_logo.jpg";
const WHATSAPP_URL = "https://api.whatsapp.com/send/?phone=56931495038";

export default function Footer() {
  return (
    <footer className="bg-foreground text-white">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src="https://media.base44.com/images/public/69c531a8a8f92221f2f70354/52416eedd_Gemini_Generated_Image_e89n35e89n35e89n.png" alt="Jardín de Sama" className="w-12 h-12 rounded-full object-cover border-2 border-primary" />
              <span className="font-heading text-xl font-semibold text-white">Plantas de Camila</span>
            </div>
            <p className="font-body text-sm text-white/60 leading-relaxed mb-4">Plantas ornamentales, tierras de hoja, variedad en maceteros y más productos para tu jardin.


            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-primary text-white text-sm font-body font-medium px-4 py-2 rounded-full hover:bg-primary/80 transition-colors">
              
              <MessageCircle className="w-4 h-4" />
              Escríbele a Camila
            </a>
          </div>

          <div>
            <h4 className="font-heading text-lg font-semibold mb-4 text-white">Navegación</h4>
            <nav className="flex flex-col gap-3">
              <Link to="/" className="font-body text-sm text-white/60 hover:text-primary transition-colors">Inicio</Link>
              <Link to="/catalogo" className="font-body text-sm text-white/60 hover:text-primary transition-colors">Catálogo</Link>
              <Link to="/nosotros" className="font-body text-sm text-white/60 hover:text-primary transition-colors">Nosotros</Link>
            </nav>
          </div>

          <div>
            <h4 className="font-heading text-lg font-semibold mb-4 text-white">Encuéntranos</h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <span className="font-body text-sm text-white/60">Domingo tocornal #1175 Puente Alto, Santiago, Chile</span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <span className="font-body text-sm text-white/60">Martes - Sábado: 14:00 - 19:00</span>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-body text-sm text-primary hover:underline">
                  +56 9 5195 5235 (Camila)
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-8">
        <p className="font-body text-xs text-white/30 text-center">
            © {new Date().getFullYear()} Plantas de Camila · Puente Alto, Chile · Con 💚 por{' '}
            <a 
            href="https://christian-devsam.github.io/myPortfolioChristianDev/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
            >
            ChristianDEV
            </a>
        </p>
        </div>
      </div>
    </footer>);

}