import React from "react";
import { motion } from "framer-motion";
import { Truck, HandHeart, MapPin, Clock } from "lucide-react";

const features = [
{ icon: HandHeart, title: "Atención personalizada", desc: "Te asesoramos para que encuentres tu compañera verde ideal" },
{ icon: MapPin, title: "Región Metropolitana", desc: "Despacho local en tú comuna y alrededores" },
{ icon: Clock, title: "Retiro en tienda", desc: "Ven a conocernos y elige tus favoritas" },
{ icon: Truck, title: "Despacho seguro", desc: "Cada planta es transportada con cuidado y amor" }];


export default function DeliveryBanner() {
  return (
    <section className="bg-accent">
      <div className="max-w-7xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14">
          
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">
            Cómo llegamos a tí
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-semibold tracking-tight">
            Entrega con cariño
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {features.map((f, i) =>
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="text-center">
            
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-heading text-base font-medium mb-1">{f.title}</h3>
              <p className="font-body text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          )}
        </div>
      </div>
    </section>);

}