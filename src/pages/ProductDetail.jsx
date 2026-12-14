import React, { useEffect, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, ShoppingBag, Minus, Plus, MessageCircle, ChevronLeft, ChevronRight, AlertTriangle, Package, Store, Truck,
} from "lucide-react";
import { useCart } from "../components/layout/AppLayout";
import ProductImage from "../components/products/ProductImage";
import ProductCard, { discountPct, isSoldOut } from "../components/products/ProductCard";
import { useCategories } from "@/lib/useCategories";
import { CLP, PRODUCT_TAGS, SITE, productImages, whatsappLink } from "@/lib/siteConfig";

export default function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { bySlug } = useCategories();
  const [qty, setQty] = useState(1);
  const [selectedImg, setSelectedImg] = useState(0);

  useEffect(() => {
    setQty(1);
    setSelectedImg(0);
  }, [id]);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id).eq("active", true).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: related = [] } = useQuery({
    queryKey: ["related", product?.category, id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .eq("category", product.category)
        .neq("id", id)
        .limit(4);
      if (error) throw error;
      return data;
    },
    enabled: !!product?.category,
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12 grid md:grid-cols-2 gap-12">
        <div className="aspect-square bg-muted rounded-3xl animate-pulse" />
        <div className="space-y-4">
          <div className="h-6 bg-muted rounded w-1/3" />
          <div className="h-12 bg-muted rounded w-2/3" />
          <div className="h-24 bg-muted rounded w-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <span className="text-6xl block mb-4">🍬❓</span>
        <h1 className="font-heading text-3xl font-bold mb-2">Este dulce ya no está</h1>
        <p className="font-body text-muted-foreground mb-6">Puede que se haya agotado o ya no esté en nuestra vitrina.</p>
        <Link to="/catalogo" className="inline-flex bg-primary text-white font-heading px-6 h-12 items-center rounded-full sticker sticker-hover">
          Ver catálogo
        </Link>
      </div>
    );
  }

  const category = bySlug[product.category];
  const images = productImages(product);
  const soldOut = isSoldOut(product);
  const pct = discountPct(product);
  const maxQty = typeof product.stock === "number" && product.stock > 0 ? product.stock : 99;
  const tags = PRODUCT_TAGS.filter((t) => product[t.key]);

  const encargo = () =>
    window.open(
      whatsappLink(`¡Hola Los Abuelitos! 🍬 Quiero encargar:\n\n*${product.name}* x${qty} — ${CLP(product.price)} c/u\n\n¿Cuándo lo tendrán disponible?`),
      "_blank"
    );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <Link to={category ? `/catalogo?categoria=${category.slug}` : "/catalogo"} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground font-heading text-sm mb-8">
        <ArrowLeft className="w-4 h-4" /> Volver {category ? `a ${category.name}` : "al catálogo"}
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
        {/* Galería */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-3">
          <div className="relative overflow-hidden rounded-3xl aspect-square bg-muted sticker">
            <AnimatePresence mode="wait">
              <motion.div key={selectedImg} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-full">
                <ProductImage
                  src={images[selectedImg]}
                  alt={product.name}
                  category={category}
                  imgClassName={soldOut ? "grayscale opacity-60" : ""}
                />
              </motion.div>
            </AnimatePresence>
            {pct && (
              <span className="absolute top-4 left-4 bg-primary text-white font-heading font-bold text-lg rounded-full px-4 py-1 border-2 border-foreground -rotate-6">
                -{pct}%
              </span>
            )}
            {soldOut && (
              <span className="absolute inset-0 m-auto h-fit w-fit bg-foreground text-white font-heading text-lg px-6 py-2 rounded-full -rotate-6">
                Agotado
              </span>
            )}
            {images.length > 1 && (
              <>
                <button onClick={() => setSelectedImg((i) => (i - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 bg-white rounded-full p-2 border-2 border-foreground" aria-label="Imagen anterior">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setSelectedImg((i) => (i + 1) % images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 bg-white rounded-full p-2 border-2 border-foreground" aria-label="Imagen siguiente">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((url, i) => (
                <button
                  key={url + i}
                  onClick={() => setSelectedImg(i)}
                  className={`shrink-0 w-20 h-20 rounded-2xl overflow-hidden border-2 transition ${selectedImg === i ? "border-primary scale-105" : "border-transparent opacity-60 hover:opacity-100"}`}
                >
                  <img src={url} alt={`Vista ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Info */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="flex flex-col">
          {category && (
            <Link to={`/catalogo?categoria=${category.slug}`} className="w-fit font-heading text-sm font-semibold rounded-full px-3 py-1 text-white mb-4" style={{ backgroundColor: category.color }}>
              {category.emoji} {category.name}
            </Link>
          )}
          <h1 className="font-heading text-4xl md:text-5xl font-bold tracking-tight leading-tight mb-2">{product.name}</h1>
          {product.presentation && <p className="font-body text-muted-foreground mb-4">{product.presentation}</p>}

          <div className="flex items-baseline gap-3 mb-6">
            <span className={`font-heading text-4xl font-bold ${pct ? "text-primary" : ""}`}>{CLP(product.price)}</span>
            {pct && <span className="font-body text-lg text-muted-foreground line-through">{CLP(product.original_price)}</span>}
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {tags.map((t) => (
                <span key={t.key} className={`text-sm font-bold rounded-full px-3 py-1 border ${t.className}`}>
                  {t.emoji} {t.label}
                </span>
              ))}
            </div>
          )}

          {product.description && (
            <p className="font-body text-foreground/80 text-lg leading-relaxed mb-6 whitespace-pre-line">{product.description}</p>
          )}

          {(product.ingredients || product.allergens) && (
            <div className="rounded-2xl bg-muted/70 p-5 mb-6 space-y-3 font-body text-sm">
              {product.ingredients && (
                <div>
                  <p className="font-heading font-semibold mb-0.5">Ingredientes</p>
                  <p className="text-muted-foreground">{product.ingredients}</p>
                </div>
              )}
              {product.allergens && (
                <p className="flex items-start gap-2 text-amber-800">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span><strong>Alérgenos:</strong> {product.allergens}</span>
                </p>
              )}
            </div>
          )}

          {/* Cantidad + acción */}
          <div className="flex items-center gap-3 mt-auto">
            <div className={`flex items-center bg-white rounded-full border-2 border-foreground h-14 ${soldOut ? "opacity-40 pointer-events-none" : ""}`}>
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-12 h-full flex items-center justify-center" aria-label="Restar">
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-heading text-lg font-semibold">{qty}</span>
              <button onClick={() => setQty(Math.min(maxQty, qty + 1))} disabled={qty >= maxQty} className="w-12 h-full flex items-center justify-center disabled:opacity-30" aria-label="Sumar">
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {soldOut ? (
              <button onClick={encargo} className="flex-1 h-14 flex items-center justify-center gap-2 bg-[#25D366] text-white font-heading font-semibold text-lg rounded-full sticker sticker-hover">
                <MessageCircle className="w-5 h-5" /> Encargar por WhatsApp
              </button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => addToCart(product, qty)}
                className="flex-1 h-14 flex items-center justify-center gap-2 bg-primary text-white font-heading font-semibold text-lg rounded-full sticker sticker-hover"
              >
                <ShoppingBag className="w-5 h-5" /> Agregar · {CLP(product.price * qty)}
              </motion.button>
            )}
          </div>

          {!soldOut && typeof product.stock === "number" && product.stock <= 5 && (
            <p className="mt-3 font-heading text-sm text-primary">🔥 ¡Solo quedan {product.stock}!</p>
          )}

          <div className="grid grid-cols-3 gap-3 mt-8 text-center font-body text-xs text-muted-foreground">
            <div className="rounded-2xl border-2 border-dashed border-foreground/15 p-3"><Store className="w-5 h-5 mx-auto mb-1 text-primary" />Retiro gratis en {SITE.commune}</div>
            <div className="rounded-2xl border-2 border-dashed border-foreground/15 p-3"><Truck className="w-5 h-5 mx-auto mb-1 text-primary" />Despacho en la RM</div>
            <div className="rounded-2xl border-2 border-dashed border-foreground/15 p-3"><Package className="w-5 h-5 mx-auto mb-1 text-primary" />Empaque con cariño</div>
          </div>
        </motion.div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-heading text-3xl font-bold mb-6">También te puede gustar</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {related.map((p, i) => <ProductCard key={p.id} product={p} category={bySlug[p.category]} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}
