// Supabase Edge Function: mp-webhook
// Recibe notificaciones IPN de MercadoPago y actualiza el estado del pedido en Supabase.
//
// MercadoPago envía un POST a esta URL cuando cambia el estado de un pago.
// URL del webhook: https://<tu-project-ref>.supabase.co/functions/v1/mp-webhook
//
// Variables de entorno requeridas:
//   MP_ACCESS_TOKEN          →  tu Access Token de MercadoPago
//   SUPABASE_URL             →  inyectado automáticamente por Supabase
//   SUPABASE_SERVICE_ROLE_KEY →  inyectado automáticamente por Supabase

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MP_STATUS_MAP: Record<string, string> = {
  approved: "confirmado",
  pending: "pendiente",
  in_process: "pendiente",
  rejected: "cancelado",
  refunded: "cancelado",
  cancelled: "cancelado",
  charged_back: "cancelado",
};

serve(async (req) => {
  // MercadoPago envía GET para validar la URL y POST para notificar
  if (req.method === "GET") {
    return new Response("OK", { status: 200 });
  }

  try {
    const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
    if (!MP_ACCESS_TOKEN) {
      return new Response("MP_ACCESS_TOKEN no configurado", { status: 500 });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Obtener los datos de la notificación
    const body = await req.json().catch(() => null);
    const url = new URL(req.url);

    const topic = body?.type || url.searchParams.get("topic");
    const resourceId = body?.data?.id || url.searchParams.get("id");

    if (!topic || !resourceId) {
      return new Response("Notificación ignorada (sin topic o id)", { status: 200 });
    }

    // Solo procesar notificaciones de pagos
    if (topic !== "payment") {
      return new Response("OK", { status: 200 });
    }

    // Consultar el pago a la API de MP para obtener estado real
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${resourceId}`, {
      headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` },
    });

    // Si el pago no existe (ej: ID de prueba/simulación), responder 200 igualmente
    if (!mpRes.ok) {
      console.log(`Pago ${resourceId} no encontrado en MP (status ${mpRes.status}) — puede ser simulación`);
      return new Response("OK", { status: 200 });
    }

    const payment = await mpRes.json();
    const { status, external_reference, id: mp_payment_id } = payment;

    if (!external_reference) {
      return new Response("Sin external_reference", { status: 200 });
    }

    const newStatus = MP_STATUS_MAP[status] ?? "pendiente";

    // Actualizar el pedido en Supabase
    const { error } = await supabase
      .from("orders")
      .update({
        status: newStatus,
        mp_payment_id: String(mp_payment_id),
        mp_payment_status: status,
      })
      .eq("id", external_reference);

    if (error) {
      console.error("Error actualizando orden:", error);
      return new Response("Error DB", { status: 500 });
    }

    console.log(`Pedido ${external_reference} actualizado → ${newStatus} (MP: ${status})`);
    return new Response("OK", { status: 200 });
  } catch (err) {
    console.error(err);
    return new Response(String(err), { status: 500 });
  }
});
