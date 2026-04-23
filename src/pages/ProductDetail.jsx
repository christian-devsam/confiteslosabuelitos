import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, ShoppingBag, Sun, Droplets, Ruler,
  Minus, Plus, MessageCircle, CalendarClock, AlertCircle, ChevronLeft, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "../components/layout/AppLayout";

const LIGHT_LABELS    = { sol_directo: "Sol directo", luz_directa: "Luz directa", luz_indirecta: "Luz indirecta", sombra: "Sombra" };
const WATER_LABELS    = { frecuente: "Riego frecuente", moderado: "Riego moderado", bajo: "Riego bajo" };
const SIZE_LABELS     = { pequeño: "Pequeño", mediano: "Mediano", grande: "Grande" };
const CATEGORY_LABELS = { planta: "Planta", macetero: "Macetero", tierra: "Tierra" };
const WHATSAPP_URL    = "https://api.whatsapp.com/send/?phone=56931495038";

export default function ProductDetail() {
  const { id: productId } = useParams();
  const { addToCart } = useCart();
  const [qty, setQty]           = useState(1);
  const [added, setAdded]       = useState(false);
  const [selectedImg, setSelectedImg] = useState(0);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!productId,
  });

  const sinStock = typeof product?.stock === "number" && product.stock <= 0;
  const maxQty   = typeof product?.stock === "number" && product.stock > 0 ? product.stock : 99;
  const images   = product?.images?.length
    ? product.images
    : product?.image_url
    ? [product.image_url]
    : [];

  const handleAdd = () => {
    if (product && !sinStock) {
      addToCart(product, qty);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  const handleEncargo = () => {
    const msg = encodeURIComponent(
      `Hola Camila! 🌿 Quiero encargar:\n\n*${product.name}* x${qty} unidad${qty > 1 ? "es" : ""} — $${product.price?.toLocaleString("es-CL")} CLP c/u\n\n¿Está disponible el próximo martes?`
    );
    window.open(`${WHATSAPP_URL}&text=${msg}`, "_blank");
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-[4/5] bg-muted rounded-lg animate-pulse" />
          <div className="space-y-4">
            <div className="h-6 bg-muted rounded w-1/3" />
            <div className="h-10 bg-muted rounded w-2/3" />
            <div className="h-20 bg-muted rounded w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center">
        <p className="font-body text-muted-foreground text-lg">Producto no encontrado</p>
        <Link to="/catalogo">
          <Button variant="outline" className="mt-4">Volver al catálogo</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <Link to="/catalogo" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground font-body text-sm mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Volver al catálogo
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
        {/* Galería de imágenes */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-3"
        >
          {/* Imagen principal */}
          <div className="relative overflow-hidden rounded-lg aspect-[4/5] bg-muted">
            {images.length > 0 ? (
              <img
                src={images[selectedImg]}
                alt={product.name}
                className={`w-full h-full object-cover transition-opacity duration-300 ${sinStock ? "opacity-60 grayscale" : ""}`}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ShoppingBag className="w-16 h-16 text-muted-foreground/20" />
              </div>
            )}

            {sinStock && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="bg-foreground/80 text-white font-mono text-sm font-semibold px-5 py-2 rounded-full tracking-widest uppercase">
                  Agotado
                </span>
              </div>
            )}

            {/* Flechas de navegación si hay más de una imagen */}
            {images.length > 1 && (
              <>
                <button
                  onClick={() => setSelectedImg((i) => (i - 1 + images.length) % images.length)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-1.5 shadow transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedImg((i) => (i + 1) % images.length)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-1.5 shadow transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="absolute bottom-2 right-3 bg-black/50 text-white text-xs font-mono rounded-full px-2 py-0.5">
                  {selectedImg + 1}/{images.length}
                </span>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((url, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImg(i)}
                  className={`shrink-0 w-16 h-16 rounded-md overflow-hidden border-2 transition-all ${
                    selectedImg === i ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={url} alt={`Vista ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col"
        >
          <Badge variant="secondary" className="w-fit font-mono text-xs mb-4">
            {CATEGORY_LABELS[product.category]}
          </Badge>

          <h1 className="font-heading text-3xl md:text-4xl font-semibold tracking-tight mb-4">
            {product.name}
          </h1>

          <p className="font-heading text-3xl font-semibold text-primary mb-6">
            ${product.price?.toLocaleString("es-CL")}
          </p>

          {product.description && (
            <p className="font-body text-muted-foreground leading-relaxed mb-8">
              {product.description}
            </p>
          )}

          {/* Cuidados (plantas) */}
          {product.category === "planta" && (
            <div className="border rounded-lg p-5 mb-8 space-y-4 bg-card">
              <h3 className="font-mono text-xs tracking-widest uppercase text-muted-foreground">Cuidados</h3>
              <div className="grid grid-cols-3 gap-4">
                {product.care_light && (
                  <div className="text-center">
                    <Sun className="w-5 h-5 mx-auto mb-2 text-primary" />
                    <span className="font-mono text-xs text-muted-foreground">{LIGHT_LABELS[product.care_light]}</span>
                  </div>
                )}
                {product.care_water && (
                  <div className="text-center">
                    <Droplets className="w-5 h-5 mx-auto mb-2 text-primary" />
                    <span className="font-mono text-xs text-muted-foreground">{WATER_LABELS[product.care_water]}</span>
                  </div>
                )}
                {product.size && (
                  <div className="text-center">
                    <Ruler className="w-5 h-5 mx-auto mb-2 text-primary" />
                    <span className="font-mono text-xs text-muted-foreground">{SIZE_LABELS[product.size]}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {product.size && product.category !== "planta" && (
            <div className="flex items-center gap-2 mb-6">
              <Ruler className="w-4 h-4 text-muted-foreground" />
              <span className="font-mono text-sm text-muted-foreground">Tamaño: {SIZE_LABELS[product.size]}</span>
            </div>
          )}

          {/* Selector de cantidad */}
          <div className="flex items-center gap-4 mt-auto">
            <div className={`flex items-center border rounded-lg ${sinStock ? "opacity-40 pointer-events-none" : ""}`}>
              <Button variant="ghost" size="icon" onClick={() => setQty(Math.max(1, qty - 1))} className="h-10 w-10">
                <Minus className="w-4 h-4" />
              </Button>
              <span className="w-12 text-center font-mono text-sm">{qty}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setQty(Math.min(maxQty, qty + 1))}
                disabled={qty >= maxQty}
                className="h-10 w-10"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {sinStock ? (
              <Button
                onClick={handleEncargo}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-body text-sm h-10"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Encargar por WhatsApp
              </Button>
            ) : (
              <Button
                onClick={handleAdd}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm h-10"
              >
                <ShoppingBag className="w-4 h-4 mr-2" />
                {added ? "¡Agregado!" : "Agregar al carrito"}
              </Button>
            )}
          </div>

          {!sinStock && typeof product.stock === "number" && product.stock <= 5 && (
            <p className="mt-2 font-body text-xs text-amber-700">
              ¡Solo quedan {product.stock} unidades!
            </p>
          )}

          {/* Aviso encargo */}
          {sinStock && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-amber-800 font-body text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Este producto está agotado — puedes encargarlo
              </div>
              <div className="flex items-center gap-2 text-amber-700 font-body text-sm">
                <CalendarClock className="w-4 h-4 shrink-0" />
                Los encargos se entregan <strong>todos los martes</strong>
              </div>
              <p className="text-xs font-body text-amber-600">
                Escríbenos por WhatsApp y te confirmamos disponibilidad y fecha de entrega.
              </p>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
