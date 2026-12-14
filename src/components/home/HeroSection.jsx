import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { SITE } from "@/lib/siteConfig";

const FLOATERS = [
  { e: "🍭", x: "6%", y: "18%", d: 0, s: "text-5xl" },
  { e: "🍫", x: "88%", y: "12%", d: 0.6, s: "text-5xl" },
  { e: "🍬", x: "46%", y: "6%", d: 1.2, s: "text-4xl" },
  { e: "🧁", x: "92%", y: "70%", d: 0.3, s: "text-4xl" },
  { e: "🍪", x: "3%", y: "78%", d: 0.9, s: "text-4xl" },
  { e: "🐻", x: "52%", y: "88%", d: 1.5, s: "text-3xl" },
];

const JAR_CANDIES = ["🍬", "🍭", "🍫", "🐻", "🍬", "🍡", "🍫", "🍬", "🍭", "🍪", "🐻", "🍬", "🍫", "🍭", "🍬", "🍡"];

function CandyJar() {
  return (
    <div className="relative w-[280px] h-[340px] sm:w-[340px] sm:h-[410px] mx-auto">
      {/* tapa */}
      <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[62%] h-12 rounded-t-2xl bg-primary sticker z-20 flex items-center justify-center">
        <span className="font-script text-white text-lg">{SITE.name}</span>
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 top-11 w-[54%] h-5 bg-primary/80 border-x-2 border-foreground z-10" />
      {/* frasco */}
      <div className="absolute inset-x-0 top-14 bottom-0 rounded-[3rem] border-[3px] border-foreground bg-white/50 backdrop-blur-sm overflow-hidden shadow-[8px_8px_0_0_hsl(var(--chocolate))]">
        <div className="absolute inset-0 bg-gradient-to-br from-white/70 via-transparent to-primary/10" />
        <div className="absolute left-4 top-6 w-4 h-28 rounded-full bg-white/80" />
        <div className="absolute inset-x-3 bottom-3 top-16 grid grid-cols-4 content-end gap-1">
          {JAR_CANDIES.map((c, i) => (
            <motion.span
              key={i}
              initial={{ y: -300, opacity: 0, rotate: 0 }}
              animate={{ y: 0, opacity: 1, rotate: (i % 2 ? 1 : -1) * (10 + i * 7) }}
              transition={{ delay: 0.4 + (JAR_CANDIES.length - i) * 0.07, type: "spring", stiffness: 120, damping: 12 }}
              className="text-4xl sm:text-5xl text-center leading-none"
            >
              {c}
            </motion.span>
          ))}
        </div>
        {/* etiqueta */}
        <div className="absolute left-1/2 -translate-x-1/2 top-[30%] bg-secondary border-2 border-foreground rounded-xl px-4 py-2 rotate-[-4deg] text-center">
          <span className="block font-heading text-xs uppercase tracking-widest">Desde</span>
          <span className="block font-heading text-2xl font-bold leading-none">siempre</span>
        </div>
      </div>
    </div>
  );
}

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden sprinkles">
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/25 via-background to-background" aria-hidden="true" />
      {FLOATERS.map((f, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className={`absolute ${f.s} select-none pointer-events-none hidden sm:block`}
          style={{ left: f.x, top: f.y }}
          animate={{ y: [0, -18, 0], rotate: [0, 12, -8, 0] }}
          transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: f.d }}
        >
          {f.e}
        </motion.span>
      ))}

      <div className="relative max-w-7xl mx-auto px-6 pt-14 pb-20 md:pt-20 md:pb-28 grid md:grid-cols-2 gap-12 items-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="inline-flex items-center gap-2 bg-accent text-accent-foreground border-2 border-foreground rounded-full px-4 py-1.5 font-heading text-sm mb-6">
            <Sparkles className="w-4 h-4" /> Confitería en {SITE.commune}
          </span>

          <h1 className="font-heading font-bold text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight mb-6">
            Dulces de
            <br />
            <span className="relative inline-block text-primary">
              toda la vida
              <svg className="absolute -bottom-3 left-0 w-full h-4 text-secondary" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 8 Q 25 0 50 7 T 100 7 T 150 7 T 198 6" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
            <br />
            <span className="font-script font-normal text-4xl sm:text-5xl lg:text-6xl text-foreground/90">a un clic</span>
          </h1>

          <p className="font-body text-lg text-muted-foreground max-w-md mb-8 leading-relaxed">
            Chocolates, gomitas, caramelos, dulces tradicionales chilenos y cajas para regalar.
            Retira gratis en nuestro local o recíbelos en tu casa.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-heading font-semibold text-lg px-7 h-14 rounded-full sticker sticker-hover"
            >
              Ver todos los dulces <ArrowRight className="w-5 h-5" />
            </Link>
            <a
              href="#maquina"
              className="inline-flex items-center gap-2 bg-white font-heading font-semibold text-lg px-6 h-14 rounded-full sticker sticker-hover"
            >
              🎰 Sorpréndeme
            </a>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.2 }}>
          <CandyJar />
        </motion.div>
      </div>
    </section>
  );
}
