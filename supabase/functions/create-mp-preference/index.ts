// Supabase Edge Function: create-mp-preference
// Crea una preferencia de pago dinámica en MercadoPago Checkout Pro.
//
// Variables de entorno requeridas (configurar en Supabase Dashboard → Edge Functions → Secrets):
//   MP_ACCESS_TOKEN  →  tu Access Token de MercadoPago (producción o sandbox)
//   SITE_URL         →  URL de tu sitio (ej: https://plantasdecamila.vercel.app)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { order_id, items, shipping_cost, discount_amount, customer } = await req.json();

    const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
    const SITE_URL = Deno.env.get("SITE_URL") ?? "https://plantasdecamila.vercel.app";

    if (!MP_ACCESS_TOKEN) {
      return new Response(
        JSON.stringify({ error: "MP_ACCESS_TOKEN no configurado" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Construir los ítems de la preferencia MP
    const mpItems = items.map((item: { product_name: string; price: number; quantity: number }) => ({
      title: item.product_name,
      unit_price: Number(item.price),
      quantity: Number(item.quantity),
      currency_id: "CLP",
    }));

    // Agregar envío como ítem separado si corresponde
    if (shipping_cost > 0) {
      mpItems.push({
        title: "Costo de envío",
        unit_price: Number(shipping_cost),
        quantity: 1,
        currency_id: "CLP",
      });
    }

    const preference: Record<string, unknown> = {
      items: mpItems,
      ...(discount_amount > 0 ? { coupon_amount: Number(discount_amount) } : {}),
      payer: {
        name: customer?.name ?? "",
        email: customer?.email ?? "cliente@plantasdecamila.cl",
        phone: customer?.phone ? { area_code: "56", number: customer.phone } : undefined,
      },
      back_urls: {
        success: `${SITE_URL}/carrito?pago=exitoso`,
        failure: `${SITE_URL}/carrito?pago=fallido`,
        pending: `${SITE_URL}/carrito?pago=pendiente`,
      },
      auto_return: "approved",            // Regresa automáticamente al sitio si el pago fue aprobado
      external_reference: order_id,       // Permite identificar el pedido en el webhook
      notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mp-webhook`,
      statement_descriptor: "PlantasDeCamila",
      expires: false,
    };

    // Llamar a la API de MercadoPago para crear la preferencia
    const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
      },
      body: JSON.stringify(preference),
    });

    const mpData = await mpRes.json();

    if (!mpRes.ok) {
      console.error("Error MP:", mpData);
      return new Response(
        JSON.stringify({ error: mpData.message ?? "Error al crear preferencia" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Guardar el preference_id en la orden de Supabase
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    await supabase
      .from("orders")
      .update({ mp_preference_id: mpData.id })
      .eq("id", order_id);

    return new Response(
      JSON.stringify({
        preference_id: mpData.id,
        init_point: mpData.init_point,           // URL de pago producción
        sandbox_init_point: mpData.sandbox_init_point, // URL de pago sandbox (testing)
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
