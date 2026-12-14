import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import ProductCard, { ProductCardSkeleton } from "../products/ProductCard";
import { useCategories } from "@/lib/useCategories";

/** Grilla de productos para la portada (destacados u ofertas). */
export default function FeaturedProducts({
  products,
  isLoading,
  kicker = "Los regalones de la casa",
  title = "Favoritos",
  link = "/catalogo",
  className = "",
}) {
  const { bySlug } = useCategories();

  if (!isLoading && !products?.length) return null;

  return (
    <section className={`max-w-7xl mx-auto px-6 py-16 ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="flex flex-wrap items-end justify-between gap-4 mb-10"
      >
        <div>
          <span className="font-script text-2xl text-primary">{kicker}</span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight">{title}</h2>
        </div>
        <Link to={link} className="inline-flex items-center gap-1.5 font-heading font-semibold hover:text-primary">
          Ver todos <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {isLoading
          ? [...Array(4)].map((_, i) => <ProductCardSkeleton key={i} />)
          : products.map((p, i) => <ProductCard key={p.id} product={p} category={bySlug[p.category]} index={i} />)}
      </div>
    </section>
  );
}
