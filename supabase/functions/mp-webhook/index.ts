// Supabase Edge Function: mp-webhook
// Recibe notificaciones de MercadoPago, actualiza el pedido y descuenta stock.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MP_STATUS_MAP: Record<string, string> = {
  approved:     "confirmado",
  pending:      "pendiente",
  in_process:   "pendiente",
  rejected:     "cancelado",
  refunded:     "cancelado",
  cancelled:    "cancelado",
  charged_back: "cancelado",
};

serve(async (req) => {
  if (req.method === "GET") return new Response("OK", { status: 200 });

  try {
    const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
    if (!MP_ACCESS_TOKEN) {
      return new Response("MP_ACCESS_TOKEN no configurado", { status: 500 });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json().catch(() => null);
    const url  = new URL(req.url);

    const topic      = body?.type || url.searchParams.get("topic");
    const resourceId = body?.data?.id || url.searchParams.get("id");

    if (!topic || !resourceId) return new Response("OK", { status: 200 });
    if (topic !== "payment")   return new Response("OK", { status: 200 });

    // 1. Consultar el pago en la API de MercadoPago
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${resourceId}`, {
      headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` },
    });

    if (!mpRes.ok) {
      // ID de prueba/simulación — ignorar
      console.log(`Pago ${resourceId} no encontrado (simulación)`);
      return new Response("OK", { status: 200 });
    }

    const payment = await mpRes.json();
    const { status, external_reference, id: mp_payment_id } = payment;

    if (!external_reference) return new Response("OK", { status: 200 });

    const newStatus = MP_STATUS_MAP[status] ?? "pendiente";

    // 2. Actualizar estado del pedido
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .update({
        status:            newStatus,
        mp_payment_id:     String(mp_payment_id),
        mp_payment_status: status,
      })
      .eq("id", external_reference)
      .select("items, mp_payment_id")
      .single();

    if (orderError) {
      console.error("Error actualizando pedido:", orderError);
      return new Response("Error DB", { status: 500 });
    }

    console.log(`Pedido ${external_reference} → ${newStatus} (MP: ${status})`);

    // 3. Si el pago fue APROBADO, descontar stock atómicamente
    if (status === "approved" && order?.items?.length) {
      const { data: stockResult, error: stockError } = await supabase
        .rpc("reduce_stock_on_payment", { order_items: order.items });

      if (stockError) {
        // Stock insuficiente u otro error — loguear pero no fallar el webhook
        // El pedido ya quedó confirmado; resolver manualmente si es necesario
        console.error("Error al descontar stock:", stockError.message);

        // Registrar la advertencia en el pedido
        await supabase
          .from("orders")
          .update({ notes: `[ADVERTENCIA STOCK] ${stockError.message}` })
          .eq("id", external_reference)
          .is("notes", null); // Solo si no tiene notas previas
      } else {
        console.log("Stock descontado:", JSON.stringify(stockResult));
      }
    }

    return new Response("OK", { status: 200 });
  } catch (err) {
    console.error(err);
    return new Response(String(err), { status: 500 });
  }
});
