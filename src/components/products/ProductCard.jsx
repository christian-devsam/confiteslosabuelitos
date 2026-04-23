import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingBag, Sun, Droplets, Ruler, MessageCircle, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "../layout/AppLayout";

const LIGHT_LABELS  = { sol_directo: "Sol directo", luz_directa: "Luz directa", luz_indirecta: "Luz indirecta", sombra: "Sombra" };
const WATER_LABELS  = { frecuente: "Riego frecuente", moderado: "Riego moderado", bajo: "Riego bajo" };
const SIZE_LABELS   = { pequeño: "Pequeño", mediano: "Mediano", grande: "Grande" };
const CATEGORY_LABELS = { planta: "Planta", macetero: "Macetero", tierra: "Tierra" };
const WHATSAPP_URL  = "https://api.whatsapp.com/send/?phone=56931495038";

const agotado = (p) => typeof p.stock === "number" && p.stock <= 0;

export default function ProductCard({ product, index = 0 }) {
  const { addToCart } = useCart();
  const sinStock = agotado(product);

  const whatsappEncargo = () => {
    const msg = encodeURIComponent(
      `Hola Camila! 🌿 Me interesa encargar: *${product.name}* ($${product.price?.toLocaleString("es-CL")} CLP). ¿Está disponible el próximo martes?`
    );
    window.open(`${WHATSAPP_URL}&text=${msg}`, "_blank");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.5 }}
      className="group"
    >
      <Link to={`/producto/${product.id}`} className="block">
        <div className="relative overflow-hidden rounded-lg aspect-[4/5] bg-muted mb-4">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${sinStock ? "opacity-60 grayscale" : ""}`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <ShoppingBag className="w-12 h-12 opacity-20" />
            </div>
          )}

          {/* Badge categoría */}
          <div className="absolute top-3 left-3">
            <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm font-mono text-xs">
              {CATEGORY_LABELS[product.category] || product.category}
            </Badge>
          </div>

          {/* Badge agotado */}
          {sinStock && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="bg-foreground/80 text-white font-mono text-xs font-semibold px-3 py-1.5 rounded-full tracking-widest uppercase">
                Agotado
              </span>
            </div>
          )}
        </div>
      </Link>

      <div className="space-y-2">
        <Link to={`/producto/${product.id}`}>
          <h3 className="font-heading text-lg font-medium group-hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        {product.category === "planta" && (
          <div className="flex gap-3 text-muted-foreground">
            {product.care_light && (
              <span className="flex items-center gap-1 font-mono text-xs">
                <Sun className="w-3 h-3" />{LIGHT_LABELS[product.care_light]}
              </span>
            )}
            {product.care_water && (
              <span className="flex items-center gap-1 font-mono text-xs">
                <Droplets className="w-3 h-3" />{WATER_LABELS[product.care_water]}
              </span>
            )}
          </div>
        )}

        {product.size && (
          <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <Ruler className="w-3 h-3" />{SIZE_LABELS[product.size]}
          </span>
        )}

        <div className="flex flex-col gap-2 pt-2">
          <span className="font-heading text-xl font-bold text-foreground">
            ${product.price?.toLocaleString("es-CL")}
          </span>

          {sinStock ? (
            <>
              {/* Aviso encargo */}
              <div className="flex items-center gap-1.5 text-xs font-body text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                <span>Encargos — entrega los <strong>martes</strong></span>
              </div>
              <Button
                size="sm"
                onClick={(e) => { e.preventDefault(); whatsappEncargo(); }}
                className="w-full bg-green-600 hover:bg-green-700 text-white text-xs font-body tracking-wide"
              >
                <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
                Encargar por WhatsApp
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={(e) => { e.preventDefault(); addToCart(product); }}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-body tracking-wide"
            >
              <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
              Agregar al carrito
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
