import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingBag, Sun, Droplets, Ruler, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "../components/layout/AppLayout";

const LIGHT_LABELS = { sol_directo: "Sol directo", luz_indirecta: "Luz indirecta", sombra: "Sombra" };
const WATER_LABELS = { frecuente: "Riego frecuente", moderado: "Riego moderado", bajo: "Riego bajo" };
const SIZE_LABELS = { pequeño: "Pequeño", mediano: "Mediano", grande: "Grande" };
const CATEGORY_LABELS = { planta: "Planta", macetero: "Macetero", tierra: "Tierra" };

export default function ProductDetail() {
  const { id: productId } = useParams();
  const { addToCart } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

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

  const handleAdd = () => {
    if (product) {
      addToCart(product, qty);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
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
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative overflow-hidden rounded-lg aspect-[4/5] bg-muted"
        >
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ShoppingBag className="w-16 h-16 text-muted-foreground/20" />
            </div>
          )}
        </motion.div>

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

          <div className="flex items-center gap-4 mt-auto">
            <div className="flex items-center border rounded-lg">
              <Button variant="ghost" size="icon" onClick={() => setQty(Math.max(1, qty - 1))} className="h-10 w-10">
                <Minus className="w-4 h-4" />
              </Button>
              <span className="w-12 text-center font-mono text-sm">{qty}</span>
              <Button variant="ghost" size="icon" onClick={() => setQty(qty + 1)} className="h-10 w-10">
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <Button
              onClick={handleAdd}
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm h-10"
            >
              <ShoppingBag className="w-4 h-4 mr-2" />
              {added ? "¡Agregado!" : "Agregar al carrito"}
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
