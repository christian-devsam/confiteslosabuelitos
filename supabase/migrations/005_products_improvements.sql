-- Migration 005: New product fields and updated care_light options

-- Drop old check constraint on care_light (if exists) and add luz_directa
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_care_light_check;
ALTER TABLE products ADD CONSTRAINT products_care_light_check
  CHECK (care_light IN ('sol_directo', 'luz_directa', 'luz_indirecta', 'sombra'));

-- Multiple images as JSONB array
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;

-- New characteristic boolean columns
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS arboles_frutales BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS decoracion BOOLEAN DEFAULT false;

-- Backfill images array from existing image_url (wrap single URL as first element)
UPDATE products
  SET images = jsonb_build_array(image_url)
  WHERE image_url IS NOT NULL AND (images IS NULL OR images = '[]'::jsonb);
