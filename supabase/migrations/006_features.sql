-- Migration 006: Discount codes system + orders discount fields + offers on products

-- ─── Tabla de códigos de descuento ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS discount_codes (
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

-- El público puede leer códigos activos (para validación en el frontend)
CREATE POLICY "public_validate_codes" ON discount_codes
  FOR SELECT USING (active = true AND used_count < max_uses);

-- Solo el admin autenticado puede insertar/actualizar/eliminar
CREATE POLICY "admin_manage_codes" ON discount_codes
  FOR ALL USING (auth.role() = 'authenticated');

-- ─── RPC: Validar código (retorna porcentaje de descuento, 0 si inválido) ──
CREATE OR REPLACE FUNCTION validate_discount_code(p_code TEXT)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_percent INTEGER;
BEGIN
  SELECT discount_percent INTO v_percent
  FROM discount_codes
  WHERE code             = UPPER(TRIM(p_code))
    AND active           = true
    AND used_count       < max_uses
    AND (expires_at IS NULL OR expires_at > now());

  RETURN COALESCE(v_percent, 0);
END;
$$;

-- ─── RPC: Usar código atómicamente (incrementa used_count, desactiva si agota cupo) ─
CREATE OR REPLACE FUNCTION redeem_discount_code(p_code TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_id        UUID;
  v_max_uses  INTEGER;
  v_used      INTEGER;
BEGIN
  SELECT id, max_uses, used_count
  INTO v_id, v_max_uses, v_used
  FROM discount_codes
  WHERE code       = UPPER(TRIM(p_code))
    AND active     = true
    AND used_count < max_uses
    AND (expires_at IS NULL OR expires_at > now())
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  UPDATE discount_codes
  SET used_count = used_count + 1,
      active     = CASE WHEN (used_count + 1) >= max_uses THEN false ELSE true END
  WHERE id = v_id;

  RETURN TRUE;
END;
$$;

-- ─── Campos de descuento en orders ──────────────────────────────────────────
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS discount_code   TEXT,
  ADD COLUMN IF NOT EXISTS discount_amount INTEGER DEFAULT 0;

-- ─── Campos de ofertas en products ──────────────────────────────────────────
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS on_sale        BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS original_price NUMERIC;
