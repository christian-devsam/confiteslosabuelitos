import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "../products/ProductCard";

export default function FeaturedProducts({ products, isLoading }) {
  if (isLoading) {
    return (
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[4/5] bg-muted rounded-lg mb-4" />
              <div className="h-4 bg-muted rounded w-3/4 mb-2" />
              <div className="h-4 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!products?.length) return null;

  return (
    <section className="max-w-7xl mx-auto px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="flex items-end justify-between mb-12"
      >
        <div>
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">
            Selección especial
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight">
            Destacados
          </h2>
        </div>
        <Link to="/catalogo">
          <Button variant="ghost" className="font-body text-sm text-muted-foreground hover:text-primary">
            Ver todo <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </Link>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
        {products.slice(0, 4).map((product, i) => (
          <ProductCard key={product.id} product={product} index={i} />
        ))}
      </div>
    </section>
  );
}