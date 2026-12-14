import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/api/supabaseClient";

/** Categorías de la tienda (tabla `categories`), ordenadas. */
export function useCategories({ includeInactive = false } = {}) {
  const query = useQuery({
    queryKey: ["categories", includeInactive],
    queryFn: async () => {
      let q = supabase.from("categories").select("*").order("sort_order").order("name");
      if (!includeInactive) q = q.eq("active", true);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
  const categories = query.data ?? [];
  const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
  return { ...query, categories, bySlug };
}
