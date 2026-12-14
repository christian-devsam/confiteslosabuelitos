import React, { useMemo, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Clock, Package, ChefHat, Truck, CheckCircle, XCircle, Search, Store, CreditCard, MessageCircle, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { AdminHeader } from "@/components/admin/AdminLayout";
import { CLP } from "@/lib/siteConfig";

export const STATUS_CONFIG = {
  pendiente:      { label: "Pendiente",      icon: Clock,       class: "bg-amber-100 text-amber-800" },
  confirmado:     { label: "Confirmado",     icon: Package,     class: "bg-sky-100 text-sky-800" },
  en_preparacion: { label: "En preparación", icon: ChefHat,     class: "bg-violet-100 text-violet-800" },
  en_camino:      { label: "En camino",      icon: Truck,       class: "bg-indigo-100 text-indigo-800" },
  entregado:      { label: "Entregado",      icon: CheckCircle, class: "bg-emerald-100 text-emerald-800" },
  cancelado:      { label: "Cancelado",      icon: XCircle,     class: "bg-red-100 text-red-800" },
};

// Al pasar a uno de estos estados se descuenta el stock (una sola vez por pedido)
const STOCK_STATUSES = ["confirmado", "en_preparacion", "en_camino", "entregado"];

const waLink = (phone, msg) => {
  const digits = (phone || "").replace(/\D/g, "");
  const full = digits.startsWith("56") ? digits : digits.length === 9 ? `56${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
};

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState("activos");
  const [search, setSearch] = useState("");

  const { data: orders = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
    refetchInterval: 60_000,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ order, status }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", order.id);
      if (error) throw error;
      if (STOCK_STATUSES.includes(status) && !order.stock_descontado) {
        const { data, error: stockError } = await supabase.rpc("reduce_stock_for_order", { p_order_id: order.id });
        if (stockError) throw stockError;
        return data;
      }
      return null;
    },
    onSuccess: (stock) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      if (stock && !stock.already_done) {
        const warnings = stock.warnings || [];
        toast({
          title: "Estado actualizado · stock descontado",
          description: warnings.length
            ? `Ojo, stock insuficiente en: ${warnings.map((w) => w.product).join(", ")}`
            : undefined,
          variant: warnings.length ? "destructive" : undefined,
        });
      } else {
        toast({ title: "Estado actualizado" });
      }
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const counts = useMemo(() => {
    const c = { activos: 0, todos: orders.length };
    for (const o of orders) {
      c[o.status] = (c[o.status] || 0) + 1;
      if (!["entregado", "cancelado"].includes(o.status)) c.activos++;
    }
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    let r = orders;
    if (filter === "activos") r = r.filter((o) => !["entregado", "cancelado"].includes(o.status));
    else if (filter !== "todos") r = r.filter((o) => o.status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(
        (o) =>
          o.customer_name?.toLowerCase().includes(q) ||
          o.customer_phone?.includes(q) ||
          o.id.startsWith(q) ||
          o.id.toUpperCase().startsWith(search.toUpperCase().replace("#", ""))
      );
    }
    return r;
  }, [orders, filter, search]);

  const tabs = [
    ["activos", "Activos"],
    ["pendiente", "Pendientes"],
    ["confirmado", "Confirmados"],
    ["en_preparacion", "En preparación"],
    ["en_camino", "En camino"],
    ["entregado", "Entregados"],
    ["cancelado", "Cancelados"],
    ["todos", "Todos"],
  ];

  return (
    <div>
      <AdminHeader title="Pedidos">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nombre, teléfono o #pedido"
            className="h-10 pl-9 pr-3 rounded-full border-2 border-foreground/15 bg-white font-body text-sm w-60 focus:outline-none focus:border-primary"
          />
        </div>
        <button onClick={() => refetch()} className="h-10 w-10 rounded-full border-2 border-foreground/15 flex items-center justify-center hover:bg-muted" aria-label="Actualizar">
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </AdminHeader>

      <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2 mb-6">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`shrink-0 px-4 h-9 rounded-full font-heading text-sm border-2 ${filter === key ? "bg-foreground text-background border-foreground" : "border-foreground/15 bg-white"}`}
          >
            {label} <span className="opacity-60">{counts[key] || 0}</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <div key={i} className="h-40 bg-muted rounded-3xl animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <p className="font-body text-muted-foreground text-center py-20">No hay pedidos en esta vista</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const st = STATUS_CONFIG[order.status] || STATUS_CONFIG.pendiente;
            const Icon = st.icon;
            const shortId = order.id.slice(0, 8).toUpperCase();
            return (
              <div key={order.id} className="bg-white rounded-3xl border-2 border-foreground/10 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">#{shortId}</span>
                    <h3 className="font-heading text-lg font-semibold">{order.customer_name}</h3>
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full px-2.5 py-1 ${st.class}`}>
                      <Icon className="w-3 h-3" /> {st.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs rounded-full px-2.5 py-1 bg-muted">
                      {order.payment_method === "mercadopago" ? <CreditCard className="w-3 h-3" /> : <MessageCircle className="w-3 h-3" />}
                      {order.payment_method === "mercadopago" ? `MercadoPago${order.mp_payment_status ? ` · ${order.mp_payment_status}` : " · sin pago"}` : "WhatsApp"}
                    </span>
                    {order.stock_descontado && <span className="text-[11px] text-muted-foreground">✓ stock descontado</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-body text-xs text-muted-foreground">
                      {format(new Date(order.created_at), "d MMM yyyy, HH:mm", { locale: es })}
                    </span>
                    <Select value={order.status} onValueChange={(status) => updateStatus.mutate({ order, status })}>
                      <SelectTrigger className="w-40 h-9 text-xs rounded-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5 font-body text-sm">
                  <div className="space-y-1.5">
                    <p className="text-muted-foreground">
                      Teléfono:{" "}
                      {order.customer_phone ? (
                        <a
                          href={waLink(order.customer_phone, `¡Hola ${order.customer_name}! Te escribimos de Confitería Los Abuelitos por tu pedido #${shortId} 🍬`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-foreground font-semibold underline decoration-[#25D366] decoration-2"
                        >
                          {order.customer_phone}
                        </a>
                      ) : "—"}
                    </p>
                    {order.customer_email && <p className="text-muted-foreground">Email: <span className="text-foreground">{order.customer_email}</span></p>}
                    <p className="text-muted-foreground flex items-center gap-1.5">
                      {order.delivery_method === "retiro_local" ? <Store className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                      <span className="text-foreground">{order.delivery_method === "retiro_local" ? "Retiro en tienda" : "Despacho a domicilio"}</span>
                    </p>
                    {order.customer_address && <p className="text-muted-foreground">Dirección: <span className="text-foreground">{order.customer_address}</span></p>}
                    {order.notes && <p className="bg-secondary/30 rounded-xl px-3 py-2">📝 {order.notes}</p>}
                  </div>
                  <div className="bg-muted/50 rounded-2xl p-4">
                    {order.items?.map((item, i) => (
                      <div key={i} className="flex justify-between gap-2">
                        <span>{item.product_name} <span className="text-muted-foreground">x{item.quantity}</span></span>
                        <span>{CLP(item.price * item.quantity)}</span>
                      </div>
                    ))}
                    <div className="border-t mt-2 pt-2 space-y-0.5 text-muted-foreground">
                      {Number(order.shipping_cost) > 0 && <div className="flex justify-between"><span>Envío</span><span>{CLP(order.shipping_cost)}</span></div>}
                      {Number(order.discount_amount) > 0 && (
                        <div className="flex justify-between text-emerald-700"><span>Cupón {order.discount_code}</span><span>-{CLP(order.discount_amount)}</span></div>
                      )}
                    </div>
                    <div className="flex justify-between font-heading text-lg font-bold mt-1">
                      <span>Total</span>
                      <span className="text-primary">{CLP(order.total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
