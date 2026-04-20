import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const LOGO_URL = "https://media.base44.com/images/public/69c531a8a8f92221f2f70354/52416eedd_Gemini_Generated_Image_e89n35e89n35e89n.png";

export default function HeroSection({ heroImage }) {
  return (
    <section className="relative min-h-[90vh] flex items-end overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Plantas ornamentales en espacio minimalista"
          className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/30 to-transparent" />
      </div>

      {/* Logo flotante */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 1.2, delay: 0.4, type: "spring", stiffness: 70 }}
        className="absolute right-4 top-20 sm:right-8 sm:top-24 md:right-16 md:top-1/2 md:-translate-y-1/2 z-10 flex flex-col items-center gap-2">

        <motion.div
          animate={{ scale: [1, 1.06, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="absolute w-28 h-28 sm:w-36 sm:h-36 md:w-52 md:h-52 lg:w-60 lg:h-60 rounded-full border-2 border-yellow-400/60" />

        <motion.div
          animate={{ scale: [1, 1.12, 1], opacity: [0.2, 0.45, 0.2] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
          className="absolute w-32 h-32 sm:w-44 sm:h-44 md:w-60 md:h-60 lg:w-72 lg:h-72 rounded-full border border-pink-300/40" />

        <motion.div
          whileHover={{ scale: 1.06, rotate: 2 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="relative w-24 h-24 sm:w-32 sm:h-32 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden cursor-pointer"
          style={{ boxShadow: "0 0 30px rgba(250,204,21,0.5), 0 0 60px rgba(244,114,182,0.25)" }}>
          <img src={LOGO_URL} alt="PlantasdeCamila" className="w-full h-full object-cover" />
        </motion.div>
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 pb-20 w-full">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="max-w-2xl">

          <h1 className="font-heading text-5xl md:text-7xl lg:text-8xl font-semibold leading-[0.95] tracking-tight mb-6">
            Tu espacio
            <br />
            <span className="text-primary italic">Verde</span>
            <br />
            favorito
          </h1>

          <p className="font-body text-lg text-muted-foreground max-w-md mb-8 leading-relaxed">
            Plantas ornamentales de interior y exterior, tierras de hojas, variedad en maceteros y más en productos de jardinería. Cada pieza seleccionada con cuidado para tu hogar.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link to="/catalogo">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm tracking-wide">
                Explorar catálogo
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/nosotros">
              <Button size="lg" variant="outline" className="font-body text-sm tracking-wide border-foreground/20">
                Conócenos
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}