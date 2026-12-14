import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useCategories } from "@/lib/useCategories";

export default function CategoriesSection() {
  const { categories, isLoading } = useCategories();

  return (
    <section className="max-w-7xl mx-auto px-6 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mb-12"
      >
        <span className="font-script text-2xl text-primary">¿Qué se te antoja hoy?</span>
        <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight mt-1">Elige tu tentación</h2>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {isLoading &&
          [...Array(8)].map((_, i) => <div key={i} className="aspect-square rounded-3xl bg-muted animate-pulse" />)}

        {categories.map((cat, i) => (
          <motion.div
            key={cat.slug}
            initial={{ opacity: 0, y: 30, rotate: i % 2 ? 3 : -3 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06, type: "spring", stiffness: 140 }}
          >
            <Link
              to={`/catalogo?categoria=${cat.slug}`}
              className="group relative flex flex-col justify-between aspect-square rounded-3xl p-5 sticker sticker-hover overflow-hidden"
              style={{ backgroundColor: cat.color }}
            >
              {cat.image_url ? (
                <img src={cat.image_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
              ) : (
                <span className="absolute -right-4 -bottom-6 text-[7.5rem] md:text-[9rem] leading-none drop-shadow-lg group-hover:scale-110 group-hover:-rotate-12 transition-transform duration-500">
                  {cat.emoji}
                </span>
              )}
              {cat.image_url && <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />}
              <span className="relative z-10 self-end w-9 h-9 rounded-full bg-white/90 text-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="w-5 h-5" />
              </span>
              <div className="relative z-10">
                <h3 className="font-heading text-xl md:text-2xl font-bold text-white leading-tight drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
                  {cat.name}
                </h3>
                {cat.description && (
                  <p className="hidden md:block font-body text-sm text-white/90 mt-1 max-w-[75%] leading-snug drop-shadow">
                    {cat.description}
                  </p>
                )}
              </div>
            </Link>
          </motion.div>
        ))}

        {!isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: categories.length * 0.06 }}
          >
            <Link
              to="/catalogo"
              className="flex flex-col items-center justify-center aspect-square rounded-3xl p-5 sticker sticker-hover bg-white candy-stripes"
            >
              <span className="bg-white rounded-2xl border-2 border-foreground px-4 py-3 text-center">
                <span className="block font-heading text-xl font-bold">Ver todo</span>
                <span className="block font-body text-xs text-muted-foreground">el catálogo completo</span>
              </span>
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
}
