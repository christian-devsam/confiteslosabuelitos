-- Administrador fijo: admin@admin.cl
-- 1) is_admin() reconoce ese email en duro (además de la tabla admin_users).
-- 2) Se crea el usuario con email ya confirmado (sin verificación por correo).
--    La contraseña NO se guarda aquí: se fija al ejecutar (ver README).

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND lower(email) = 'admin@admin.cl');
$$;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
