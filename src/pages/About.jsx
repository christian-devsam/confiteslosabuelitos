import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, Clock, ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "../components/layout/AppLayout";
import { CandyMark } from "@/components/brand/Logo";
import { SITE, fullAddress, mapsUrl, whatsappLink } from "@/lib/siteConfig";

const VALUES = [
  { emoji: "🍬", title: "Variedad que enamora", desc: "Desde el chocolate más fino hasta el calugón de toda la vida." },
  { emoji: "💛", title: "Precios de barrio", desc: "Queremos que endulzarte el día no sea un lujo." },
  { emoji: "🎀", title: "Regalos con detalle", desc: "Armamos cajas y bolsitas a tu medida para cualquier ocasión." },
];

export default function About() {
  return (
    <div>
      <section className="relative overflow-hidden sprinkles">
        <div className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <span className="font-script text-3xl text-primary">Nuestra historia</span>
            <h1 className="font-heading text-5xl md:text-6xl font-bold tracking-tight leading-[1.05] mt-2 mb-6">
              Una confitería con alma de <span className="text-primary">abuelito</span>
            </h1>
            <p className="font-body text-lg text-foreground/80 leading-relaxed mb-4">
              {SITE.fullName} nace en {SITE.commune} con una idea simple: que todos tengan a mano esos dulces
              que nos hacen sonreír, como cuando los abuelos guardaban caramelos en el bolsillo para regalarnos.
            </p>
            <p className="font-body text-lg text-foreground/80 leading-relaxed mb-8">
              Hoy juntamos lo mejor de dos mundos: los sabores tradicionales de siempre y las novedades que
              les encantan a los más chicos, ahora también con compra online y despacho a tu casa.
            </p>
            <Link to="/catalogo" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-semibold text-lg px-7 h-14 rounded-full sticker sticker-hover">
              Ver los dulces <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="relative flex justify-center">
            <div className="relative w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-secondary sticker flex items-center justify-center">
              <CandyMark className="w-40 h-40 sm:w-56 sm:h-56 animate-wobble" />
              {["🍭", "🍫", "🐻", "🍪"].map((e, i) => (
                <motion.span
                  key={e}
                  className="absolute text-5xl"
                  style={{ top: `${[2, 70, 78, 8][i]}%`, left: `${[10, 0, 78, 82][i]}%` }}
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3 + i, repeat: Infinity }}
                >
                  {e}
                </motion.span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-accent/60">
        <div className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-6">
          {VALUES.map((v, i) => (
            <motion.div
              key={v.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-3xl p-7 sticker text-center"
            >
              <span className="text-5xl block mb-3">{v.emoji}</span>
              <h3 className="font-heading text-xl font-semibold mb-1">{v.title}</h3>
              <p className="font-body text-sm text-muted-foreground">{v.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <span className="font-script text-2xl text-primary">Te esperamos</span>
          <h2 className="font-heading text-4xl font-bold">Visítanos en {SITE.commune}</h2>
        </div>
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 rounded-3xl overflow-hidden sticker min-h-[320px] bg-muted">
            <iframe
              title={`Mapa ${SITE.fullName}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent("Tocornal 055, Puente Alto, Chile")}&output=embed`}
              className="w-full h-full min-h-[320px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 p-5 bg-white rounded-3xl border-2 border-foreground/10 hover:border-primary transition-colors">
              <MapPin className="w-6 h-6 text-primary shrink-0" />
              <div>
                <h4 className="font-heading text-lg font-semibold">Dirección</h4>
                <p className="font-body text-muted-foreground">{fullAddress}</p>
                <span className="font-heading text-sm text-primary">Abrir en Google Maps →</span>
              </div>
            </a>
            <div className="flex items-start gap-4 p-5 bg-white rounded-3xl border-2 border-foreground/10">
              <Clock className="w-6 h-6 text-primary shrink-0" />
              <div>
                <h4 className="font-heading text-lg font-semibold">Horario</h4>
                {SITE.hours.map((h) => (
                  <p key={h.days} className="font-body text-muted-foreground">{h.days}: {h.time}</p>
                ))}
              </div>
            </div>
            <a href={whatsappLink("¡Hola Los Abuelitos! 🍬")} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 p-5 bg-[#25D366] text-white rounded-3xl sticker sticker-hover">
              <WhatsAppIcon className="w-6 h-6 shrink-0" />
              <div>
                <h4 className="font-heading text-lg font-semibold">WhatsApp</h4>
                <p className="font-body">{SITE.phoneDisplay}</p>
                <p className="font-body text-sm text-white/85">Pedidos, cajas de regalo y consultas</p>
              </div>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
