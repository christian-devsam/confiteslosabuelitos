import React from "react";
import { motion } from "framer-motion";

const ITEMS = [
  { emoji: "🍯", title: "Sabores de antes", desc: "Los dulces que comprabas con las monedas del vuelto, como los recuerdas." },
  { emoji: "🎁", title: "Regalos que alegran", desc: "Cajas y bolsitas armadas con cariño para cumpleaños, aniversarios y porque sí." },
  { emoji: "🤝", title: "Atención de barrio", desc: "Te conocemos por tu nombre. Pregúntanos lo que quieras por WhatsApp." },
];

export default function StorySection() {
  return (
    <section className="relative bg-foreground text-white overflow-hidden">
      <div className="h-4 candy-stripes" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-5 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="lg:col-span-2"
        >
          <span className="font-script text-3xl text-secondary">Como en la casa de los abuelos</span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight mt-2 mb-5">
            Endulzando el barrio, una bolsita a la vez
          </h2>
          <p className="font-body text-white/75 text-lg leading-relaxed">
            En Los Abuelitos creemos que un dulce es mucho más que azúcar: es un recuerdo, un premio,
            una sorpresa para alguien que quieres. Por eso elegimos cada producto pensando en
            grandes y chicos.
          </p>
        </motion.div>
        <div className="lg:col-span-3 grid sm:grid-cols-3 gap-5">
          {ITEMS.map((it, i) => (
            <motion.div
              key={it.title}
              initial={{ opacity: 0, y: 24, rotate: i === 1 ? 2 : -2 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              className="rounded-3xl bg-white/5 border-2 border-white/15 p-6 hover:bg-white/10 transition-colors"
            >
              <span className="text-5xl block mb-4">{it.emoji}</span>
              <h3 className="font-heading text-xl font-semibold text-secondary mb-2">{it.title}</h3>
              <p className="font-body text-sm text-white/70 leading-relaxed">{it.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="h-4 candy-stripes" aria-hidden="true" />
    </section>
  );
}
