import React, { Suspense, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Package, ClipboardList, Tag, TrendingUp, LogOut, Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CandyMark } from "@/components/brand/Logo";

const NAV = [
  { to: "/admin", label: "Resumen", icon: LayoutDashboard, end: true },
  { to: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/admin/productos", label: "Productos", icon: Package },
  { to: "/admin/cupones", label: "Cupones", icon: Tag },
  { to: "/admin/finanzas", label: "Finanzas", icon: TrendingUp },
];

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
      setError("Email o contraseña incorrectos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-16 sprinkles">
      <div className="w-full max-w-sm bg-white rounded-3xl p-8 sticker">
        <div className="text-center mb-8">
          <CandyMark className="w-16 h-16 mx-auto mb-3" />
          <h1 className="font-heading text-2xl font-bold">Panel de administración</h1>
          <p className="font-body text-sm text-muted-foreground">Confitería Los Abuelitos</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Contraseña</Label>
            <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive font-body">{error}</p>}
          <button type="submit" disabled={loading} className="w-full h-12 bg-primary text-white font-heading font-semibold rounded-full sticker sticker-hover disabled:opacity-60">
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { isAuthenticated, isAdmin, isLoadingAuth, logout, user } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) return <LoginForm />;

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center">
        <ShieldAlert className="w-12 h-12 text-destructive mx-auto mb-4" />
        <h1 className="font-heading text-2xl font-bold mb-2">Sin permisos de administración</h1>
        <p className="font-body text-muted-foreground mb-6">
          La cuenta <strong>{user?.email}</strong> no está registrada como administradora de la tienda.
        </p>
        <button onClick={logout} className="font-heading text-primary hover:underline">Cerrar sesión</button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-2 mb-6 border-b-2 border-foreground/10">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `shrink-0 flex items-center gap-2 px-4 h-10 rounded-full font-heading text-sm transition-colors ${
                isActive ? "bg-foreground text-background" : "hover:bg-muted"
              }`
            }
          >
            <Icon className="w-4 h-4" /> {label}
          </NavLink>
        ))}
        <button onClick={logout} className="ml-auto shrink-0 flex items-center gap-2 px-4 h-10 rounded-full font-heading text-sm text-muted-foreground hover:bg-muted">
          <LogOut className="w-4 h-4" /> Salir
        </button>
      </div>
      <Suspense fallback={<div className="h-64 rounded-3xl bg-muted animate-pulse" />}>
        <Outlet />
      </Suspense>
    </div>
  );
}

export function AdminHeader({ kicker = "Administración", title, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div>
        <span className="font-heading text-xs tracking-widest uppercase text-primary">{kicker}</span>
        <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
