import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format, startOfMonth, subDays } from "date-fns";
import { es } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { AlertTriangle, ArrowRight, Clock, DollarSign, Package, ShoppingBag } from "lucide-react";
import { supabase } from "@/api/supabaseClient";
import { AdminHeader } from "@/components/admin/AdminLayout";
import { STATUS_CONFIG } from "./AdminOrders";
import { CLP } from "@/lib/siteConfig";

const PAID = ["confirmado", "en_preparacion", "en_camino", "entregado"];

function Stat({ icon: Icon, label, value, hint, color }) {
  return (
    <div className="bg-white rounded-3xl p-5 border-2 border-foreground/10">
      <div className="flex items-center gap-3 mb-3">
        <span className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${color}22`, color }}>
          <Icon className="w-5 h-5" />
        </span>
        <span className="font-body text-sm text-muted-foreground">{label}</span>
      </div>
      <p className="font-heading text-3xl font-bold">{value}</p>
      {hint && <p className="font-body text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const since = subDays(new Date(), 30).toISOString();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-dashboard-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, created_at, customer_name, total, status, payment_method, delivery_method")
        .gte("created_at", since)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const monthStart = startOfMonth(new Date());
  const monthOrders = orders.filter((o) => new Date(o.created_at) >= monthStart);
  const monthSales = monthOrders.filter((o) => PAID.includes(o.status)).reduce((s, o) => s + Number(o.total), 0);
  const pending = orders.filter((o) => o.status === "pendiente");
  const lowStock = products.filter((p) => p.active && p.stock <= 5).sort((a, b) => a.stock - b.stock);

  const days = [...Array(14)].map((_, i) => {
    const d = subDays(new Date(), 13 - i);
    const key = format(d, "yyyy-MM-dd");
    const total = orders
      .filter((o) => PAID.includes(o.status) && format(new Date(o.created_at), "yyyy-MM-dd") === key)
      .reduce((s, o) => s + Number(o.total), 0);
    return { dia: format(d, "d MMM", { locale: es }), total };
  });

  return (
    <div>
      <AdminHeader title="¡Hola! Así va la confitería 🍬" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Stat icon={DollarSign} label="Ventas del mes" value={CLP(monthSales)} hint="Pedidos confirmados o entregados" color="#f43f7a" />
        <Stat icon={ShoppingBag} label="Pedidos del mes" value={monthOrders.length} color="#0ea5e9" />
        <Stat icon={Clock} label="Pendientes" value={pending.length} hint="Por confirmar" color="#f59e0b" />
        <Stat icon={Package} label="Productos activos" value={products.filter((p) => p.active).length} hint={`${products.length} en total`} color="#22c55e" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-5 border-2 border-foreground/10">
          <h2 className="font-heading text-lg font-semibold mb-4">Ventas últimos 14 días</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} width={48} />
                <Tooltip formatter={(v) => [CLP(v), "Ventas"]} />
                <Bar dataKey="total" fill="#f43f7a" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border-2 border-foreground/10">
          <h2 className="font-heading text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" /> Stock bajo
          </h2>
          {lowStock.length === 0 ? (
            <p className="font-body text-sm text-muted-foreground">Todo con buen stock 👌</p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {lowStock.slice(0, 12).map((p) => (
                <li key={p.id} className="flex justify-between font-body text-sm">
                  <span className="truncate mr-2">{p.name}</span>
                  <span className={`font-bold ${p.stock === 0 ? "text-destructive" : "text-amber-600"}`}>
                    {p.stock === 0 ? "Agotado" : p.stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/productos" className="inline-flex items-center gap-1 mt-4 font-heading text-sm text-primary">
            Gestionar productos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 border-2 border-foreground/10 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-lg font-semibold">Últimos pedidos</h2>
          <Link to="/admin/pedidos" className="font-heading text-sm text-primary flex items-center gap-1">
            Ver todos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {isLoading ? (
          <div className="h-24 bg-muted rounded-2xl animate-pulse" />
        ) : orders.length === 0 ? (
          <p className="font-body text-sm text-muted-foreground py-6 text-center">Aún no hay pedidos. ¡Ya llegarán! 🍭</p>
        ) : (
          <div className="divide-y">
            {orders.slice(0, 8).map((o) => {
              const st = STATUS_CONFIG[o.status] || STATUS_CONFIG.pendiente;
              return (
                <div key={o.id} className="flex flex-wrap items-center gap-3 py-3 font-body text-sm">
                  <span className="font-mono text-xs text-muted-foreground w-20">#{o.id.slice(0, 8).toUpperCase()}</span>
                  <span className="font-semibold flex-1 min-w-[120px]">{o.customer_name}</span>
                  <span className="text-muted-foreground text-xs">{format(new Date(o.created_at), "d MMM HH:mm", { locale: es })}</span>
                  <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 ${st.class}`}>{st.label}</span>
                  <span className="font-heading font-semibold w-24 text-right">{CLP(o.total)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
