import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { SITE, fullAddress, mapsUrl } from "@/lib/siteConfig";

const STEPS = [
  { n: "1", emoji: "🛒", title: "Elige tus dulces", desc: "Arma tu carrito con tus favoritos o deja que la máquina de la suerte te sorprenda." },
  { n: "2", emoji: "💳", title: "Paga como quieras", desc: "Con MercadoPago (tarjetas y más) o coordinando directo con nosotros por WhatsApp." },
  { n: "3", emoji: "🏪", title: "Retira gratis", desc: `Pasa a buscar tu pedido a nuestro local en ${SITE.commune}.` },
  { n: "4", emoji: "🛵", title: "O te lo llevamos", desc: "Despacho a domicilio en la Región Metropolitana, con costo según tu comuna." },
];

export default function DeliveryBanner() {
  return (
    <section className="max-w-7xl mx-auto px-6 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mb-12"
      >
        <span className="font-script text-2xl text-primary">Así de fácil</span>
        <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight">¿Cómo pido?</h2>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {STEPS.map((s, i) => (
          <motion.div
            key={s.n}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="relative bg-white rounded-3xl p-6 sticker"
          >
            <span className="absolute -top-4 -left-3 w-10 h-10 rounded-full bg-secondary border-2 border-foreground font-heading font-bold text-lg flex items-center justify-center">
              {s.n}
            </span>
            <span className="block text-5xl mb-3">{s.emoji}</span>
            <h3 className="font-heading text-xl font-semibold mb-1">{s.title}</h3>
            <p className="font-body text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-14 rounded-3xl bg-primary text-white p-8 md:p-10 sticker flex flex-col md:flex-row items-center justify-between gap-6"
      >
        <div className="flex items-start gap-4">
          <span className="text-5xl">📍</span>
          <div>
            <h3 className="font-heading text-2xl md:text-3xl font-bold">Visítanos en {SITE.commune}</h3>
            <p className="font-body text-white/90">{fullAddress}</p>
            <p className="font-body text-white/80 text-sm mt-1">{SITE.hours.map((h) => `${h.days}: ${h.time}`).join(" · ")}</p>
          </div>
        </div>
        <div className="flex gap-3 shrink-0">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-semibold px-5 h-12 rounded-full border-2 border-foreground hover:bg-secondary transition-colors"
          >
            <MapPin className="w-4 h-4" /> Cómo llegar
          </a>
          <Link
            to="/nosotros"
            className="inline-flex items-center bg-foreground text-white font-heading font-semibold px-5 h-12 rounded-full border-2 border-foreground hover:brightness-125"
          >
            Conócenos
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
