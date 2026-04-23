import React from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Tag, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "../layout/AppLayout";

export default function OffersSection() {
  const { addToCart } = useCart();

  const { data: offers = [] } = useQuery({
    queryKey: ["on-sale-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("on_sale", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (!offers.length) return null;

  return (
    <section className="bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 py-20">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <span className="font-mono text-xs tracking-widest uppercase text-orange-600 mb-3 flex items-center gap-2">
            <Tag className="w-3.5 h-3.5" />
            Ofertas especiales
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight">
            ¡No te las pierdas!
          </h2>
          <p className="font-body text-muted-foreground mt-2">
            Precios especiales por tiempo limitado
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {offers.map((product, i) => {
            const discountPct =
              product.original_price && product.price
                ? Math.round((1 - product.price / product.original_price) * 100)
                : null;
            const sinStock =
              typeof product.stock === "number" && product.stock <= 0;
            const thumb = product.images?.[0] || product.image_url;

            return (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="group"
              >
                <Link to={`/producto/${product.id}`} className="block">
                  <div className="relative overflow-hidden rounded-lg aspect-[4/5] bg-muted mb-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${sinStock ? "opacity-60 grayscale" : ""}`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ShoppingBag className="w-12 h-12 text-muted-foreground/20" />
                      </div>
                    )}

                    {discountPct && (
                      <span className="absolute top-2 right-2 bg-red-500 text-white font-mono text-xs font-bold rounded-full px-2 py-1 shadow">
                        -{discountPct}%
                      </span>
                    )}

                    {sinStock && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="bg-foreground/80 text-white font-mono text-xs font-semibold px-3 py-1.5 rounded-full tracking-widest uppercase">
                          Agotado
                        </span>
                      </div>
                    )}
                  </div>

                  <h3 className="font-heading text-base font-medium mb-1 group-hover:text-primary transition-colors line-clamp-2">
                    {product.name}
                  </h3>

                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="font-heading text-xl font-bold text-primary">
                      ${product.price?.toLocaleString("es-CL")}
                    </span>
                    {product.original_price && (
                      <span className="font-body text-sm text-muted-foreground line-through">
                        ${Number(product.original_price).toLocaleString("es-CL")}
                      </span>
                    )}
                  </div>
                </Link>

                {!sinStock && (
                  <Button
                    size="sm"
                    onClick={() => addToCart(product)}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-body tracking-wide"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
                    Agregar al carrito
                  </Button>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
