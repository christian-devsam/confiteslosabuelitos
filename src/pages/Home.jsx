import React from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import HeroSection from "../components/home/HeroSection";
import CategoriesSection from "../components/home/CategoriesSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import DeliveryBanner from "../components/home/DeliveryBanner";

const HERO_IMAGE = "https://media.base44.com/images/public/69c531a8a8f92221f2f70354/9b8d53b3b_generated_image.png";
const CATEGORY_IMAGES = {
  planta: "https://images.unsplash.com/photo-1614594975525-e45190c55d0b?w=800&q=80",
  macetero: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&q=80",
  tierra: "https://images.unsplash.com/photo-1611735341450-74d61e660ad2?w=800&q=80",
};

export default function Home() {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("featured", true)
        .order("created_at", { ascending: false })
        .limit(4);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <HeroSection heroImage={HERO_IMAGE} />
      <CategoriesSection images={CATEGORY_IMAGES} />
      <FeaturedProducts products={products} isLoading={isLoading} />
      <DeliveryBanner />
    </div>
  );
}
