# Confitería Los Abuelitos — Tienda online

E-commerce de la confitería (React + Vite + Tailwind + Supabase), basado en la tienda de Plantas de Camila.

- **Tienda**: portada, catálogo con filtros, detalle de producto, carrito con cupones, despacho por comuna (mapa) y pago con MercadoPago o pedido por WhatsApp.
- **Admin** (`/admin`): resumen de ventas, pedidos (con descuento automático de stock al confirmar), productos y categorías, cupones y finanzas (costos por producto, costos fijos, viajes de compra y rentabilidad).

Los datos de contacto, dirección y horario están centralizados en `src/lib/siteConfig.js`.

## Desarrollo

```bash
npm install
cp .env.example .env   # y completa VITE_SUPABASE_ANON_KEY (publishable key)
npm run dev
```

## Supabase (proyecto `norrtcczihwccqlmussi`)

Las migraciones están en `supabase/migrations` (ya aplicadas) y las Edge Functions en `supabase/functions` (ya desplegadas).

### Administrador

El usuario **admin@admin.cl** es administrador fijo: está reconocido en el código (`src/lib/AuthContext.jsx`) y en `is_admin()` (migración `003_admin_fijo.sql`), y fue creado con el email ya confirmado. Cambia su contraseña en Authentication → Users.

Para agregar otros administradores:

1. Supabase Dashboard → Authentication → Users → **Add user** (email + contraseña).
2. En el SQL Editor:

```sql
insert into admin_users (user_id, email)
select id, email from auth.users where email = 'correo@ejemplo.cl';
```

Solo los usuarios de `admin_users` pueden gestionar la tienda; registrarse en Auth no da permisos.

### MercadoPago

En Dashboard → Edge Functions → Secrets:

- `MP_ACCESS_TOKEN`: Access Token de MercadoPago.
- `SITE_URL`: URL pública de la tienda (ej: `https://losabuelitos.vercel.app`), para volver al sitio después de pagar.

Los montos del pedido se recalculan en la base de datos (trigger `prepare_order`), así que el navegador no puede alterar precios ni descuentos.

## Deploy

Vercel: importar el repo, agregar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno. `vercel.json` ya incluye el rewrite para el router.
