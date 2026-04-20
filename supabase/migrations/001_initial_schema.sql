-- ============================================================
-- Migración inicial: Plantas de Camila
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- Tabla de productos
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 0),
  category TEXT CHECK (category IN ('planta', 'macetero', 'tierra')),
  image_url TEXT,
  care_light TEXT CHECK (care_light IN ('sol_directo', 'luz_indirecta', 'sombra')),
  care_water TEXT CHECK (care_water IN ('frecuente', 'moderado', 'bajo')),
  size TEXT CHECK (size IN ('pequeño', 'mediano', 'grande')),
  stock INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT FALSE,
  indoor BOOLEAN DEFAULT FALSE,
  outdoor BOOLEAN DEFAULT FALSE,
  low_maintenance BOOLEAN DEFAULT FALSE,
  pet_friendly BOOLEAN DEFAULT FALSE
);

-- Tabla de pedidos
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  customer_address TEXT,
  items JSONB DEFAULT '[]'::jsonb,
  total NUMERIC(12, 0),
  status TEXT DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'en_camino', 'entregado', 'cancelado')),
  delivery_method TEXT CHECK (delivery_method IN ('retiro_local', 'despacho_puente_alto')),
  notes TEXT
);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Productos: cualquiera puede leer, solo admin puede escribir
CREATE POLICY "products_public_read"
  ON products FOR SELECT
  TO public
  USING (true);

CREATE POLICY "products_admin_insert"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "products_admin_update"
  ON products FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "products_admin_delete"
  ON products FOR DELETE
  TO authenticated
  USING (true);

-- Pedidos: cualquiera puede crear, solo admin puede leer/actualizar
CREATE POLICY "orders_public_insert"
  ON orders FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "orders_admin_read"
  ON orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "orders_admin_update"
  ON orders FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "orders_admin_delete"
  ON orders FOR DELETE
  TO authenticated
  USING (true);

-- ============================================================
-- Índices para rendimiento
-- ============================================================

CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);
CREATE INDEX IF NOT EXISTS products_featured_idx ON products (featured);
CREATE INDEX IF NOT EXISTS products_created_at_idx ON products (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);
