import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, Clock, Phone, ArrowRight, Leaf, Heart, Truck, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const WHATSAPP_URL = "https://api.whatsapp.com/send/?phone=56931495038";

const ABOUT_IMAGE = "https://algmlfvirxlxmwvwooak.supabase.co/storage/v1/object/public/productos/fotonosotros.jpeg";

const values = [
{ icon: Leaf, title: "Selección cuidadosa", desc: "Cada planta es elegida y cultivada con atención al detalle" },
{ icon: Heart, title: "Pasión por lo verde", desc: "Amamos lo que hacemos y se nota en cada producto" },
{ icon: Truck, title: "Entrega con cariño", desc: "Tus plantas llegan protegidas y listas para brillar" }];


export default function About() {
  return (
    <div>
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}>
            
            <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">
              Nuestra historia
            </span>
            <h1 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight mb-6">
              Desde tu rincón verde,
              <br />
              <span className="italic text-primary">con amor por las plantas</span>
            </h1>
            <p className="font-body text-muted-foreground leading-relaxed mb-6">Somos un emprendimiento familiar que ofrece variedad en plantas de interior, exterior, maceteros decorativos, sustratos y mucho más, pensados para transformar tu hogar en un oasis verde. Nuestro compromiso es ayudarte a encontrar la planta perfecta que se adapte a tu espacio y estilo de vida.




            </p>
            <p className="font-body text-muted-foreground leading-relaxed mb-8">
              Creemos que cada planta tiene su lugar perfecto. Por eso, te asesoramos para que 
              encuentres la compañera verde ideal para tu espacio, ya sea un departamento 
              luminoso o un jardín sombreado.
            </p>
            <Link to="/catalogo">
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm">
                Ver productos <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="relative">
            
            <div className="overflow-hidden rounded-lg aspect-[3/2]">
              <img
                src={ABOUT_IMAGE}
                alt="Interior de nuestro vivero en Puente Alto con hileras de plantas ornamentales en maceteros de terracota"
                className="w-full h-full object-cover" />
              
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-accent">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {values.map((v, i) =>
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center">
              
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-5">
                  <v.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-heading text-xl font-medium mb-2">{v.title}</h3>
                <p className="font-body text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12">
          
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">
            Encuéntranos
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-semibold tracking-tight">
            Visítanos en Puente Alto
          </h2>
        </motion.div>

        <div className="max-w-md mx-auto space-y-6">
          <div className="flex items-start gap-4 p-5 border rounded-lg">
            <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" />
            <div>
              <h4 className="font-heading font-medium mb-1">Domingo tocornal #1175</h4>
              <p className="font-body text-sm text-muted-foreground">Puente Alto, Santiago, Chile</p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-5 border rounded-lg">
            <Clock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
            <div>
              <h4 className="font-heading font-medium mb-1">Horario</h4>
              <p className="font-body text-sm text-muted-foreground">Martes a Sábado: 14:00 - 19:00</p>
              <p className="font-body text-sm text-muted-foreground">Domingos: Cerrado</p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-5 border rounded-lg">
            <MessageCircle className="w-5 h-5 text-primary mt-0.5 shrink-0" />
            <div>
              <h4 className="font-heading font-medium mb-1">Contacto con Camila</h4>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-sm text-primary hover:underline font-medium">
                
                +56 9 3149 5038 — WhatsApp
              </a>
              <p className="font-body text-xs text-muted-foreground mt-1">Consultas, pedidos y asesoría de plantas</p>
            </div>
          </div>
        </div>
      </section>
    </div>);

}