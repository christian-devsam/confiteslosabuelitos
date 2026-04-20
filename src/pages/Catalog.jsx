import React, { useState, useMemo } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CategoryFilter from "../components/products/CategoryFilter";
import ProductCard from "../components/products/ProductCard";
import SmartFilters from "../components/products/SmartFilters";

export default function Catalog() {
  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = urlParams.get("categoria") || "all";

  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [smartFilters, setSmartFilters] = useState([]);

  const toggleSmartFilter = (key) => {
    setSmartFilters((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
    );
  };

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    let result = [...products];
    if (category !== "all") {
      result = result.filter((p) => p.category === category);
    }
    if (smartFilters.length > 0) {
      result = result.filter((p) => smartFilters.every((f) => p[f] === true));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) =>
        p.name?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
      );
    }
    if (sortBy === "price_asc") result.sort((a, b) => (a.price || 0) - (b.price || 0));
    else if (sortBy === "price_desc") result.sort((a, b) => (b.price || 0) - (a.price || 0));
    else result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return result;
  }, [products, category, search, sortBy, smartFilters]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10"
      >
        <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">
          Nuestra colección
        </span>
        <h1 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight">
          Catálogo
        </h1>
      </motion.div>

      <div className="flex flex-col gap-4 mb-10">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <CategoryFilter active={category} onChange={setCategory} />
          <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 font-body text-sm"
            />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-40 font-body text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Nombre</SelectItem>
              <SelectItem value="price_asc">Menor precio</SelectItem>
              <SelectItem value="price_desc">Mayor precio</SelectItem>
            </SelectContent>
          </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-mono text-xs tracking-widest uppercase text-muted-foreground">
            Filtrar por necesidades
          </span>
          <SmartFilters active={smartFilters} onToggle={toggleSmartFilter} />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[4/5] bg-muted rounded-lg mb-4" />
              <div className="h-4 bg-muted rounded w-3/4 mb-2" />
              <div className="h-4 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="font-body text-muted-foreground text-lg">No se encontraron productos</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8">
          {filtered.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
