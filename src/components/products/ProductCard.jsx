import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, MessageCircle } from "lucide-react";
import { useCart } from "../layout/AppLayout";
import ProductImage from "./ProductImage";
import { CLP, PRODUCT_TAGS, productImages, whatsappLink } from "@/lib/siteConfig";

export const isSoldOut = (p) => typeof p.stock === "number" && p.stock <= 0;

export const discountPct = (p) =>
  p.on_sale && p.original_price && Number(p.original_price) > Number(p.price)
    ? Math.round((1 - p.price / p.original_price) * 100)
    : null;

export default function ProductCard({ product, category, index = 0 }) {
  const { addToCart } = useCart();
  const soldOut = isSoldOut(product);
  const pct = discountPct(product);
  const img = productImages(product)[0];
  const tags = PRODUCT_TAGS.filter((t) => product[t.key]).slice(0, 2);

  const encargo = () =>
    window.open(
      whatsappLink(`¡Hola Los Abuelitos! 🍬 Me interesa *${product.name}* (${CLP(product.price)}). ¿Cuándo lo tendrán disponible?`),
      "_blank"
    );

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.05, duration: 0.4 }}
      className="group flex flex-col bg-card rounded-3xl sticker overflow-hidden"
    >
      <Link to={`/producto/${product.id}`} className="relative block aspect-square overflow-hidden bg-muted">
        <ProductImage
          src={img}
          alt={product.name}
          category={category}
          imgClassName={`transition-transform duration-500 group-hover:scale-110 ${soldOut ? "grayscale opacity-60" : ""}`}
        />

        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          {pct && (
            <span className="bg-primary text-white font-heading font-bold text-sm rounded-full px-2.5 py-0.5 border-2 border-foreground -rotate-6">
              -{pct}%
            </span>
          )}
          {product.featured && !pct && (
            <span className="bg-secondary font-heading font-semibold text-xs rounded-full px-2.5 py-0.5 border-2 border-foreground">
              ⭐ Favorito
            </span>
          )}
        </div>

        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="bg-foreground text-white font-heading text-sm font-semibold px-4 py-1.5 rounded-full rotate-[-8deg]">
              Agotado
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-col flex-1 p-4 gap-2">
        {category && (
          <span className="font-body text-[11px] font-bold uppercase tracking-wider" style={{ color: category.color }}>
            {category.emoji} {category.name}
          </span>
        )}
        <Link to={`/producto/${product.id}`}>
          <h3 className="font-heading text-lg font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-2">
            {product.name}
          </h3>
        </Link>
        {product.presentation && (
          <p className="font-body text-xs text-muted-foreground -mt-1">{product.presentation}</p>
        )}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tags.map((t) => (
              <span key={t.key} className={`text-[10px] font-bold rounded-full px-2 py-0.5 border ${t.className}`}>
                {t.emoji} {t.label}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <div className="leading-tight">
            {pct && (
              <span className="block font-body text-xs text-muted-foreground line-through">{CLP(product.original_price)}</span>
            )}
            <span className={`font-heading text-xl font-bold ${pct ? "text-primary" : ""}`}>{CLP(product.price)}</span>
          </div>

          {soldOut ? (
            <button
              onClick={encargo}
              className="flex items-center gap-1 bg-[#25D366] text-white rounded-full px-3 h-10 font-heading text-xs font-semibold border-2 border-foreground"
              aria-label={`Consultar ${product.name} por WhatsApp`}
            >
              <MessageCircle className="w-4 h-4" /> Encargar
            </button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.85, rotate: -15 }}
              onClick={() => addToCart(product)}
              className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center sticker sticker-hover"
              aria-label={`Agregar ${product.name} al carrito`}
            >
              <Plus className="w-5 h-5" strokeWidth={3} />
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-3xl border-2 border-muted overflow-hidden animate-pulse">
      <div className="aspect-square bg-muted" />
      <div className="p-4 space-y-2">
        <div className="h-3 bg-muted rounded w-1/3" />
        <div className="h-5 bg-muted rounded w-3/4" />
        <div className="h-6 bg-muted rounded w-1/2" />
      </div>
    </div>
  );
}
