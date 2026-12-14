// Supabase Edge Function: mp-webhook
// Recibe notificaciones de MercadoPago, consulta el pago en la API oficial,
// actualiza el pedido y descuenta stock una sola vez (idempotente).

import { createClient } from "npm:@supabase/supabase-js@2";

const MP_STATUS_MAP: Record<string, string> = {
  approved: "confirmado",
  pending: "pendiente",
  in_process: "pendiente",
  rejected: "cancelado",
  refunded: "cancelado",
  cancelled: "cancelado",
  charged_back: "cancelado",
};

Deno.serve(async (req) => {
  if (req.method === "GET") return new Response("OK", { status: 200 });

  try {
    const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");
    if (!MP_ACCESS_TOKEN) return new Response("MP_ACCESS_TOKEN no configurado", { status: 500 });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const body = await req.json().catch(() => null);
    const url = new URL(req.url);
    const topic = body?.type || body?.topic || url.searchParams.get("topic") || url.searchParams.get("type");
    const resourceId = body?.data?.id || url.searchParams.get("data.id") || url.searchParams.get("id");

    if (topic !== "payment" || !resourceId) return new Response("OK", { status: 200 });

    // La fuente de verdad es la API de MercadoPago, no el cuerpo de la notificación.
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(resourceId)}`, {
      headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` },
    });
    if (!mpRes.ok) {
      console.log(`Pago ${resourceId} no encontrado`);
      return new Response("OK", { status: 200 });
    }

    const payment = await mpRes.json();
    const { status, external_reference, id: mpPaymentId, transaction_amount } = payment;
    if (!external_reference) return new Response("OK", { status: 200 });

    const { data: order } = await supabase
      .from("orders")
      .select("id, total, status, mp_payment_status")
      .eq("id", external_reference)
      .single();
    if (!order) return new Response("OK", { status: 200 });

    // No retroceder un pedido ya aprobado por una notificación tardía.
    if (order.mp_payment_status === "approved" && status !== "approved" && status !== "refunded" && status !== "charged_back") {
      return new Response("OK", { status: 200 });
    }

    let newStatus = MP_STATUS_MAP[status] ?? "pendiente";
    let note: string | null = null;
    if (status === "approved" && Number(transaction_amount) < Number(order.total)) {
      newStatus = "pendiente";
      note = `[REVISAR] Monto pagado ${transaction_amount} menor al total ${order.total}`;
    }
    // Si el admin ya avanzó el pedido (en preparación, en camino, entregado), no lo pisamos.
    const keepAdminStatus = status === "approved" && ["en_preparacion", "en_camino", "entregado"].includes(order.status);

    const update: Record<string, unknown> = {
      mp_payment_id: String(mpPaymentId),
      mp_payment_status: status,
      ...(keepAdminStatus ? {} : { status: newStatus }),
    };
    if (note) update.notes = note;

    const { error: updError } = await supabase.from("orders").update(update).eq("id", order.id);
    if (updError) {
      console.error("Error actualizando pedido:", updError);
      return new Response("Error DB", { status: 500 });
    }

    if (status === "approved" && !note) {
      const { data, error } = await supabase.rpc("reduce_stock_for_order", { p_order_id: order.id });
      if (error) console.error("Error al descontar stock:", error.message);
      else console.log("Stock:", JSON.stringify(data));
    }

    return new Response("OK", { status: 200 });
  } catch (err) {
    console.error(err);
    return new Response(String(err), { status: 500 });
  }
});
