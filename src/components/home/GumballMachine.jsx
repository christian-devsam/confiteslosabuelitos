import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useAnimationControls } from "framer-motion";
import confetti from "canvas-confetti";
import { ShoppingBag, RotateCw } from "lucide-react";
import { useCart } from "../layout/AppLayout";
import ProductImage from "../products/ProductImage";
import { useCategories } from "@/lib/useCategories";
import { CLP, productImages } from "@/lib/siteConfig";

const BALL_COLORS = ["#f43f7a", "#ffd23f", "#2dd4bf", "#a855f7", "#fb923c", "#38bdf8", "#4ade80"];

// Posiciones fijas de las bolitas dentro de la cúpula
const BALLS = Array.from({ length: 26 }, (_, i) => {
  const row = Math.floor(i / 6);
  const col = i % 6;
  return {
    left: 10 + col * 14 + (row % 2 ? 7 : 0),
    top: 78 - row * 14,
    color: BALL_COLORS[(i * 3) % BALL_COLORS.length],
  };
}).filter((b) => b.left < 88 && b.top > 8);

export default function GumballMachine({ products = [] }) {
  const { addToCart } = useCart();
  const { bySlug } = useCategories();
  const dome = useAnimationControls();
  const [spinning, setSpinning] = useState(false);
  const [pick, setPick] = useState(null);
  const [ballColor, setBallColor] = useState(BALL_COLORS[0]);
  const [turns, setTurns] = useState(0);

  const pool = useMemo(() => products.filter((p) => !(typeof p.stock === "number" && p.stock <= 0)), [products]);

  if (pool.length === 0) return null;

  const spin = async () => {
    if (spinning) return;
    setSpinning(true);
    setPick(null);
    setTurns((t) => t + 1);
    setBallColor(BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)]);
    await dome.start({
      rotate: [0, -4, 4, -3, 3, -2, 2, 0],
      x: [0, -6, 6, -4, 4, -2, 2, 0],
      transition: { duration: 0.9 },
    });
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick && next.id === pick.id) {
      next = pool[(pool.indexOf(next) + 1) % pool.length];
    }
    setPick(next);
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.65 },
      colors: BALL_COLORS,
      disableForReducedMotion: true,
    });
    setSpinning(false);
  };

  const cat = pick ? bySlug[pick.category] : null;

  return (
    <section id="maquina" className="relative py-20 bg-accent/60 overflow-hidden scroll-mt-28">
      <div className="absolute inset-0 sprinkles opacity-60" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
        <div className="order-2 md:order-1">
          <span className="font-script text-2xl text-primary">¿No sabes qué elegir?</span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight mb-4">La máquina de la suerte</h2>
          <p className="font-body text-muted-foreground text-lg mb-8 max-w-md">
            Gira la manilla y deja que la máquina elija un dulce por ti. Si no te convence, ¡vuelve a girar!
          </p>

          <AnimatePresence mode="wait">
            {pick ? (
              <motion.div
                key={pick.id}
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex gap-4 items-center bg-white rounded-3xl p-4 sticker max-w-md"
              >
                <Link to={`/producto/${pick.id}`} className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 bg-muted">
                  <ProductImage src={productImages(pick)[0]} alt={pick.name} category={cat} />
                </Link>
                <div className="flex-1 min-w-0">
                  <p className="font-body text-xs text-muted-foreground">¡Te tocó!</p>
                  <Link to={`/producto/${pick.id}`} className="font-heading text-lg font-semibold leading-tight hover:text-primary line-clamp-2">
                    {pick.name}
                  </Link>
                  <div className="flex items-center justify-between mt-2 gap-2">
                    <span className="font-heading text-xl font-bold">{CLP(pick.price)}</span>
                    <button
                      onClick={() => addToCart(pick)}
                      className="flex items-center gap-1.5 bg-primary text-white rounded-full px-3 h-9 font-heading text-sm border-2 border-foreground"
                    >
                      <ShoppingBag className="w-4 h-4" /> Lo quiero
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-heading text-lg text-foreground/70">
                👉 Presiona <strong>Girar</strong> para descubrir tu dulce
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Máquina */}
        <div className="order-1 md:order-2 flex flex-col items-center">
          <div className="relative w-64 sm:w-72">
            {/* tapa */}
            <div className="mx-auto w-16 h-6 bg-primary rounded-t-full border-2 border-foreground" />
            {/* cúpula */}
            <motion.div
              animate={dome}
              className="relative mx-auto w-64 h-64 sm:w-72 sm:h-72 rounded-full border-[3px] border-foreground bg-white/60 backdrop-blur overflow-hidden"
            >
              {BALLS.map((b, i) => (
                <span
                  key={i}
                  className="absolute w-9 h-9 rounded-full border-2 border-foreground/70"
                  style={{
                    left: `${b.left}%`,
                    top: `${b.top}%`,
                    background: `radial-gradient(circle at 30% 30%, #fff8, transparent 40%), ${b.color}`,
                  }}
                />
              ))}
              <span className="absolute left-8 top-8 w-10 h-16 rounded-full bg-white/70 rotate-[30deg]" />
            </motion.div>
            {/* base */}
            <div className="relative -mt-4 mx-auto w-56 sm:w-60 h-40 bg-primary rounded-t-3xl rounded-b-xl border-[3px] border-foreground shadow-[6px_6px_0_0_hsl(var(--chocolate))]">
              <div className="absolute left-1/2 -translate-x-1/2 top-4 bg-white rounded-xl border-2 border-foreground px-3 py-0.5 font-heading text-xs font-bold">
                $ SUERTE $
              </div>
              {/* manilla */}
              <button
                onClick={spin}
                disabled={spinning}
                className="absolute left-1/2 -translate-x-1/2 top-12 w-16 h-16 rounded-full bg-secondary border-[3px] border-foreground flex items-center justify-center disabled:cursor-wait"
                aria-label="Girar la máquina"
              >
                <motion.span
                  animate={{ rotate: turns * 360 }}
                  transition={{ duration: 0.9, ease: "easeInOut" }}
                  className="block w-12 h-3 rounded-full bg-foreground"
                />
              </button>
              {/* salida */}
              <div className="absolute left-1/2 -translate-x-1/2 bottom-3 w-16 h-8 bg-foreground rounded-t-xl flex items-end justify-center overflow-hidden">
                <AnimatePresence>
                  {pick && (
                    <motion.span
                      key={pick.id + turns}
                      initial={{ y: -40 }}
                      animate={{ y: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 10 }}
                      className="w-7 h-7 rounded-full border-2 border-white mb-0.5"
                      style={{ background: `radial-gradient(circle at 30% 30%, #fff8, transparent 40%), ${ballColor}` }}
                    />
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <button
            onClick={spin}
            disabled={spinning}
            className="mt-8 inline-flex items-center gap-2 bg-foreground text-background font-heading font-semibold text-lg px-8 h-14 rounded-full sticker sticker-hover disabled:opacity-70"
          >
            <RotateCw className={`w-5 h-5 ${spinning ? "animate-spin" : ""}`} />
            {spinning ? "Girando..." : pick ? "Girar otra vez" : "¡Girar!"}
          </button>
        </div>
      </div>
    </section>
  );
}
