import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { motion } from "framer-motion";
import {
  Plus, Trash2, Tag, Package, LogIn, ToggleLeft, ToggleRight,
  CalendarClock, Users, Percent, Copy, Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { Link } from "react-router-dom";

const EMPTY_FORM = {
  code: "",
  discount_percent: "",
  max_uses: "1",
  expires_at: "",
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

function ProgressBar({ used, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-amber-400" : "bg-primary"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-muted-foreground shrink-0">
        {used}/{max}
      </span>
    </div>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      onClick={handle}
      className="ml-1 text-muted-foreground hover:text-foreground transition-colors"
      title="Copiar código"
    >
      {copied ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

export default function AdminDiscounts() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoadingAuth, logout } = useAuth();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const { data: codes = [], isLoading } = useQuery({
    queryKey: ["discount-codes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: isAuthenticated,
  });

  const refetch = () => queryClient.invalidateQueries({ queryKey: ["discount-codes"] });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }) => {
      const { error } = await supabase
        .from("discount_codes")
        .update({ active: !active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: refetch,
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("discount_codes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      refetch();
      toast({ title: "Cupón eliminado" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      code: form.code.trim().toUpperCase(),
      discount_percent: Number(form.discount_percent),
      max_uses: Number(form.max_uses) || 1,
      expires_at: form.expires_at || null,
      active: true,
      used_count: 0,
    };

    const { error } = await supabase.from("discount_codes").insert(payload);

    if (error) {
      const msg = error.code === "23505"
        ? "Ya existe un cupón con ese código"
        : error.message;
      toast({ title: "Error al crear cupón", description: msg, variant: "destructive" });
    } else {
      toast({ title: "Cupón creado" });
      refetch();
      setDialogOpen(false);
      setForm(EMPTY_FORM);
    }
    setSubmitting(false);
  };

  const openDialog = () => {
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const isExpired = (code) =>
    code.expires_at && new Date(code.expires_at) < new Date();

  const statusBadge = (code) => {
    if (!code.active || code.used_count >= code.max_uses)
      return <Badge variant="secondary" className="font-mono text-xs bg-muted text-muted-foreground">Agotado</Badge>;
    if (isExpired(code))
      return <Badge variant="secondary" className="font-mono text-xs bg-amber-100 text-amber-700">Expirado</Badge>;
    return <Badge className="font-mono text-xs bg-primary/10 text-primary border-primary/20">Activo</Badge>;
  };

  if (isLoadingAuth) {
    return <div className="max-w-5xl mx-auto px-6 py-12"><div className="h-32 bg-muted rounded-lg animate-pulse" /></div>;
  }

  if (!isAuthenticated) return <LoginForm />;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 flex items-center justify-between"
      >
        <div>
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">Administración</span>
          <h1 className="font-heading text-4xl font-semibold tracking-tight">Cupones de Descuento</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/admin/productos">
            <Button variant="outline" className="font-body text-sm">
              <Package className="w-4 h-4 mr-2" />
              Productos
            </Button>
          </Link>
          <Link to="/admin/pedidos">
            <Button variant="outline" className="font-body text-sm">
              <Package className="w-4 h-4 mr-2" />
              Pedidos
            </Button>
          </Link>
          <Button
            onClick={openDialog}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo cupón
          </Button>
          <Button variant="outline" onClick={logout} className="font-body text-sm">
            Salir
          </Button>
        </div>
      </motion.div>

      {/* Stats */}
      {codes.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            {
              label: "Total cupones",
              value: codes.length,
              icon: Tag,
              color: "text-primary",
            },
            {
              label: "Activos",
              value: codes.filter((c) => c.active && !isExpired(c) && c.used_count < c.max_uses).length,
              icon: ToggleRight,
              color: "text-emerald-600",
            },
            {
              label: "Usos totales",
              value: codes.reduce((sum, c) => sum + c.used_count, 0),
              icon: Users,
              color: "text-amber-600",
            },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="border rounded-xl p-5 bg-card">
              <div className={`flex items-center gap-2 mb-1 ${color}`}>
                <Icon className="w-4 h-4" />
                <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
              </div>
              <p className="font-heading text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Lista de cupones */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : codes.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed rounded-xl">
          <Tag className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="font-heading text-xl text-muted-foreground mb-2">Sin cupones aún</p>
          <p className="font-body text-sm text-muted-foreground mb-6">
            Crea tu primer código de descuento para compartirlo con tus clientes
          </p>
          <Button
            onClick={openDialog}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-body"
          >
            <Plus className="w-4 h-4 mr-2" />
            Crear primer cupón
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {codes.map((code) => (
            <motion.div
              key={code.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border rounded-xl bg-card p-5 flex flex-col md:flex-row md:items-center gap-4"
            >
              {/* Código + estado */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="bg-primary/10 rounded-lg p-2 shrink-0">
                  <Tag className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="font-mono text-base font-bold tracking-widest">
                      {code.code}
                    </span>
                    <CopyButton text={code.code} />
                    {statusBadge(code)}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="flex items-center gap-1 font-body text-sm text-muted-foreground">
                      <Percent className="w-3.5 h-3.5" />
                      {code.discount_percent}% de descuento
                    </span>
                    {code.expires_at && (
                      <span className={`flex items-center gap-1 font-body text-xs ${isExpired(code) ? "text-destructive" : "text-muted-foreground"}`}>
                        <CalendarClock className="w-3.5 h-3.5" />
                        Vence {new Date(code.expires_at).toLocaleDateString("es-CL")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Barra de usos */}
              <div className="md:w-48 shrink-0">
                <p className="font-mono text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">Usos</p>
                <ProgressBar used={code.used_count} max={code.max_uses} />
              </div>

              {/* Acciones */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleMutation.mutate({ id: code.id, active: code.active })}
                  className={`font-body text-xs gap-1.5 ${code.active ? "text-foreground" : "text-muted-foreground"}`}
                >
                  {code.active ? (
                    <><ToggleRight className="w-4 h-4 text-primary" /> Activo</>
                  ) : (
                    <><ToggleLeft className="w-4 h-4" /> Inactivo</>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    if (confirm(`¿Eliminar el cupón "${code.code}"?`)) {
                      deleteMutation.mutate(code.id);
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Dialog: crear cupón */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Nuevo cupón de descuento</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 mt-2">
            <div className="space-y-2">
              <Label className="font-body text-sm">Código *</Label>
              <Input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                className="font-mono text-base tracking-widest"
                placeholder="PRIMAVERA20"
                maxLength={20}
              />
              <p className="text-xs text-muted-foreground font-body">
                Solo letras y números, sin espacios. Se almacena en mayúsculas.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-body text-sm">Descuento (%) *</Label>
                <div className="relative">
                  <Input
                    required
                    type="number"
                    min="1"
                    max="100"
                    value={form.discount_percent}
                    onChange={(e) => setForm({ ...form, discount_percent: e.target.value })}
                    className="font-body pr-8"
                    placeholder="10"
                  />
                  <Percent className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-body text-sm">Límite de usos *</Label>
                <div className="relative">
                  <Input
                    required
                    type="number"
                    min="1"
                    value={form.max_uses}
                    onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                    className="font-body pr-8"
                    placeholder="1"
                  />
                  <Users className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="font-body text-sm">Fecha de expiración (opcional)</Label>
              <Input
                type="date"
                value={form.expires_at}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                className="font-body"
              />
              <p className="text-xs text-muted-foreground font-body">
                Deja vacío si el cupón no tiene fecha límite.
              </p>
            </div>

            {/* Preview */}
            {form.code && form.discount_percent && (
              <div className="bg-muted/50 rounded-xl p-4 border border-dashed">
                <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest mb-2">Vista previa</p>
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 rounded-lg p-2">
                    <Tag className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-mono font-bold tracking-widest text-lg">{form.code || "—"}</p>
                    <p className="font-body text-sm text-muted-foreground">
                      {form.discount_percent}% de descuento · {form.max_uses} uso{Number(form.max_uses) !== 1 ? "s" : ""}
                      {form.expires_at ? ` · vence ${new Date(form.expires_at).toLocaleDateString("es-CL")}` : ""}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
                className="font-body"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-body"
              >
                {submitting ? "Creando..." : "Crear cupón"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
