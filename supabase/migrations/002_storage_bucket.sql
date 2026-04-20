-- ============================================================
-- Bucket de Storage para imágenes de productos
-- Ejecutar DESPUÉS de 001_initial_schema.sql
-- ============================================================

-- Crear bucket público para imágenes de productos
INSERT INTO storage.buckets (id, name, public)
VALUES ('productos', 'productos', true)
ON CONFLICT (id) DO NOTHING;

-- Política: cualquiera puede leer imágenes
CREATE POLICY "storage_public_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'productos');

-- Política: solo usuarios autenticados pueden subir imágenes
CREATE POLICY "storage_admin_upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'productos');

-- Política: solo usuarios autenticados pueden eliminar imágenes
CREATE POLICY "storage_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'productos');
