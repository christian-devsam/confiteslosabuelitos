import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ProductCard, { ProductCardSkeleton, isSoldOut } from "../components/products/ProductCard";
import { useCategories } from "@/lib/useCategories";
import { PRODUCT_TAGS } from "@/lib/siteConfig";

const chip = (active) =>
  `shrink-0 flex items-center gap-1.5 px-4 h-10 rounded-full border-2 font-heading text-sm font-medium transition-all ${
    active ? "bg-foreground text-background border-foreground" : "bg-white border-foreground/15 hover:border-foreground/60"
  }`;

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const category = params.get("categoria") || "all";
  const onlyOffers = params.get("ofertas") === "1";

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [tags, setTags] = useState([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const { categories, bySlug } = useCategories();

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === null || value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const toggleTag = (key) => setTags((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]));

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    let result = [...products];
    if (category !== "all") result = result.filter((p) => p.category === category);
    if (onlyOffers) result = result.filter((p) => p.on_sale);
    if (onlyAvailable) result = result.filter((p) => !isSoldOut(p));
    if (tags.length) result = result.filter((p) => tags.every((t) => p[t]));
    if (search.trim()) {
      const q = search.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      result = result.filter((p) => norm(p.name).includes(q) || norm(p.description).includes(q));
    }
    if (sortBy === "price_asc") result.sort((a, b) => a.price - b.price);
    else if (sortBy === "price_desc") result.sort((a, b) => b.price - a.price);
    else if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "featured")
      result.sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || Number(b.featured) - Number(a.featured));
    return result;
  }, [products, category, onlyOffers, onlyAvailable, tags, search, sortBy]);

  const current = bySlug[category];
  const hasFilters = category !== "all" || onlyOffers || onlyAvailable || tags.length || search;

  const clearAll = () => {
    setTags([]);
    setSearch("");
    setOnlyAvailable(false);
    setParams({}, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <span className="font-script text-2xl text-primary">
          {onlyOffers ? "¡Precios que endulzan!" : current ? current.emoji + " " + (current.description || "") : "Toda nuestra dulzura"}
        </span>
        <h1 className="font-heading text-4xl md:text-6xl font-bold tracking-tight">
          {onlyOffers ? "Ofertas" : current ? current.name : "Catálogo de dulces"}
        </h1>
      </motion.div>

      {/* Categorías */}
      <div className="flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap scrollbar-none">
        <button className={chip(category === "all")} onClick={() => setParam("categoria", "all")}>🍬 Todo</button>
        {categories.map((c) => (
          <button key={c.slug} className={chip(category === c.slug)} onClick={() => setParam("categoria", c.slug)}>
            {c.emoji} {c.name}
          </button>
        ))}
      </div>

      {/* Búsqueda, orden y filtros */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between mt-4 mb-8">
        <div className="flex flex-wrap gap-2">
          <button
            className={chip(onlyOffers)}
            onClick={() => setParam("ofertas", onlyOffers ? null : "1")}
          >
            🔥 Ofertas
          </button>
          <button className={chip(onlyAvailable)} onClick={() => setOnlyAvailable((v) => !v)}>
            ✅ Disponibles
          </button>
          {PRODUCT_TAGS.map((t) => (
            <button key={t.key} className={chip(tags.includes(t.key))} onClick={() => toggleTag(t.key)}>
              {t.emoji} {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              placeholder="Buscar dulces..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-full border-2 border-foreground/15 bg-white font-body focus:outline-none focus:border-primary"
            />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-44 h-11 rounded-full border-2 border-foreground/15 bg-white font-heading">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Recomendados</SelectItem>
              <SelectItem value="price_asc">Menor precio</SelectItem>
              <SelectItem value="price_desc">Mayor precio</SelectItem>
              <SelectItem value="name">Nombre A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {!isLoading && (
        <div className="flex items-center gap-3 mb-5 font-body text-sm text-muted-foreground">
          <span>{filtered.length} producto{filtered.length === 1 ? "" : "s"}</span>
          {hasFilters ? (
            <button onClick={clearAll} className="flex items-center gap-1 text-primary font-semibold hover:underline">
              <X className="w-3.5 h-3.5" /> Limpiar filtros
            </button>
          ) : null}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {[...Array(8)].map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 rounded-3xl border-2 border-dashed border-foreground/20">
          <span className="text-6xl block mb-4">🫙</span>
          <p className="font-heading text-2xl font-semibold mb-2">
            {products.length === 0 ? "¡Estamos llenando el frasco!" : "No encontramos dulces con esos filtros"}
          </p>
          <p className="font-body text-muted-foreground">
            {products.length === 0 ? "Muy pronto verás aquí todos nuestros productos." : "Prueba con otra categoría o limpia los filtros."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {filtered.map((p, i) => (
            <ProductCard key={p.id} product={p} category={bySlug[p.category]} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
