import React from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import HeroSection from "../components/home/HeroSection";
import CategoriesSection from "../components/home/CategoriesSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import GumballMachine from "../components/home/GumballMachine";
import StorySection from "../components/home/StorySection";
import DeliveryBanner from "../components/home/DeliveryBanner";

export default function Home() {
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

  const featured = products.filter((p) => p.featured).slice(0, 8);
  const offers = products.filter((p) => p.on_sale).slice(0, 8);
  // Si aún no hay destacados, mostramos los más nuevos
  const showcase = featured.length ? featured : products.slice(0, 8);

  return (
    <div>
      <HeroSection />
      <CategoriesSection />
      <FeaturedProducts
        products={showcase}
        isLoading={isLoading}
        kicker={featured.length ? "Los regalones de la casa" : "Recién llegados"}
        title={featured.length ? "Favoritos" : "Novedades"}
      />
      <GumballMachine products={products} />
      {offers.length > 0 && (
        <div className="bg-secondary/30">
          <FeaturedProducts
            products={offers}
            kicker="¡Aprovecha!"
            title="Ofertas dulces 🔥"
            link="/catalogo?ofertas=1"
          />
        </div>
      )}
      <StorySection />
      <DeliveryBanner />
    </div>
  );
}
