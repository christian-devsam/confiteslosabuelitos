-- ============================================================
-- Confitería Los Abuelitos — esquema inicial
-- Productos, categorías, pedidos, cupones, administradores,
-- storage de imágenes y control de stock.
-- ============================================================

-- ─── Administradores ────────────────────────────────────────
-- Solo los usuarios listados aquí pueden gestionar la tienda.
-- (Registrarse en Supabase Auth NO da permisos de admin.)
CREATE TABLE admin_users (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

CREATE POLICY "admin_users_self_read" ON admin_users
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ─── Categorías ─────────────────────────────────────────────
CREATE TABLE categories (
  slug        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  emoji       TEXT DEFAULT '🍬',
  color       TEXT DEFAULT '#ff5c8a',   -- color de la tarjeta en la portada
  image_url   TEXT,
  sort_order  INTEGER DEFAULT 0,
  active      BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories_public_read" ON categories FOR SELECT USING (true);
CREATE POLICY "categories_admin_write" ON categories FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO categories (slug, name, description, emoji, color, sort_order) VALUES
  ('chocolates',    'Chocolates',            'Bombones, barras y trufas para los más chocolateros', '🍫', '#7b3f20', 1),
  ('gomitas',       'Gomitas y masticables', 'Ositos, gusanitos, frutillitas y mil formas más',     '🐻', '#ff5c8a', 2),
  ('caramelos',     'Caramelos y chupetes',  'Duros, blandos, ácidos y chupetes de colores',        '🍭', '#a855f7', 3),
  ('tradicionales', 'Dulces tradicionales',  'Los sabores de siempre: chilenitos, cuchuflí y más',  '🍯', '#f59e0b', 4),
  ('alfajores',     'Alfajores y galletas',  'Rellenos de manjar, bañados y artesanales',          '🍪', '#c2410c', 5),
  ('regalos',       'Cajas y regalos',       'Cajas armadas para regalar dulzura',                 '🎁', '#0ea5e9', 6),
  ('fiestas',       'Cumpleaños y fiestas',  'Bolsitas, cotillón dulce y surtidos por kilo',       '🎉', '#22c55e', 7);

-- ─── Productos ──────────────────────────────────────────────
CREATE TABLE products (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now(),
  name           TEXT NOT NULL,
  description    TEXT,
  price          NUMERIC(10,0) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(10,0),
  on_sale        BOOLEAN DEFAULT false,
  category       TEXT REFERENCES categories(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  presentation   TEXT,             -- ej: "Bolsa 250 g", "Caja 12 unidades"
  ingredients    TEXT,
  allergens      TEXT,             -- ej: "Contiene leche, maní y soya"
  image_url      TEXT,
  images         JSONB DEFAULT '[]'::jsonb,
  stock          INTEGER DEFAULT 0 CHECK (stock >= 0),
  active         BOOLEAN DEFAULT true,   -- oculto en la tienda si es false
  featured       BOOLEAN DEFAULT false,
  artesanal      BOOLEAN DEFAULT false,
  sin_azucar     BOOLEAN DEFAULT false,
  sin_gluten     BOOLEAN DEFAULT false,
  vegano         BOOLEAN DEFAULT false,
  ideal_regalo   BOOLEAN DEFAULT false
);
CREATE INDEX products_category_idx ON products (category);
CREATE INDEX products_featured_idx ON products (featured) WHERE featured;
CREATE INDEX products_created_at_idx ON products (created_at DESC);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_public_read" ON products FOR SELECT
  USING (active OR public.is_admin());
CREATE POLICY "products_admin_insert" ON products FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
CREATE POLICY "products_admin_update" ON products FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "products_admin_delete" ON products FOR DELETE TO authenticated
  USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER products_touch BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ─── Cupones de descuento ───────────────────────────────────
CREATE TABLE discount_codes (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code             TEXT UNIQUE NOT NULL,
  discount_percent INTEGER NOT NULL CHECK (discount_percent BETWEEN 1 AND 100),
  max_uses         INTEGER NOT NULL DEFAULT 1,
  used_count       INTEGER NOT NULL DEFAULT 0,
  active           BOOLEAN NOT NULL DEFAULT true,
  expires_at       TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
-- Sin lectura pública: la validación se hace vía RPC.
CREATE POLICY "discount_codes_admin" ON discount_codes FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Valida un código (para mostrar el descuento en el carrito). 0 = inválido.
CREATE OR REPLACE FUNCTION public.validate_discount_code(p_code TEXT)
RETURNS INTEGER LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_percent INTEGER;
BEGIN
  SELECT discount_percent INTO v_percent
  FROM discount_codes
  WHERE code = UPPER(TRIM(p_code))
    AND active AND used_count < max_uses
    AND (expires_at IS NULL OR expires_at > now());
  RETURN COALESCE(v_percent, 0);
END;
$$;
GRANT EXECUTE ON FUNCTION public.validate_discount_code(TEXT) TO anon, authenticated;

-- ─── Pedidos ────────────────────────────────────────────────
CREATE TABLE orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at        TIMESTAMPTZ DEFAULT now(),
  customer_name     TEXT NOT NULL,
  customer_email    TEXT,
  customer_phone    TEXT,
  customer_address  TEXT,
  delivery_method   TEXT NOT NULL DEFAULT 'retiro_local'
                    CHECK (delivery_method IN ('retiro_local', 'despacho_domicilio')),
  payment_method    TEXT DEFAULT 'whatsapp' CHECK (payment_method IN ('mercadopago', 'whatsapp')),
  notes             TEXT,
  items             JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal          NUMERIC(12,0) DEFAULT 0,
  shipping_cost     NUMERIC(12,0) DEFAULT 0,
  discount_code     TEXT,
  discount_amount   NUMERIC(12,0) DEFAULT 0,
  total             NUMERIC(12,0) DEFAULT 0,
  status            TEXT NOT NULL DEFAULT 'pendiente'
                    CHECK (status IN ('pendiente','confirmado','en_preparacion','en_camino','entregado','cancelado')),
  stock_descontado  BOOLEAN NOT NULL DEFAULT false,
  mp_preference_id  TEXT,
  mp_payment_id     TEXT,
  mp_payment_status TEXT
);
CREATE INDEX orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX orders_status_idx ON orders (status);
CREATE INDEX orders_mp_payment_id_idx ON orders (mp_payment_id);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
-- Cualquiera puede crear un pedido (los montos se recalculan en el trigger).
CREATE POLICY "orders_public_insert" ON orders FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "orders_admin_read"   ON orders FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "orders_admin_update" ON orders FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "orders_admin_delete" ON orders FOR DELETE TO authenticated USING (public.is_admin());

-- Recalcula precios y totales del pedido desde la base de datos, y canjea
-- el cupón atómicamente. Así el navegador no puede manipular los montos.
CREATE OR REPLACE FUNCTION public.prepare_order()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  item       JSONB;
  clean      JSONB := '[]'::jsonb;
  p          RECORD;
  qty        INTEGER;
  v_subtotal NUMERIC := 0;
  v_percent  INTEGER;
  v_code_id  UUID;
BEGIN
  IF jsonb_typeof(NEW.items) <> 'array' OR jsonb_array_length(NEW.items) = 0 THEN
    RAISE EXCEPTION 'El pedido no tiene productos';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(NEW.items) LOOP
    qty := GREATEST(1, LEAST(999, COALESCE((item->>'quantity')::INTEGER, 1)));
    SELECT id, name, price INTO p FROM products
      WHERE id = (item->>'product_id')::UUID AND active;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no disponible: %', COALESCE(item->>'product_name', item->>'product_id');
    END IF;
    clean := clean || jsonb_build_object(
      'product_id', p.id, 'product_name', p.name, 'price', p.price, 'quantity', qty);
    v_subtotal := v_subtotal + p.price * qty;
  END LOOP;

  NEW.items           := clean;
  NEW.subtotal        := v_subtotal;
  NEW.status          := 'pendiente';
  NEW.stock_descontado:= false;
  NEW.mp_preference_id:= NULL;
  NEW.mp_payment_id   := NULL;
  NEW.mp_payment_status := NULL;
  -- Envío: retiro en tienda es gratis; despacho limitado al máximo de la tabla de comunas.
  NEW.shipping_cost := CASE WHEN NEW.delivery_method = 'retiro_local' THEN 0
                            ELSE LEAST(GREATEST(COALESCE(NEW.shipping_cost, 0), 0), 6000) END;

  NEW.discount_amount := 0;
  IF NEW.discount_code IS NOT NULL AND TRIM(NEW.discount_code) <> '' THEN
    SELECT id, discount_percent INTO v_code_id, v_percent
    FROM discount_codes
    WHERE code = UPPER(TRIM(NEW.discount_code))
      AND active AND used_count < max_uses
      AND (expires_at IS NULL OR expires_at > now())
    FOR UPDATE;
    IF FOUND THEN
      UPDATE discount_codes
        SET used_count = used_count + 1,
            active = (used_count + 1) < max_uses
        WHERE id = v_code_id;
      NEW.discount_code   := UPPER(TRIM(NEW.discount_code));
      NEW.discount_amount := ROUND(v_subtotal * v_percent / 100.0);
    ELSE
      NEW.discount_code := NULL;
    END IF;
  ELSE
    NEW.discount_code := NULL;
  END IF;

  NEW.total := v_subtotal + NEW.shipping_cost - NEW.discount_amount;
  RETURN NEW;
END;
$$;
CREATE TRIGGER orders_prepare BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION public.prepare_order();

-- Descuenta stock de un pedido una sola vez (idempotente).
-- Lo usa el webhook de MercadoPago (service_role) y el admin al confirmar
-- pedidos de WhatsApp. Si falta stock, deja el stock en 0 y lo informa.
CREATE OR REPLACE FUNCTION public.reduce_stock_for_order(p_order_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o        RECORD;
  item     JSONB;
  qty      INTEGER;
  cur      INTEGER;
  warnings JSONB := '[]'::jsonb;
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT id, items, stock_descontado INTO o FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido no encontrado'; END IF;
  IF o.stock_descontado THEN
    RETURN jsonb_build_object('already_done', true);
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(o.items) LOOP
    qty := (item->>'quantity')::INTEGER;
    SELECT stock INTO cur FROM products WHERE id = (item->>'product_id')::UUID FOR UPDATE;
    IF NOT FOUND THEN CONTINUE; END IF;
    IF cur < qty THEN
      warnings := warnings || jsonb_build_object('product', item->>'product_name', 'stock', cur, 'pedido', qty);
    END IF;
    UPDATE products SET stock = GREATEST(stock - qty, 0) WHERE id = (item->>'product_id')::UUID;
  END LOOP;

  UPDATE orders SET stock_descontado = true WHERE id = p_order_id;
  RETURN jsonb_build_object('already_done', false, 'warnings', warnings);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reduce_stock_for_order(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reduce_stock_for_order(UUID) TO authenticated, service_role;

-- ─── Storage de imágenes ────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('productos', 'productos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "productos_admin_upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'productos' AND public.is_admin());
CREATE POLICY "productos_admin_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'productos' AND public.is_admin());
CREATE POLICY "productos_admin_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'productos' AND public.is_admin());

-- Las funciones de trigger no deben exponerse vía /rest/v1/rpc
REVOKE EXECUTE ON FUNCTION public.prepare_order() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;
