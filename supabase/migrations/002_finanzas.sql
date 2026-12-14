-- ============================================================
-- Sistema financiero: viajes de compra, costos fijos,
-- costos por producto y vista de rentabilidad (costo real).
-- Todo restringido a administradores.
-- ============================================================

CREATE TABLE vehiculos (
  id                   UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre               TEXT NOT NULL,
  patente              TEXT,
  consumo_lt_por_100km NUMERIC(5,2) NOT NULL DEFAULT 8.5,
  activo               BOOLEAN DEFAULT true,
  created_at           TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE rutas (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre       TEXT NOT NULL,
  origen       TEXT NOT NULL,
  destino      TEXT NOT NULL,
  distancia_km NUMERIC(7,2) NOT NULL,   -- solo ida
  costo_peaje  NUMERIC(10,2) DEFAULT 0, -- solo ida
  activo       BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE viajes (
  id                   UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fecha                DATE NOT NULL DEFAULT CURRENT_DATE,
  vehiculo_id          UUID REFERENCES vehiculos(id),
  ruta_id              UUID REFERENCES rutas(id),
  es_ida_y_vuelta      BOOLEAN DEFAULT true,
  precio_bencina_litro NUMERIC(10,2),
  litros_cargados      NUMERIC(7,2),   -- override manual; si es NULL se estima
  proposito            TEXT,
  notas                TEXT,
  created_at           TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE gastos_viaje (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  viaje_id    UUID REFERENCES viajes(id) ON DELETE CASCADE,
  categoria   TEXT NOT NULL CHECK (categoria IN ('comida','peaje','estacionamiento','flete','imprevisto','otro')),
  descripcion TEXT,
  monto       NUMERIC(10,2) NOT NULL CHECK (monto >= 0),
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE costos_fijos (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  mes         DATE NOT NULL,   -- primer día del mes
  categoria   TEXT NOT NULL CHECK (categoria IN ('arriendo','agua','luz','gas','internet','marketing','mano_obra','bolsas_envases','otro')),
  descripcion TEXT,
  monto       NUMERIC(12,2) NOT NULL CHECK (monto >= 0),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Costo directo por unidad vendida, por producto y mes
CREATE TABLE product_costs (
  id                      UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id              UUID REFERENCES products(id) ON DELETE CASCADE,
  mes                     DATE NOT NULL,
  costo_compra            NUMERIC(10,2) NOT NULL DEFAULT 0, -- mercadería o materia prima
  costo_empaque           NUMERIC(10,2) DEFAULT 0,          -- bolsa, caja, cinta, etiqueta
  costo_otros_insumos     NUMERIC(10,2) DEFAULT 0,          -- gas, decoración, etc.
  costo_mano_obra_directo NUMERIC(10,2) DEFAULT 0,
  merma_porcentaje        NUMERIC(5,2) DEFAULT 5 CHECK (merma_porcentaje >= 0 AND merma_porcentaje < 100),
  created_at              TIMESTAMPTZ DEFAULT now(),
  UNIQUE (product_id, mes)
);

INSERT INTO vehiculos (nombre, consumo_lt_por_100km) VALUES ('Mi vehículo', 8.5);
INSERT INTO rutas (nombre, origen, destino, distancia_km, costo_peaje) VALUES
  ('Puente Alto → Mayoristas Santiago Centro', 'Puente Alto', 'Santiago Centro', 25, 0);

-- ─── Vista de rentabilidad ──────────────────────────────────
-- Costo real por unidad = compra ajustada por merma + empaque + insumos + M.O.
-- + costos fijos y de viajes del mes prorrateados entre productos con costo cargado ese mes.
CREATE OR REPLACE VIEW v_rentabilidad
WITH (security_invoker = true) AS
WITH
viajes_mes AS (
  SELECT DATE_TRUNC('month', v.fecha)::date AS mes,
    SUM(
      COALESCE(
        v.litros_cargados,
        (CASE WHEN v.es_ida_y_vuelta THEN 2 ELSE 1 END) * r.distancia_km * vh.consumo_lt_por_100km / 100.0
      ) * COALESCE(v.precio_bencina_litro, 0)
      + (CASE WHEN v.es_ida_y_vuelta THEN 2 ELSE 1 END) * COALESCE(r.costo_peaje, 0)
      + COALESCE(g.total, 0)
    ) AS total
  FROM viajes v
  LEFT JOIN rutas r     ON r.id  = v.ruta_id
  LEFT JOIN vehiculos vh ON vh.id = v.vehiculo_id
  LEFT JOIN (SELECT viaje_id, SUM(monto) AS total FROM gastos_viaje GROUP BY viaje_id) g ON g.viaje_id = v.id
  GROUP BY 1
),
fijos_mes AS (
  SELECT DATE_TRUNC('month', mes)::date AS mes, SUM(monto) AS total FROM costos_fijos GROUP BY 1
),
n_mes AS (
  SELECT DATE_TRUNC('month', mes)::date AS mes, COUNT(*) AS n FROM product_costs GROUP BY 1
),
base AS (
  SELECT
    pc.product_id,
    DATE_TRUNC('month', pc.mes)::date AS mes,
    p.name  AS producto_nombre,
    p.price AS precio_venta,
    p.stock,
    pc.costo_compra,
    pc.costo_empaque + pc.costo_otros_insumos AS costo_insumos,
    pc.costo_mano_obra_directo,
    pc.merma_porcentaje,
    ROUND(COALESCE(fm.total, 0) / NULLIF(nm.n, 0), 2) AS costo_fijo_asignado,
    ROUND(COALESCE(vm.total, 0) / NULLIF(nm.n, 0), 2) AS costo_viaje_asignado,
    pc.costo_compra / NULLIF(1 - pc.merma_porcentaje / 100.0, 0)
      + pc.costo_empaque + pc.costo_otros_insumos + pc.costo_mano_obra_directo AS costo_directo
  FROM product_costs pc
  JOIN products p ON p.id = pc.product_id
  LEFT JOIN n_mes nm      ON nm.mes = DATE_TRUNC('month', pc.mes)::date
  LEFT JOIN fijos_mes fm  ON fm.mes = DATE_TRUNC('month', pc.mes)::date
  LEFT JOIN viajes_mes vm ON vm.mes = DATE_TRUNC('month', pc.mes)::date
)
SELECT
  b.*,
  ROUND(b.costo_directo + COALESCE(b.costo_fijo_asignado, 0) + COALESCE(b.costo_viaje_asignado, 0), 2) AS costo_total,
  ROUND((b.costo_directo + COALESCE(b.costo_fijo_asignado, 0) + COALESCE(b.costo_viaje_asignado, 0)) * 1.40, 0) AS precio_sugerido_40pct
FROM base b;

-- ─── RLS: solo administradores ──────────────────────────────
ALTER TABLE vehiculos     ENABLE ROW LEVEL SECURITY;
ALTER TABLE rutas         ENABLE ROW LEVEL SECURITY;
ALTER TABLE viajes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_viaje  ENABLE ROW LEVEL SECURITY;
ALTER TABLE costos_fijos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_costs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_vehiculos"     ON vehiculos     FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_rutas"         ON rutas         FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_viajes"        ON viajes        FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_gastos_viaje"  ON gastos_viaje  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_costos_fijos"  ON costos_fijos  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_product_costs" ON product_costs FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE INDEX viajes_fecha_idx ON viajes (fecha);
CREATE INDEX viajes_ruta_idx ON viajes (ruta_id);
CREATE INDEX viajes_vehiculo_idx ON viajes (vehiculo_id);
CREATE INDEX gastos_viaje_viaje_idx ON gastos_viaje (viaje_id);
CREATE INDEX costos_fijos_mes_idx ON costos_fijos (mes);
