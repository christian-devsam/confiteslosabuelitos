-- ============================================================
-- 007_financial_system.sql
-- Sistema financiero: viajes, costos fijos, costos por planta,
-- vista de costo de liquidez (CL)
-- ============================================================

-- Vehículos registrados
CREATE TABLE vehiculos (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre      TEXT NOT NULL,
  patente     TEXT,
  consumo_lt_por_100km DECIMAL(5,2) NOT NULL DEFAULT 8.5,
  activo      BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Rutas predefinidas
CREATE TABLE rutas (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre        TEXT NOT NULL,
  origen        TEXT NOT NULL,
  destino       TEXT NOT NULL,
  distancia_km  DECIMAL(7,2) NOT NULL,
  costo_peaje   DECIMAL(10,2) DEFAULT 0
);

-- Viajes
CREATE TABLE viajes (
  id                   UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fecha                DATE NOT NULL DEFAULT CURRENT_DATE,
  vehiculo_id          UUID REFERENCES vehiculos(id),
  ruta_id              UUID REFERENCES rutas(id),
  es_ida_y_vuelta      BOOLEAN DEFAULT true,
  precio_bencina_litro DECIMAL(10,2),
  litros_cargados      DECIMAL(7,2),   -- override manual; si NULL se calcula
  proposito            TEXT,
  notas                TEXT,
  created_at           TIMESTAMPTZ DEFAULT now()
);

-- Gastos adicionales por viaje (comida, peaje extra, imprevistos)
CREATE TABLE gastos_viaje (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  viaje_id    UUID REFERENCES viajes(id) ON DELETE CASCADE,
  categoria   TEXT NOT NULL CHECK (categoria IN ('comida','peaje','imprevisto','otro')),
  descripcion TEXT,
  monto       DECIMAL(10,2) NOT NULL CHECK (monto >= 0),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Costos fijos mensuales (arriendo, luz, agua, marketing, etc.)
CREATE TABLE costos_fijos (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  mes         DATE NOT NULL,   -- siempre el primer día del mes: 2026-04-01
  categoria   TEXT NOT NULL CHECK (categoria IN ('arriendo','agua','luz','internet','marketing','mano_obra','otro')),
  descripcion TEXT,
  monto       DECIMAL(12,2) NOT NULL CHECK (monto >= 0),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Costo directo de adquisición / producción por planta y mes
CREATE TABLE plant_costs (
  id                      UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id              UUID REFERENCES products(id) ON DELETE CASCADE,
  mes                     DATE NOT NULL,
  costo_adquisicion       DECIMAL(10,2) NOT NULL DEFAULT 0,
  costo_maceta            DECIMAL(10,2) DEFAULT 0,
  costo_tierra            DECIMAL(10,2) DEFAULT 0,
  costo_fertilizante      DECIMAL(10,2) DEFAULT 0,
  costo_mano_obra_directo DECIMAL(10,2) DEFAULT 0,
  merma_porcentaje        DECIMAL(5,2)  DEFAULT 5 CHECK (merma_porcentaje >= 0 AND merma_porcentaje < 100),
  notas                   TEXT,
  created_at              TIMESTAMPTZ DEFAULT now(),
  UNIQUE (product_id, mes)
);

-- ============================================================
-- Rutas predefinidas: Puente Alto ↔ Hijuelas
-- ============================================================
INSERT INTO rutas (nombre, origen, destino, distancia_km, costo_peaje) VALUES
  ('Puente Alto → Hijuelas',           'Puente Alto',  'Hijuelas',     131, 4200),
  ('Hijuelas → Puente Alto',           'Hijuelas',     'Puente Alto',  131, 3600),
  ('Puente Alto ↔ Hijuelas (ida/vuelta)', 'Puente Alto', 'Hijuelas',   262, 7800);

-- ============================================================
-- Vehículo por defecto
-- ============================================================
INSERT INTO vehiculos (nombre, consumo_lt_por_100km) VALUES
  ('Mi vehículo', 8.5);

-- ============================================================
-- Vista: Costo de Liquidez por planta
-- ============================================================
CREATE OR REPLACE VIEW v_costo_liquidez AS
WITH

-- Costo total de viajes agrupado por mes
costos_viaje_mes AS (
  SELECT
    DATE_TRUNC('month', v.fecha) AS mes,
    SUM(
      COALESCE(
        v.litros_cargados,
        (CASE WHEN v.es_ida_y_vuelta THEN 2.0 ELSE 1.0 END)
          * r.distancia_km * vh.consumo_lt_por_100km / 100.0
      ) * COALESCE(v.precio_bencina_litro, 0)
      + COALESCE(r.costo_peaje, 0)
      + COALESCE(gv.total_otros, 0)
    ) AS costo_total
  FROM viajes v
  JOIN rutas r       ON r.id  = v.ruta_id
  JOIN vehiculos vh  ON vh.id = v.vehiculo_id
  LEFT JOIN (
    SELECT viaje_id, SUM(monto) AS total_otros
    FROM gastos_viaje GROUP BY viaje_id
  ) gv ON gv.viaje_id = v.id
  GROUP BY 1
),

-- Costos fijos por mes
fijos_mes AS (
  SELECT DATE_TRUNC('month', mes) AS mes, SUM(monto) AS total_fijos
  FROM costos_fijos GROUP BY 1
)

SELECT
  pc.product_id,
  DATE_TRUNC('month', pc.mes)      AS mes,
  p.name                           AS producto_nombre,
  p.price                          AS precio_venta,
  p.stock,
  pc.costo_adquisicion,
  (pc.costo_maceta + pc.costo_tierra + pc.costo_fertilizante) AS costo_insumos,
  pc.costo_mano_obra_directo,
  pc.merma_porcentaje,

  -- Costos fijos prorrateados entre productos con stock
  ROUND(
    COALESCE(fm.total_fijos, 0)
    / NULLIF((SELECT COUNT(*) FROM products WHERE stock > 0), 0)
  , 2) AS costo_fijo_asignado,

  -- Costos de viaje prorrateados
  ROUND(
    COALESCE(cvm.costo_total, 0)
    / NULLIF((SELECT COUNT(*) FROM products WHERE stock > 0), 0)
  , 2) AS costo_viaje_asignado,

  -- Costo de Liquidez total (incluye ajuste por merma)
  ROUND(
    (pc.costo_adquisicion / NULLIF(1.0 - pc.merma_porcentaje / 100.0, 0))
    + pc.costo_maceta
    + pc.costo_tierra
    + pc.costo_fertilizante
    + pc.costo_mano_obra_directo
    + COALESCE(fm.total_fijos, 0)
      / NULLIF((SELECT COUNT(*) FROM products WHERE stock > 0), 0)
    + COALESCE(cvm.costo_total, 0)
      / NULLIF((SELECT COUNT(*) FROM products WHERE stock > 0), 0)
  , 2) AS costo_liquidez_total,

  -- Precio sugerido con 40 % de margen
  ROUND(
    (
      (pc.costo_adquisicion / NULLIF(1.0 - pc.merma_porcentaje / 100.0, 0))
      + pc.costo_maceta
      + pc.costo_tierra
      + pc.costo_fertilizante
      + pc.costo_mano_obra_directo
      + COALESCE(fm.total_fijos, 0)
        / NULLIF((SELECT COUNT(*) FROM products WHERE stock > 0), 0)
      + COALESCE(cvm.costo_total, 0)
        / NULLIF((SELECT COUNT(*) FROM products WHERE stock > 0), 0)
    ) * 1.40
  , 0) AS precio_sugerido_40pct

FROM plant_costs pc
JOIN products p ON p.id = pc.product_id
LEFT JOIN costos_viaje_mes cvm
  ON cvm.mes = DATE_TRUNC('month', pc.mes)
LEFT JOIN fijos_mes fm
  ON fm.mes  = DATE_TRUNC('month', pc.mes);

-- ============================================================
-- RLS: solo admin (usuarios autenticados) puede ver estas tablas
-- ============================================================
ALTER TABLE vehiculos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE rutas        ENABLE ROW LEVEL SECURITY;
ALTER TABLE viajes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_viaje ENABLE ROW LEVEL SECURITY;
ALTER TABLE costos_fijos ENABLE ROW LEVEL SECURITY;
ALTER TABLE plant_costs  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_vehiculos"    ON vehiculos    FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "admin_rutas"        ON rutas        FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "admin_viajes"       ON viajes       FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "admin_gastos_viaje" ON gastos_viaje FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "admin_costos_fijos" ON costos_fijos FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "admin_plant_costs"  ON plant_costs  FOR ALL USING (auth.role() = 'authenticated');
