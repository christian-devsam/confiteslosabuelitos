import React, { createContext, useState, useContext, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";

const AuthContext = createContext(null);

// Administrador fijo (también reconocido por is_admin() en la base de datos)
export const ADMIN_EMAIL = "admin@admin.cl";

async function checkAdmin(user) {
  if (!user) return false;
  if (user.email?.toLowerCase() === ADMIN_EMAIL) return true;
  const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  return !error && !!data;
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    const apply = async (session) => {
      const u = session?.user ?? null;
      const admin = await checkAdmin(u);
      if (!active) return;
      setUser(u);
      setIsAdmin(admin);
      setIsLoadingAuth(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => apply(session));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Diferido para no llamar a Supabase dentro del callback (evita bloqueos)
      setTimeout(() => apply(session), 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isAdmin, isLoadingAuth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
