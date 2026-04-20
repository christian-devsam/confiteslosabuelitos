import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { motion } from "framer-motion";
import { Package, Clock, Truck, CheckCircle, XCircle, LogIn, Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { es } from "date-fns/locale";

const STATUS_CONFIG = {
  pendiente: { label: "Pendiente", icon: Clock, class: "bg-yellow-100 text-yellow-800" },
  confirmado: { label: "Confirmado", icon: Package, class: "bg-blue-100 text-blue-800" },
  en_camino: { label: "En camino", icon: Truck, class: "bg-purple-100 text-purple-800" },
  entregado: { label: "Entregado", icon: CheckCircle, class: "bg-green-100 text-green-800" },
  cancelado: { label: "Cancelado", icon: XCircle, class: "bg-red-100 text-red-800" },
};

function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError("Credenciales incorrectas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-6 py-24">
      <div className="text-center mb-8">
        <LogIn className="w-10 h-10 text-primary mx-auto mb-4" />
        <h1 className="font-heading text-2xl font-semibold">Acceso admin</h1>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label className="font-body text-sm">Email</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="font-body" />
        </div>
        <div className="space-y-2">
          <Label className="font-body text-sm">Contraseña</Label>
          <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="font-body" />
        </div>
        {error && <p className="text-sm text-destructive font-body">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-body">
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </form>
    </div>
  );
}

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoadingAuth, logout } = useAuth();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: isAuthenticated,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });

  if (isLoadingAuth) {
    return <div className="max-w-5xl mx-auto px-6 py-12"><div className="h-32 bg-muted rounded-lg animate-pulse" /></div>;
  }

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex items-center justify-between">
        <div>
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">Administración</span>
          <h1 className="font-heading text-4xl font-semibold tracking-tight">Pedidos</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/admin/productos">
            <Button variant="outline" className="font-body text-sm">
              <Leaf className="w-4 h-4 mr-2" />
              Productos
            </Button>
          </Link>
          <Button variant="outline" onClick={logout} className="font-body text-sm">
            Cerrar sesión
          </Button>
        </div>
      </motion.div>

      {orders.length === 0 ? (
        <p className="font-body text-muted-foreground text-center py-20">No hay pedidos aún</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusConf = STATUS_CONFIG[order.status] || STATUS_CONFIG.pendiente;
            const StatusIcon = statusConf.icon;
            return (
              <Card key={order.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CardTitle className="font-heading text-base">{order.customer_name}</CardTitle>
                      <Badge className={statusConf.class}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusConf.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-muted-foreground">
                        {order.created_at && format(new Date(order.created_at), "d MMM yyyy, HH:mm", { locale: es })}
                      </span>
                      <Select
                        value={order.status}
                        onValueChange={(status) => updateStatus.mutate({ id: order.id, status })}
                      >
                        <SelectTrigger className="w-36 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pendiente">Pendiente</SelectItem>
                          <SelectItem value="confirmado">Confirmado</SelectItem>
                          <SelectItem value="en_camino">En camino</SelectItem>
                          <SelectItem value="entregado">Entregado</SelectItem>
                          <SelectItem value="cancelado">Cancelado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-body">
                    <div className="space-y-1">
                      <p className="text-muted-foreground">Teléfono: <span className="text-foreground">{order.customer_phone}</span></p>
                      {order.customer_email && <p className="text-muted-foreground">Email: <span className="text-foreground">{order.customer_email}</span></p>}
                      <p className="text-muted-foreground">Entrega: <span className="text-foreground">{order.delivery_method === "retiro_local" ? "Retiro en tienda" : "Despacho"}</span></p>
                      {order.customer_address && <p className="text-muted-foreground">Dirección: <span className="text-foreground">{order.customer_address}</span></p>}
                      {order.notes && <p className="text-muted-foreground">Notas: <span className="text-foreground">{order.notes}</span></p>}
                    </div>
                    <div>
                      <p className="text-muted-foreground mb-2">Productos:</p>
                      <div className="space-y-1">
                        {order.items?.map((item, i) => (
                          <div key={i} className="flex justify-between">
                            <span>{item.product_name} x{item.quantity}</span>
                            <span className="font-mono">${(item.price * item.quantity).toLocaleString("es-CL")}</span>
                          </div>
                        ))}
                      </div>
                      <div className="border-t mt-2 pt-2 flex justify-between font-semibold">
                        <span>Total</span>
                        <span className="text-primary font-mono">${order.total?.toLocaleString("es-CL")}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
