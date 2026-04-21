-- ============================================================
-- Función atómica para descontar stock al confirmar un pago
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- Función que descuenta stock de múltiples productos en una sola transacción.
-- Es atómica: si falla un producto, se revierte todo (ROLLBACK automático).
CREATE OR REPLACE FUNCTION reduce_stock_on_payment(order_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  item        JSONB;
  product_id  UUID;
  qty         INTEGER;
  current_stock INTEGER;
  results     JSONB := '[]'::JSONB;
BEGIN
  -- Iterar sobre cada producto del pedido
  FOR item IN SELECT * FROM jsonb_array_elements(order_items)
  LOOP
    product_id := (item->>'product_id')::UUID;
    qty        := (item->>'quantity')::INTEGER;

    -- Leer stock actual con bloqueo de fila (evita race conditions)
    SELECT stock INTO current_stock
    FROM products
    WHERE id = product_id
    FOR UPDATE;

    -- Validar que existe el producto
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto % no encontrado', product_id;
    END IF;

    -- Validar stock suficiente
    IF current_stock < qty THEN
      RAISE EXCEPTION 'Stock insuficiente para producto %. Stock actual: %, solicitado: %',
        product_id, current_stock, qty;
    END IF;

    -- Descontar stock
    UPDATE products
    SET stock = stock - qty
    WHERE id = product_id;

    -- Acumular resultado
    results := results || jsonb_build_object(
      'product_id', product_id,
      'qty_sold', qty,
      'stock_before', current_stock,
      'stock_after', current_stock - qty
    );
  END LOOP;

  RETURN results;
END;
$$;

-- Dar permiso a la service role para ejecutar la función
GRANT EXECUTE ON FUNCTION reduce_stock_on_payment(JSONB) TO service_role;
