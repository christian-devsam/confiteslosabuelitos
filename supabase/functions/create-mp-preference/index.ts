// Supabase Edge Function: create-mp-preference
// Crea una preferencia de pago en MercadoPago Checkout Pro para un pedido ya creado.
//
// Los montos se leen desde la tabla `orders` (recalculados por el trigger
// prepare_order), nunca desde el navegador.
//
// Secrets requeridos (Supabase Dashboard → Edge Functions → Secrets):
//   MP_ACCESS_TOKEN  →  Access Token de MercadoPago (producción o prueba)
//   SITE_URL         →  URL pública de la tienda (ej: https://losabuelitos.vercel.app)

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const { order_id } = await req.json();
    if (!order_id || !UUID_RE.test(order_id)) return json({ error: "order_id inválido" }, 400);

    const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
    const SITE_URL = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");
    if (!MP_ACCESS_TOKEN) return json({ error: "MP_ACCESS_TOKEN no configurado" }, 500);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: order, error } = await supabase
      .from("orders")
      .select("id, items, subtotal, shipping_cost, discount_amount, total, customer_name, customer_email, customer_phone, status, mp_payment_status, created_at")
      .eq("id", order_id)
      .single();

    if (error || !order) return json({ error: "Pedido no encontrado" }, 404);
    if (order.mp_payment_status === "approved") return json({ error: "Este pedido ya fue pagado" }, 409);
    // Evita reutilizar pedidos antiguos
    if (Date.now() - new Date(order.created_at).getTime() > 24 * 60 * 60 * 1000) {
      return json({ error: "El pedido expiró, crea uno nuevo" }, 410);
    }

    const shortId = String(order.id).slice(0, 8).toUpperCase();
    type Item = { product_name: string; price: number; quantity: number };

    // Con descuento: un solo ítem por el total (MP no admite descuentos en preferencias).
    const mpItems = Number(order.discount_amount) > 0
      ? [{
          title: `Pedido Los Abuelitos #${shortId}`,
          unit_price: Number(order.total),
          quantity: 1,
          currency_id: "CLP",
        }]
      : [
          ...(order.items as Item[]).map((i) => ({
            title: i.product_name,
            unit_price: Number(i.price),
            quantity: Number(i.quantity),
            currency_id: "CLP",
          })),
          ...(Number(order.shipping_cost) > 0
            ? [{ title: "Despacho a domicilio", unit_price: Number(order.shipping_cost), quantity: 1, currency_id: "CLP" }]
            : []),
        ];

    const preference: Record<string, unknown> = {
      items: mpItems,
      payer: {
        name: order.customer_name ?? "",
        ...(order.customer_email ? { email: order.customer_email } : {}),
      },
      external_reference: order.id,
      notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mp-webhook`,
      statement_descriptor: "LOSABUELITOS",
    };

    if (SITE_URL) {
      preference.back_urls = {
        success: `${SITE_URL}/carrito?pago=exitoso`,
        failure: `${SITE_URL}/carrito?pago=fallido`,
        pending: `${SITE_URL}/carrito?pago=pendiente`,
      };
      preference.auto_return = "approved";
    }

    const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${MP_ACCESS_TOKEN}` },
      body: JSON.stringify(preference),
    });
    const mpData = await mpRes.json();

    if (!mpRes.ok) {
      console.error("Error MP:", mpData);
      return json({ error: mpData.message ?? "Error al crear preferencia" }, 400);
    }

    await supabase.from("orders").update({ mp_preference_id: mpData.id }).eq("id", order.id);

    return json({ preference_id: mpData.id, init_point: mpData.init_point });
  } catch (err) {
    console.error(err);
    return json({ error: String(err) }, 500);
  }
});
