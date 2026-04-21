-- Agregar campos de MercadoPago a la tabla de pedidos
-- Ejecutar en: Supabase Dashboard → SQL Editor

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS mp_preference_id TEXT,
  ADD COLUMN IF NOT EXISTS mp_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS mp_payment_status TEXT;

-- Índice para buscar por payment_id rápidamente en el webhook
CREATE INDEX IF NOT EXISTS orders_mp_payment_id_idx ON orders (mp_payment_id);
