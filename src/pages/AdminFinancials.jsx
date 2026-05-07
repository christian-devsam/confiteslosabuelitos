import React, { useState, useMemo } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { motion } from "framer-motion";
import { format, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import {
  Car, DollarSign, Leaf, TrendingUp, LogIn, Plus, Trash2,
  ChevronRight, Package, Tag, Fuel, Utensils, AlertTriangle,
  BarChart2, ArrowRight, Settings,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, ReferenceLine,
} from "recharts";

// ──────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────
const CLP = (n) => `$${Number(n ?? 0).toLocaleString("es-CL")}`;
const mesActual = () => format(startOfMonth(new Date()), "yyyy-MM-dd");
const mesPretty = (d) => format(new Date(d + "-02"), "MMMM yyyy", { locale: es });
// Primer día del mes siguiente: evita usar día 31 en meses de 28/29/30 días
const primerDiaSigMes = (mes) => {
  const d = new Date(mes + "-01T12:00:00");
  d.setMonth(d.getMonth() + 1);
  return format(d, "yyyy-MM-dd");
};

const CATEGORIAS_FIJOS = [
  { value: "arriendo", label: "Arriendo" },
  { value: "agua",     label: "Agua" },
  { value: "luz",      label: "Luz" },
  { value: "internet", label: "Internet" },
  { value: "marketing",label: "Marketing" },
  { value: "mano_obra",label: "Mano de obra" },
  { value: "otro",     label: "Otro" },
];

const CATEGORIAS_GASTO = [
  { value: "comida",     label: "Comida", icon: Utensils },
  { value: "peaje",      label: "Peaje adicional", icon: Tag },
  { value: "imprevisto", label: "Imprevisto", icon: AlertTriangle },
  { value: "otro",       label: "Otro", icon: Package },
];

// ──────────────────────────────────────────────────────────
// LoginForm (mismo patrón que el resto de páginas admin)
// ──────────────────────────────────────────────────────────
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
    } catch {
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
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label className="font-body text-sm">Contraseña</Label>
          <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="text-sm text-destructive font-body">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-body">
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </form>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Gestor de vehículos (inline dentro del tab Viajes)
// ──────────────────────────────────────────────────────────
function GestorVehiculos({ vehiculos, onCreated }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nombre: "", patente: "", consumo_lt_por_100km: "8.5" });

  const crear = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("vehiculos").insert({
        nombre: form.nombre,
        patente: form.patente || null,
        consumo_lt_por_100km: parseFloat(form.consumo_lt_por_100km) || 8.5,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehiculos"] });
      setForm({ nombre: "", patente: "", consumo_lt_por_100km: "8.5" });
      onCreated?.();
    },
  });

  const eliminar = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("vehiculos").update({ activo: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehiculos"] }),
  });

  return (
    <div className="rounded-xl border border-dashed border-green-300 bg-green-50/50 p-4">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 w-full text-left font-body text-sm text-green-800 font-medium"
      >
        <Settings className="w-4 h-4" />
        Mis vehículos ({vehiculos.length})
        <span className="ml-auto text-xs text-muted-foreground">{open ? "▲ cerrar" : "▼ ver"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-3">
          {/* Lista de vehículos existentes */}
          {vehiculos.length === 0 ? (
            <p className="text-xs text-muted-foreground font-body text-center py-2">Sin vehículos. Agrega uno abajo.</p>
          ) : (
            <div className="space-y-2">
              {vehiculos.map((v) => (
                <div key={v.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border text-sm font-body">
                  <div>
                    <span className="font-medium">{v.nombre}</span>
                    {v.patente && <span className="ml-2 text-xs text-muted-foreground">{v.patente}</span>}
                    <span className="ml-2 text-xs text-muted-foreground">{v.consumo_lt_por_100km} lt/100km</span>
                  </div>
                  <button onClick={() => eliminar.mutate(v.id)} className="text-muted-foreground hover:text-destructive transition-colors ml-3">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Formulario nuevo vehículo */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t">
            <div className="space-y-1 col-span-3 sm:col-span-1">
              <Label className="font-body text-xs">Nombre</Label>
              <Input placeholder="ej: Suzuki Swift" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="font-body text-xs">Patente (opcional)</Label>
              <Input placeholder="ABCD12" value={form.patente} onChange={(e) => setForm({ ...form, patente: e.target.value })} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="font-body text-xs">Consumo (lt/100km)</Label>
              <Input type="number" step="0.1" value={form.consumo_lt_por_100km} onChange={(e) => setForm({ ...form, consumo_lt_por_100km: e.target.value })} className="h-8 text-sm" />
            </div>
          </div>
          <Button
            onClick={() => crear.mutate()}
            disabled={!form.nombre || crear.isPending}
            size="sm"
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-body text-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            {crear.isPending ? "Guardando..." : "Agregar vehículo"}
          </Button>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// TAB 1 — Viajes
// ──────────────────────────────────────────────────────────
function TabViajes() {
  const qc = useQueryClient();
  const [openNuevo, setOpenNuevo] = useState(false);
  const [openGasto, setOpenGasto] = useState(null); // viaje_id o null
  const [mes, setMes] = useState(mesActual().slice(0, 7));

  // Formulario nuevo viaje
  const [form, setForm] = useState({
    fecha: format(new Date(), "yyyy-MM-dd"),
    vehiculo_id: "",
    ruta_id: "",
    es_ida_y_vuelta: true,
    precio_bencina_litro: "",
    litros_cargados: "",
    proposito: "",
    notas: "",
  });

  // Formulario gasto adicional
  const [gastoForm, setGastoForm] = useState({ categoria: "comida", descripcion: "", monto: "" });

  const { data: vehiculos = [] } = useQuery({
    queryKey: ["vehiculos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehiculos").select("*").eq("activo", true);
      if (error) throw error;
      return data;
    },
  });

  const { data: rutas = [] } = useQuery({
    queryKey: ["rutas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("rutas").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: viajes = [], isLoading } = useQuery({
    queryKey: ["viajes", mes],
    queryFn: async () => {
      const desde = `${mes}-01`;
      const hasta = primerDiaSigMes(mes);
      const { data, error } = await supabase
        .from("viajes")
        .select(`*, vehiculo:vehiculos(nombre, consumo_lt_por_100km), ruta:rutas(nombre, distancia_km, costo_peaje), gastos:gastos_viaje(id, categoria, descripcion, monto)`)
        .gte("fecha", desde)
        .lt("fecha", hasta)
        .order("fecha", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const rutaSeleccionada = rutas.find((r) => r.id === form.ruta_id);
  const vehiculoSeleccionado = vehiculos.find((v) => v.id === form.vehiculo_id);

  // Cálculo en vivo del costo estimado de bencina
  const estimacion = useMemo(() => {
    if (!rutaSeleccionada || !vehiculoSeleccionado || !form.precio_bencina_litro) return null;
    const distancia = form.es_ida_y_vuelta ? rutaSeleccionada.distancia_km * 2 : rutaSeleccionada.distancia_km;
    const litros = form.litros_cargados
      ? parseFloat(form.litros_cargados)
      : (distancia * vehiculoSeleccionado.consumo_lt_por_100km) / 100;
    const costoBencina = litros * parseFloat(form.precio_bencina_litro);
    const peaje = form.es_ida_y_vuelta
      ? (rutaSeleccionada.costo_peaje || 0) * 2
      : (rutaSeleccionada.costo_peaje || 0);
    return { litros: litros.toFixed(2), costoBencina: Math.round(costoBencina), peaje, total: Math.round(costoBencina + peaje) };
  }, [form, rutaSeleccionada, vehiculoSeleccionado]);

  const crearViaje = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("viajes").insert({
        fecha: form.fecha,
        vehiculo_id: form.vehiculo_id || null,
        ruta_id: form.ruta_id || null,
        es_ida_y_vuelta: form.es_ida_y_vuelta,
        precio_bencina_litro: parseFloat(form.precio_bencina_litro) || null,
        litros_cargados: form.litros_cargados ? parseFloat(form.litros_cargados) : null,
        proposito: form.proposito || null,
        notas: form.notas || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["viajes"] });
      setOpenNuevo(false);
      setForm({ fecha: format(new Date(), "yyyy-MM-dd"), vehiculo_id: "", ruta_id: "", es_ida_y_vuelta: true, precio_bencina_litro: "", litros_cargados: "", proposito: "", notas: "" });
    },
  });

  const agregarGasto = useMutation({
    mutationFn: async (viaje_id) => {
      const { error } = await supabase.from("gastos_viaje").insert({
        viaje_id,
        categoria: gastoForm.categoria,
        descripcion: gastoForm.descripcion || null,
        monto: parseFloat(gastoForm.monto),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["viajes"] });
      setOpenGasto(null);
      setGastoForm({ categoria: "comida", descripcion: "", monto: "" });
    },
  });

  const eliminarViaje = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("viajes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["viajes"] }),
  });

  // Totales del mes
  const totalMes = viajes.reduce((acc, v) => {
    const ruta = v.ruta;
    const vh = v.vehiculo;
    if (!ruta || !vh) return acc;
    const distancia = v.es_ida_y_vuelta ? ruta.distancia_km * 2 : ruta.distancia_km;
    const litros = v.litros_cargados ?? (distancia * vh.consumo_lt_por_100km) / 100;
    const bencina = litros * (v.precio_bencina_litro ?? 0);
    const peaje = v.es_ida_y_vuelta ? (ruta.costo_peaje ?? 0) * 2 : (ruta.costo_peaje ?? 0);
    const extras = (v.gastos ?? []).reduce((s, g) => s + g.monto, 0);
    return acc + bencina + peaje + extras;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Gestor de vehículos */}
      <GestorVehiculos vehiculos={vehiculos} onCreated={() => setOpenNuevo(true)} />

      {/* Header del tab */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-body text-sm text-muted-foreground">Total del mes: <span className="text-green-700 font-semibold">{CLP(Math.round(totalMes))}</span></p>
        </div>
        <div className="flex gap-2">
          <Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="w-40 font-body text-sm" />
          <Dialog open={openNuevo} onOpenChange={setOpenNuevo}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm">
                <Plus className="w-4 h-4 mr-1" /> Nuevo viaje
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-heading">Registrar viaje</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Fecha</Label>
                    <Input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Precio bencina ($/lt)</Label>
                    <Input type="number" placeholder="ej: 1320" value={form.precio_bencina_litro} onChange={(e) => setForm({ ...form, precio_bencina_litro: e.target.value })} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Vehículo</Label>
                    <Select value={form.vehiculo_id} onValueChange={(v) => setForm({ ...form, vehiculo_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {vehiculos.map((v) => <SelectItem key={v.id} value={v.id}>{v.nombre}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Ruta</Label>
                    <Select value={form.ruta_id} onValueChange={(v) => setForm({ ...form, ruta_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {rutas.map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input type="checkbox" id="idayvuelta" checked={form.es_ida_y_vuelta} onChange={(e) => setForm({ ...form, es_ida_y_vuelta: e.target.checked })} className="accent-green-600" />
                  <Label htmlFor="idayvuelta" className="font-body text-sm cursor-pointer">Ida y vuelta</Label>
                </div>

                <div className="space-y-1">
                  <Label className="font-body text-xs">Litros cargados (opcional — si difiere del estimado)</Label>
                  <Input type="number" placeholder="ej: 35" value={form.litros_cargados} onChange={(e) => setForm({ ...form, litros_cargados: e.target.value })} />
                </div>

                <div className="space-y-1">
                  <Label className="font-body text-xs">Propósito del viaje</Label>
                  <Input placeholder="ej: compra lote cactus en Hijuelas" value={form.proposito} onChange={(e) => setForm({ ...form, proposito: e.target.value })} />
                </div>

                {/* Estimación en vivo */}
                {estimacion && (
                  <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm font-body space-y-1">
                    <p className="font-semibold text-green-800 flex items-center gap-1"><Fuel className="w-4 h-4" /> Estimación de costos</p>
                    <div className="grid grid-cols-3 gap-2 text-center mt-2">
                      <div className="bg-white rounded p-2 border"><p className="text-xs text-muted-foreground">Litros</p><p className="font-semibold">{estimacion.litros} lt</p></div>
                      <div className="bg-white rounded p-2 border"><p className="text-xs text-muted-foreground">Bencina</p><p className="font-semibold">{CLP(estimacion.costoBencina)}</p></div>
                      <div className="bg-white rounded p-2 border"><p className="text-xs text-muted-foreground">Peajes</p><p className="font-semibold">{CLP(estimacion.peaje)}</p></div>
                    </div>
                    <p className="text-right font-bold text-green-700 mt-1">Total: {CLP(estimacion.total)}</p>
                  </div>
                )}

                {crearViaje.isError && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm font-body flex gap-2 items-start">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-700">Error al guardar</p>
                      <p className="text-red-600 text-xs mt-0.5">{crearViaje.error?.message ?? "Verifica que la migración SQL fue ejecutada en Supabase."}</p>
                    </div>
                  </div>
                )}

                <Button onClick={() => crearViaje.mutate()} disabled={crearViaje.isPending || !form.fecha} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-body">
                  {crearViaje.isPending ? "Guardando..." : "Guardar viaje"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Lista de viajes */}
      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />)}</div>
      ) : viajes.length === 0 ? (
        <p className="text-center text-muted-foreground font-body py-16">Sin viajes registrados este mes</p>
      ) : (
        <div className="space-y-3">
          {viajes.map((v) => {
            const distancia = v.es_ida_y_vuelta ? (v.ruta?.distancia_km ?? 0) * 2 : (v.ruta?.distancia_km ?? 0);
            const litros = v.litros_cargados ?? (distancia * (v.vehiculo?.consumo_lt_por_100km ?? 0)) / 100;
            const bencina = Math.round(litros * (v.precio_bencina_litro ?? 0));
            const peaje = v.es_ida_y_vuelta ? (v.ruta?.costo_peaje ?? 0) * 2 : (v.ruta?.costo_peaje ?? 0);
            const extras = (v.gastos ?? []).reduce((s, g) => s + g.monto, 0);
            const totalViaje = bencina + peaje + extras;

            return (
              <Card key={v.id}>
                <CardContent className="pt-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-green-600" />
                        <span className="font-heading font-semibold">{v.ruta?.nombre ?? "Ruta sin especificar"}</span>
                        {v.es_ida_y_vuelta && <Badge variant="outline" className="text-xs">Ida y vuelta</Badge>}
                      </div>
                      <p className="font-body text-xs text-muted-foreground">
                        {v.fecha && format(new Date(v.fecha + "T12:00:00"), "d 'de' MMMM yyyy", { locale: es })}
                        {v.vehiculo && ` · ${v.vehiculo.nombre}`}
                        {v.proposito && ` · ${v.proposito}`}
                      </p>
                      <div className="flex flex-wrap gap-3 text-xs font-body mt-1">
                        <span className="text-muted-foreground">Bencina: <span className="text-foreground font-medium">{CLP(bencina)}</span></span>
                        <span className="text-muted-foreground">Peajes: <span className="text-foreground font-medium">{CLP(peaje)}</span></span>
                        {extras > 0 && <span className="text-muted-foreground">Extras: <span className="text-foreground font-medium">{CLP(extras)}</span></span>}
                      </div>
                      {/* Gastos adicionales */}
                      {(v.gastos ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {v.gastos.map((g) => (
                            <Badge key={g.id} variant="secondary" className="text-xs">
                              {g.descripcion || g.categoria}: {CLP(g.monto)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-green-700">{CLP(totalViaje)}</span>
                      {/* Agregar gasto */}
                      <Dialog open={openGasto === v.id} onOpenChange={(o) => setOpenGasto(o ? v.id : null)}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="text-xs font-body">
                            <Plus className="w-3 h-3 mr-1" /> Gasto
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-sm">
                          <DialogHeader><DialogTitle className="font-heading">Agregar gasto</DialogTitle></DialogHeader>
                          <div className="space-y-3 pt-2">
                            <div className="space-y-1">
                              <Label className="font-body text-xs">Categoría</Label>
                              <Select value={gastoForm.categoria} onValueChange={(val) => setGastoForm({ ...gastoForm, categoria: val })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  {CATEGORIAS_GASTO.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="font-body text-xs">Descripción (opcional)</Label>
                              <Input placeholder="ej: almuerzo en ruta" value={gastoForm.descripcion} onChange={(e) => setGastoForm({ ...gastoForm, descripcion: e.target.value })} />
                            </div>
                            <div className="space-y-1">
                              <Label className="font-body text-xs">Monto ($)</Label>
                              <Input type="number" placeholder="ej: 5000" value={gastoForm.monto} onChange={(e) => setGastoForm({ ...gastoForm, monto: e.target.value })} />
                            </div>
                            <Button onClick={() => agregarGasto.mutate(v.id)} disabled={!gastoForm.monto || agregarGasto.isPending} className="w-full bg-primary text-primary-foreground font-body">
                              {agregarGasto.isPending ? "Guardando..." : "Agregar"}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => eliminarViaje.mutate(v.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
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

// ──────────────────────────────────────────────────────────
// TAB 2 — Costos Fijos
// ──────────────────────────────────────────────────────────
function TabCostosFijos() {
  const qc = useQueryClient();
  const [mes, setMes] = useState(mesActual().slice(0, 7));
  const [openNuevo, setOpenNuevo] = useState(false);
  const [form, setForm] = useState({ categoria: "arriendo", descripcion: "", monto: "" });

  const { data: costos = [], isLoading } = useQuery({
    queryKey: ["costos_fijos", mes],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("costos_fijos")
        .select("*")
        .gte("mes", `${mes}-01`)
        .lt("mes", primerDiaSigMes(mes))
        .order("categoria");
      if (error) throw error;
      return data;
    },
  });

  const total = costos.reduce((s, c) => s + c.monto, 0);

  const crear = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("costos_fijos").insert({
        mes: `${mes}-01`,
        categoria: form.categoria,
        descripcion: form.descripcion || null,
        monto: parseFloat(form.monto),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["costos_fijos"] });
      qc.invalidateQueries({ queryKey: ["liquidez"] });
      setOpenNuevo(false);
      setForm({ categoria: "arriendo", descripcion: "", monto: "" });
    },
  });

  const eliminar = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("costos_fijos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["costos_fijos"] });
      qc.invalidateQueries({ queryKey: ["liquidez"] });
    },
  });

  const porCategoria = costos.reduce((acc, c) => {
    acc[c.categoria] = (acc[c.categoria] ?? 0) + c.monto;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-sm text-muted-foreground">
          Total mes: <span className="text-green-700 font-semibold">{CLP(total)}</span>
          {costos.length > 0 && <span className="ml-3 text-xs">· {costos.length} ítem(s)</span>}
        </p>
        <div className="flex gap-2">
          <Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="w-40 font-body text-sm" />
          <Dialog open={openNuevo} onOpenChange={setOpenNuevo}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm">
                <Plus className="w-4 h-4 mr-1" /> Agregar costo
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle className="font-heading">Nuevo costo fijo — {mesPretty(mes)}</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <Label className="font-body text-xs">Categoría</Label>
                  <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIAS_FIJOS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="font-body text-xs">Descripción (opcional)</Label>
                  <Input placeholder="ej: arriendo local Puente Alto" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="font-body text-xs">Monto ($)</Label>
                  <Input type="number" placeholder="ej: 250000" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} />
                </div>
                {crear.isError && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm font-body flex gap-2 items-start">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-700">Error al guardar</p>
                      <p className="text-red-600 text-xs mt-0.5">{crear.error?.message ?? "Verifica que la migración SQL fue ejecutada en Supabase."}</p>
                    </div>
                  </div>
                )}

                <Button onClick={() => crear.mutate()} disabled={!form.monto || crear.isPending} className="w-full bg-primary text-primary-foreground font-body">
                  {crear.isPending ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Gráfico de torta por categoría */}
      {costos.length > 0 && (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={Object.entries(porCategoria).map(([k, v]) => ({ nombre: k, monto: v }))} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} className="font-body text-xs" />
              <YAxis type="category" dataKey="nombre" width={90} className="font-body text-xs" />
              <Tooltip formatter={(v) => CLP(v)} />
              <Bar dataKey="monto" fill="#16a34a" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-muted rounded animate-pulse" />)}</div>
      ) : costos.length === 0 ? (
        <p className="text-center text-muted-foreground font-body py-12">Sin costos fijos registrados este mes</p>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm font-body">
            <thead className="bg-green-50">
              <tr>
                <th className="text-left p-3">Categoría</th>
                <th className="text-left p-3">Descripción</th>
                <th className="text-right p-3">Monto</th>
                <th className="p-3 w-10" />
              </tr>
            </thead>
            <tbody>
              {costos.map((c) => (
                <tr key={c.id} className="border-t hover:bg-muted/30">
                  <td className="p-3 capitalize">{c.categoria.replace("_", " ")}</td>
                  <td className="p-3 text-muted-foreground">{c.descripcion ?? "—"}</td>
                  <td className="p-3 text-right font-mono font-medium">{CLP(c.monto)}</td>
                  <td className="p-3">
                    <button onClick={() => eliminar.mutate(c.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="border-t bg-green-50 font-semibold">
                <td className="p-3" colSpan={2}>Total</td>
                <td className="p-3 text-right font-mono text-green-700">{CLP(total)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// TAB 3 — Costos por Planta
// ──────────────────────────────────────────────────────────
function TabCostosPlanta() {
  const qc = useQueryClient();
  const [mes, setMes] = useState(mesActual().slice(0, 7));
  const [openNuevo, setOpenNuevo] = useState(false);
  const [form, setForm] = useState({
    product_id: "", costo_adquisicion: "", costo_maceta: "", costo_tierra: "",
    costo_fertilizante: "", costo_mano_obra_directo: "", merma_porcentaje: "5", notas: "",
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, price").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: costos = [], isLoading } = useQuery({
    queryKey: ["plant_costs", mes],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("plant_costs")
        .select("*, producto:products(name, price)")
        .gte("mes", `${mes}-01`)
        .lt("mes", primerDiaSigMes(mes))
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const guardar = useMutation({
    mutationFn: async () => {
      const payload = {
        product_id: form.product_id,
        mes: `${mes}-01`,
        costo_adquisicion:       parseFloat(form.costo_adquisicion) || 0,
        costo_maceta:            parseFloat(form.costo_maceta) || 0,
        costo_tierra:            parseFloat(form.costo_tierra) || 0,
        costo_fertilizante:      parseFloat(form.costo_fertilizante) || 0,
        costo_mano_obra_directo: parseFloat(form.costo_mano_obra_directo) || 0,
        merma_porcentaje:        parseFloat(form.merma_porcentaje) || 5,
        notas: form.notas || null,
      };
      // Intentar insert; si ya existe el par (product_id, mes) hacer update
      const { error: insertError } = await supabase.from("plant_costs").insert(payload);
      if (insertError) {
        // Código 23505 = unique_violation → actualizar el registro existente
        if (insertError.code === "23505") {
          const { error: updateError } = await supabase
            .from("plant_costs")
            .update(payload)
            .eq("product_id", payload.product_id)
            .eq("mes", payload.mes);
          if (updateError) throw updateError;
        } else {
          throw insertError;
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plant_costs"] });
      qc.invalidateQueries({ queryKey: ["liquidez"] });
      setOpenNuevo(false);
      setForm({ product_id: "", costo_adquisicion: "", costo_maceta: "", costo_tierra: "", costo_fertilizante: "", costo_mano_obra_directo: "", merma_porcentaje: "5", notas: "" });
    },
  });

  const eliminar = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("plant_costs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plant_costs"] });
      qc.invalidateQueries({ queryKey: ["liquidez"] });
    },
  });

  // CL directo (sin costos indirectos) para preview
  const clDirecto = useMemo(() => {
    const adq = parseFloat(form.costo_adquisicion) || 0;
    const merma = parseFloat(form.merma_porcentaje) || 0;
    const insumos = (parseFloat(form.costo_maceta) || 0) + (parseFloat(form.costo_tierra) || 0) + (parseFloat(form.costo_fertilizante) || 0);
    const mo = parseFloat(form.costo_mano_obra_directo) || 0;
    return Math.round((adq / (1 - merma / 100)) + insumos + mo);
  }, [form]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-sm text-muted-foreground">{costos.length} planta(s) con costos en {mesPretty(mes)}</p>
        <div className="flex gap-2">
          <Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="w-40 font-body text-sm" />
          <Dialog open={openNuevo} onOpenChange={setOpenNuevo}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm">
                <Plus className="w-4 h-4 mr-1" /> Agregar planta
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle className="font-heading">Costo de planta — {mesPretty(mes)}</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <Label className="font-body text-xs">Planta</Label>
                  <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar producto" /></SelectTrigger>
                    <SelectContent>
                      {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Costo adquisición ($)</Label>
                    <Input type="number" placeholder="ej: 800" value={form.costo_adquisicion} onChange={(e) => setForm({ ...form, costo_adquisicion: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Merma estimada (%)</Label>
                    <Input type="number" min="0" max="99" placeholder="5" value={form.merma_porcentaje} onChange={(e) => setForm({ ...form, merma_porcentaje: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Maceta ($)</Label>
                    <Input type="number" placeholder="0" value={form.costo_maceta} onChange={(e) => setForm({ ...form, costo_maceta: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Tierra ($)</Label>
                    <Input type="number" placeholder="0" value={form.costo_tierra} onChange={(e) => setForm({ ...form, costo_tierra: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Fertilizante ($)</Label>
                    <Input type="number" placeholder="0" value={form.costo_fertilizante} onChange={(e) => setForm({ ...form, costo_fertilizante: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-body text-xs">Mano de obra directa ($)</Label>
                    <Input type="number" placeholder="0" value={form.costo_mano_obra_directo} onChange={(e) => setForm({ ...form, costo_mano_obra_directo: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="font-body text-xs">Notas</Label>
                  <Input placeholder="ej: compra en vivero Don Pedro, lote mayo" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
                </div>

                {form.costo_adquisicion && (
                  <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm font-body">
                    <p className="text-xs text-muted-foreground">Costo directo estimado (sin indirectos)</p>
                    <p className="font-bold text-green-700 text-lg">{CLP(clDirecto)}</p>
                  </div>
                )}

                {guardar.isError && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm font-body flex gap-2 items-start">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-700">Error al guardar</p>
                      <p className="text-red-600 text-xs mt-0.5">{guardar.error?.message ?? "Error desconocido. Verifica que la migración SQL fue ejecutada en Supabase."}</p>
                    </div>
                  </div>
                )}

                <Button onClick={() => guardar.mutate()} disabled={!form.product_id || guardar.isPending} className="w-full bg-primary text-primary-foreground font-body">
                  {guardar.isPending ? "Guardando..." : "Guardar costos"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded animate-pulse" />)}</div>
      ) : costos.length === 0 ? (
        <p className="text-center text-muted-foreground font-body py-12">Sin costos de plantas registrados este mes</p>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm font-body">
            <thead className="bg-green-50">
              <tr>
                <th className="text-left p-3">Planta</th>
                <th className="text-right p-3">Adquisición</th>
                <th className="text-right p-3">Insumos</th>
                <th className="text-right p-3">M.O.</th>
                <th className="text-right p-3">Merma</th>
                <th className="text-right p-3">Total directo</th>
                <th className="p-3 w-10" />
              </tr>
            </thead>
            <tbody>
              {costos.map((c) => {
                const insumos = c.costo_maceta + c.costo_tierra + c.costo_fertilizante;
                const adqAjustada = c.costo_adquisicion / (1 - c.merma_porcentaje / 100);
                const totalDirecto = Math.round(adqAjustada + insumos + c.costo_mano_obra_directo);
                return (
                  <tr key={c.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-medium">{c.producto?.name}</td>
                    <td className="p-3 text-right font-mono">{CLP(c.costo_adquisicion)}</td>
                    <td className="p-3 text-right font-mono">{CLP(insumos)}</td>
                    <td className="p-3 text-right font-mono">{CLP(c.costo_mano_obra_directo)}</td>
                    <td className="p-3 text-right text-muted-foreground">{c.merma_porcentaje}%</td>
                    <td className="p-3 text-right font-mono font-semibold text-green-700">{CLP(totalDirecto)}</td>
                    <td className="p-3">
                      <button onClick={() => eliminar.mutate(c.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// TAB 4 — Liquidez
// ──────────────────────────────────────────────────────────
function TabLiquidez() {
  const [mes, setMes] = useState(mesActual().slice(0, 7));

  const { data: liquidez = [], isLoading } = useQuery({
    queryKey: ["liquidez", mes],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_costo_liquidez")
        .select("*")
        .gte("mes", `${mes}-01`)
        .lt("mes", primerDiaSigMes(mes));
      if (error) throw error;
      return data;
    },
  });

  const chartData = liquidez
    .filter((r) => r.costo_liquidez_total > 0)
    .map((r) => ({
      nombre: r.producto_nombre?.length > 14 ? r.producto_nombre.slice(0, 14) + "…" : r.producto_nombre,
      cl: Number(r.costo_liquidez_total),
      precio: Number(r.precio_venta ?? 0),
      sugerido: Number(r.precio_sugerido_40pct ?? 0),
    }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="font-body text-sm text-muted-foreground">
          {liquidez.length} planta(s) con costo de liquidez calculado
        </p>
        <Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="w-40 font-body text-sm" />
      </div>

      {/* Gráfico CL vs Precio */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-base">Costo de Liquidez vs Precio de Venta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(v, name) => [CLP(v), name === "cl" ? "Costo Liquidez" : name === "precio" ? "Precio actual" : "Sugerido +40%"]}
                  />
                  <Bar dataKey="cl" name="cl" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="precio" name="precio" fill="#86efac" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sugerido" name="sugerido" fill="#bbf7d0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-4 justify-center text-xs font-body text-muted-foreground mt-2">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-600 inline-block" /> Costo Liquidez</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-300 inline-block" /> Precio actual</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 inline-block" /> Sugerido (+40%)</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabla detallada */}
      {isLoading ? (
        <div className="space-y-2">{[1,2,3,4].map(i => <div key={i} className="h-14 bg-muted rounded animate-pulse" />)}</div>
      ) : liquidez.length === 0 ? (
        <div className="text-center py-16 space-y-2">
          <p className="text-muted-foreground font-body">Sin datos de liquidez para este mes.</p>
          <p className="text-xs text-muted-foreground font-body">Ingresa costos de viaje, costos fijos y costos por planta en las otras pestañas.</p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <table className="w-full text-sm font-body min-w-[700px]">
            <thead className="bg-green-50">
              <tr>
                <th className="text-left p-3">Planta</th>
                <th className="text-right p-3">Adquisición</th>
                <th className="text-right p-3">Insumos</th>
                <th className="text-right p-3">Viaje</th>
                <th className="text-right p-3">Fijos</th>
                <th className="text-right p-3 font-bold">CL Total</th>
                <th className="text-right p-3">Precio actual</th>
                <th className="text-right p-3">Margen</th>
                <th className="text-right p-3">Sugerido +40%</th>
              </tr>
            </thead>
            <tbody>
              {liquidez.map((r) => {
                const margen = r.precio_venta && r.costo_liquidez_total
                  ? ((r.precio_venta - r.costo_liquidez_total) / r.precio_venta * 100).toFixed(1)
                  : null;
                const margenOk = margen !== null && parseFloat(margen) >= 20;
                const margenNeg = margen !== null && parseFloat(margen) < 0;
                return (
                  <tr key={r.product_id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-medium">{r.producto_nombre}</td>
                    <td className="p-3 text-right font-mono">{CLP(r.costo_adquisicion)}</td>
                    <td className="p-3 text-right font-mono">{CLP(r.costo_insumos)}</td>
                    <td className="p-3 text-right font-mono">{CLP(r.costo_viaje_asignado)}</td>
                    <td className="p-3 text-right font-mono">{CLP(r.costo_fijo_asignado)}</td>
                    <td className="p-3 text-right font-mono font-bold text-green-700">{CLP(r.costo_liquidez_total)}</td>
                    <td className="p-3 text-right font-mono">{CLP(r.precio_venta)}</td>
                    <td className={`p-3 text-right font-semibold ${margenNeg ? "text-red-600" : margenOk ? "text-green-600" : "text-yellow-600"}`}>
                      {margen !== null ? `${margen}%` : "—"}
                    </td>
                    <td className="p-3 text-right font-mono text-blue-700 font-medium">{CLP(r.precio_sugerido_40pct)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Alerta de plantas con margen negativo */}
      {liquidez.some((r) => r.precio_venta < r.costo_liquidez_total) && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex gap-3 items-start">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div className="font-body text-sm">
            <p className="font-semibold text-red-700">Precio por debajo del costo de liquidez</p>
            <p className="text-red-600 text-xs mt-1">
              {liquidez.filter((r) => r.precio_venta < r.costo_liquidez_total).map((r) => r.producto_nombre).join(", ")} — estás vendiendo con pérdida.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Página principal
// ──────────────────────────────────────────────────────────
export default function AdminFinancials() {
  const { isAuthenticated, isLoadingAuth, logout } = useAuth();

  if (isLoadingAuth) {
    return <div className="max-w-5xl mx-auto px-6 py-12"><div className="h-32 bg-muted rounded-lg animate-pulse" /></div>;
  }

  if (!isAuthenticated) return <LoginForm />;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex items-center justify-between">
        <div>
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">Administración</span>
          <h1 className="font-heading text-4xl font-semibold tracking-tight">Finanzas</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Link to="/admin/pedidos">
            <Button variant="outline" className="font-body text-sm"><Package className="w-4 h-4 mr-2" />Pedidos</Button>
          </Link>
          <Link to="/admin/productos">
            <Button variant="outline" className="font-body text-sm"><Leaf className="w-4 h-4 mr-2" />Productos</Button>
          </Link>
          <Link to="/admin/cupones">
            <Button variant="outline" className="font-body text-sm"><Tag className="w-4 h-4 mr-2" />Cupones</Button>
          </Link>
          <Button variant="outline" onClick={logout} className="font-body text-sm">Cerrar sesión</Button>
        </div>
      </motion.div>

      <Tabs defaultValue="viajes" className="w-full">
        <TabsList className="mb-6 bg-green-50 border border-green-200 h-auto p-1 flex flex-wrap gap-1">
          <TabsTrigger value="viajes" className="font-body text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm flex items-center gap-1.5">
            <Car className="w-4 h-4" /> Viajes
          </TabsTrigger>
          <TabsTrigger value="fijos" className="font-body text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm flex items-center gap-1.5">
            <DollarSign className="w-4 h-4" /> Costos fijos
          </TabsTrigger>
          <TabsTrigger value="plantas" className="font-body text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm flex items-center gap-1.5">
            <Leaf className="w-4 h-4" /> Costos por planta
          </TabsTrigger>
          <TabsTrigger value="liquidez" className="font-body text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" /> Liquidez
          </TabsTrigger>
        </TabsList>

        <TabsContent value="viajes"><TabViajes /></TabsContent>
        <TabsContent value="fijos"><TabCostosFijos /></TabsContent>
        <TabsContent value="plantas"><TabCostosPlanta /></TabsContent>
        <TabsContent value="liquidez"><TabLiquidez /></TabsContent>
      </Tabs>
    </div>
  );
}
