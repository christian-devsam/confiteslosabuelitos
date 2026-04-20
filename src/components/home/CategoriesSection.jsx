import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

const categories = [
  {
    key: "planta",
    title: "Plantas Ornamentales",
    description: "Especies seleccionadas para embellecer cada rincón de tu hogar",
  },
  {
    key: "macetero",
    title: "Maceteros Decorativos",
    description: "Cerámica artesanal y diseños únicos para exhibir tu verde",
  },
  {
    key: "tierra",
    title: "Tierra de Hojas",
    description: "Sustrato premium para el crecimiento óptimo de tus plantas",
  },
];

export default function CategoriesSection({ images }) {
  return (
    <section className="max-w-7xl mx-auto px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-12"
      >
        <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">
          Nuestras categorías
        </span>
        <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight">
          Todo lo que tu jardín necesita
        </h2>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {categories.map((cat, i) => (
          <motion.div
            key={cat.key}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.15, duration: 0.5 }}
          >
            <Link to={`/catalogo?categoria=${cat.key}`} className="group block">
              <div className="relative overflow-hidden rounded-lg aspect-[4/5] mb-4">
                <img
                  src={images[cat.key]}
                  alt={cat.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                  <div className="bg-primary text-primary-foreground rounded-full p-2">
                    <ArrowUpRight className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <h3 className="font-heading text-xl font-medium mb-1">{cat.title}</h3>
              <p className="font-body text-sm text-muted-foreground">{cat.description}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}