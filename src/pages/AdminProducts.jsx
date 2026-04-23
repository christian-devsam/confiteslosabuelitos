import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { motion } from "framer-motion";
import {
  Plus, Pencil, Trash2, X, Star, LogIn, Package, Upload, Tag
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { Link } from "react-router-dom";

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  category: "planta",
  images: [],
  care_light: "",
  care_water: "",
  size: "",
  stock: "",
  featured: false,
  indoor: false,
  outdoor: false,
  low_maintenance: false,
  pet_friendly: false,
  arboles_frutales: false,
  decoracion: false,
  on_sale: false,
  original_price: "",
};

const CATEGORY_LABELS = { planta: "Planta", macetero: "Macetero", tierra: "Tierra" };

function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(email, password);
    } catch {
      setError("Credenciales incorrectas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-6 py-24">
      <div className="text-center mb-8">
        <LogIn className="w-10 h-10 text-primary mx-auto mb-4" />
        <h1 className="font-heading text-2xl font-semibold">Acceso admin</h1>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label className="font-body text-sm">Email</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="font-body" />
        </div>
        <div className="space-y-2">
          <Label className="font-body text-sm">Contraseña</Label>
          <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="font-body" />
        </div>
        {error && <p className="text-sm text-destructive font-body">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-body">
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </form>
    </div>
  );
}

function ProductForm({ form, setForm, onSubmit, submitting, onClose, isEdit }) {
  const [uploadingImage, setUploadingImage] = useState(false);
  const { toast } = useToast();

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImage(true);
    const newUrls = [];
    for (const file of files) {
      const ext = file.name.split(".").pop();
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { data, error } = await supabase.storage
        .from("productos")
        .upload(filename, file, { upsert: true });
      if (error) {
        toast({ title: "Error al subir imagen", description: error.message, variant: "destructive" });
        continue;
      }
      const { data: { publicUrl } } = supabase.storage.from("productos").getPublicUrl(data.path);
      newUrls.push(publicUrl);
    }
    if (newUrls.length) {
      setForm((prev) => ({ ...prev, images: [...prev.images, ...newUrls] }));
    }
    setUploadingImage(false);
  };

  const removeImage = (idx) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
  };

  const toggle = (field) => setForm((prev) => ({ ...prev, [field]: !prev[field] }));

  return (
    <form onSubmit={onSubmit} className="space-y-5 mt-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2 md:col-span-2">
          <Label className="font-body text-sm">Nombre *</Label>
          <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="font-body" placeholder="Ej: Potus colgante" />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label className="font-body text-sm">Descripción</Label>
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="font-body" placeholder="Descripción del producto..." rows={3} />
        </div>

        <div className="space-y-2">
          <Label className="font-body text-sm">Precio (CLP) *</Label>
          <Input required type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="font-body" placeholder="5990" />
        </div>

        <div className="space-y-2">
          <Label className="font-body text-sm">Stock</Label>
          <Input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="font-body" placeholder="0" />
        </div>

        {/* Oferta */}
        <div className="space-y-2 md:col-span-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, on_sale: !prev.on_sale, original_price: prev.on_sale ? "" : prev.original_price }))}
              className={`px-3 py-1.5 rounded-full text-xs font-body font-medium border-2 transition-all ${
                form.on_sale
                  ? "border-red-400 bg-red-50 text-red-600"
                  : "border-border text-muted-foreground hover:border-red-300"
              }`}
            >
              🏷️ En oferta
            </button>
            {form.on_sale && (
              <div className="flex items-center gap-2 flex-1">
                <Label className="font-body text-xs text-muted-foreground shrink-0">Precio original:</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.original_price}
                  onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                  className="font-body text-sm h-8"
                  placeholder="Precio antes del descuento"
                />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label className="font-body text-sm">Categoría *</Label>
          <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
            <SelectTrigger className="font-body text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="planta">Planta</SelectItem>
              <SelectItem value="macetero">Macetero</SelectItem>
              <SelectItem value="tierra">Tierra</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="font-body text-sm">Tamaño</Label>
          <Select value={form.size} onValueChange={(v) => setForm({ ...form, size: v })}>
            <SelectTrigger className="font-body text-sm"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pequeño">Pequeño</SelectItem>
              <SelectItem value="mediano">Mediano</SelectItem>
              <SelectItem value="grande">Grande</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {form.category === "planta" && (
          <>
            <div className="space-y-2">
              <Label className="font-body text-sm">Luz</Label>
              <Select value={form.care_light} onValueChange={(v) => setForm({ ...form, care_light: v })}>
                <SelectTrigger className="font-body text-sm"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sol_directo">Sol directo</SelectItem>
                  <SelectItem value="luz_directa">Luz directa</SelectItem>
                  <SelectItem value="luz_indirecta">Luz indirecta</SelectItem>
                  <SelectItem value="sombra">Sombra</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="font-body text-sm">Riego</Label>
              <Select value={form.care_water} onValueChange={(v) => setForm({ ...form, care_water: v })}>
                <SelectTrigger className="font-body text-sm"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="frecuente">Frecuente</SelectItem>
                  <SelectItem value="moderado">Moderado</SelectItem>
                  <SelectItem value="bajo">Bajo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Imágenes múltiples */}
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center justify-between">
            <Label className="font-body text-sm">Imágenes del producto</Label>
            <label className="relative cursor-pointer">
              <Button type="button" variant="outline" size="sm" disabled={uploadingImage} asChild>
                <span className="font-body text-xs">
                  {uploadingImage ? (
                    <span className="flex items-center gap-1.5">
                      <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      Subiendo...
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      Subir imagen(es)
                    </span>
                  )}
                </span>
              </Button>
              <input
                type="file"
                accept="image/*"
                multiple
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleImageUpload}
              />
            </label>
          </div>

          {form.images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.images.map((url, idx) => (
                <div key={idx} className="relative group">
                  <img
                    src={url}
                    alt={`Imagen ${idx + 1}`}
                    className="w-20 h-20 object-cover rounded-lg border"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-0 left-0 right-0 text-center bg-black/50 text-white text-[9px] font-mono rounded-b-lg py-0.5">
                      principal
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {form.images.length === 0 && (
            <p className="text-xs font-body text-muted-foreground">
              La primera imagen que subas será la principal del producto.
            </p>
          )}
        </div>

        {/* Checkboxes */}
        <div className="md:col-span-2">
          <Label className="font-body text-sm block mb-3">Características</Label>
          <div className="flex flex-wrap gap-2">
            {[
              { key: "featured", label: "Destacado" },
              { key: "indoor", label: "Interior" },
              { key: "outdoor", label: "Exterior" },
              { key: "low_maintenance", label: "Fácil cuidado" },
              { key: "pet_friendly", label: "Pet friendly" },
              { key: "arboles_frutales", label: "Árbol frutal" },
              { key: "decoracion", label: "Decoración" },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => toggle(key)}
                className={`px-3 py-1.5 rounded-full text-xs font-body font-medium border-2 transition-all ${
                  form[key]
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <DialogFooter className="pt-2">
        <Button type="button" variant="ghost" onClick={onClose} className="font-body">Cancelar</Button>
        <Button type="submit" disabled={submitting} className="bg-primary text-primary-foreground hover:bg-primary/90 font-body">
          {submitting ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear producto"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoadingAuth, logout } = useAuth();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: isAuthenticated,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["featured-products"] });
      toast({ title: "Producto eliminado" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const openCreate = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    const existingImages = product.images?.length
      ? product.images
      : product.image_url
      ? [product.image_url]
      : [];
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price?.toString() || "",
      category: product.category || "planta",
      images: existingImages,
      care_light: product.care_light || "",
      care_water: product.care_water || "",
      size: product.size || "",
      stock: product.stock?.toString() || "",
      featured: product.featured || false,
      indoor: product.indoor || false,
      outdoor: product.outdoor || false,
      low_maintenance: product.low_maintenance || false,
      pet_friendly: product.pet_friendly || false,
      arboles_frutales: product.arboles_frutales || false,
      decoracion: product.decoracion || false,
      on_sale: product.on_sale || false,
      original_price: product.original_price?.toString() || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      name: form.name,
      description: form.description || null,
      price: form.price ? Number(form.price) : null,
      category: form.category,
      images: form.images,
      image_url: form.images[0] || null,
      care_light: form.care_light || null,
      care_water: form.care_water || null,
      size: form.size || null,
      stock: form.stock ? Number(form.stock) : 0,
      featured: form.featured,
      indoor: form.indoor,
      outdoor: form.outdoor,
      low_maintenance: form.low_maintenance,
      pet_friendly: form.pet_friendly,
      arboles_frutales: form.arboles_frutales,
      decoracion: form.decoracion,
      on_sale: form.on_sale,
      original_price: form.original_price ? Number(form.original_price) : null,
    };

    let error;
    if (editingProduct) {
      ({ error } = await supabase.from("products").update(payload).eq("id", editingProduct.id));
    } else {
      ({ error } = await supabase.from("products").insert(payload));
    }

    if (error) {
      toast({ title: "Error al guardar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: editingProduct ? "Producto actualizado" : "Producto creado" });
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["featured-products"] });
      setDialogOpen(false);
    }
    setSubmitting(false);
  };

  if (isLoadingAuth) {
    return <div className="max-w-5xl mx-auto px-6 py-12"><div className="h-32 bg-muted rounded-lg animate-pulse" /></div>;
  }

  if (!isAuthenticated) return <LoginForm />;

  const getThumb = (p) => p.images?.[0] || p.image_url || null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex items-center justify-between">
        <div>
          <span className="font-mono text-xs tracking-widest uppercase text-primary mb-3 block">Administración</span>
          <h1 className="font-heading text-4xl font-semibold tracking-tight">Productos</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/admin/pedidos">
            <Button variant="outline" className="font-body text-sm">
              <Package className="w-4 h-4 mr-2" />
              Pedidos
            </Button>
          </Link>
          <Link to="/admin/cupones">
            <Button variant="outline" className="font-body text-sm">
              <Tag className="w-4 h-4 mr-2" />
              Cupones
            </Button>
          </Link>
          <Button onClick={openCreate} className="bg-primary text-primary-foreground hover:bg-primary/90 font-body text-sm">
            <Plus className="w-4 h-4 mr-2" />
            Nuevo producto
          </Button>
          <Button variant="outline" onClick={logout} className="font-body text-sm">
            Salir
          </Button>
        </div>
      </motion.div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[4/5] bg-muted rounded-lg mb-3" />
              <div className="h-4 bg-muted rounded w-3/4 mb-1" />
              <div className="h-4 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed rounded-xl">
          <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="font-heading text-xl text-muted-foreground mb-2">Sin productos aún</p>
          <p className="font-body text-sm text-muted-foreground mb-6">Agrega tu primer producto para que aparezca en el catálogo</p>
          <Button onClick={openCreate} className="bg-primary text-primary-foreground hover:bg-primary/90 font-body">
            <Plus className="w-4 h-4 mr-2" />
            Agregar primer producto
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((product) => (
            <div key={product.id} className="group relative border rounded-xl overflow-hidden bg-card">
              <div className="aspect-[4/5] bg-muted overflow-hidden">
                {getThumb(product) ? (
                  <img src={getThumb(product)} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-10 h-10 text-muted-foreground/20" />
                  </div>
                )}
                {product.images?.length > 1 && (
                  <span className="absolute top-2 left-2 bg-black/50 text-white text-[10px] font-mono rounded-full px-1.5 py-0.5">
                    {product.images.length} fotos
                  </span>
                )}
              </div>
              <div className="p-3">
                <div className="flex items-start justify-between gap-1 mb-1">
                  <h3 className="font-heading text-sm font-semibold leading-tight line-clamp-2">{product.name}</h3>
                  {product.featured && <Star className="w-3.5 h-3.5 text-yellow-500 shrink-0 mt-0.5" />}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-primary font-semibold">
                    ${product.price?.toLocaleString("es-CL")}
                  </span>
                  <Badge variant="secondary" className="text-xs font-mono">
                    {CATEGORY_LABELS[product.category]}
                  </Badge>
                </div>
                <p className="font-body text-xs text-muted-foreground mt-1">Stock: {product.stock ?? 0}</p>
              </div>
              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-7 w-7 shadow-md"
                  onClick={() => openEdit(product)}
                >
                  <Pencil className="w-3 h-3" />
                </Button>
                <Button
                  size="icon"
                  variant="destructive"
                  className="h-7 w-7 shadow-md"
                  onClick={() => {
                    if (confirm(`¿Eliminar "${product.name}"?`)) {
                      deleteMutation.mutate(product.id);
                    }
                  }}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {editingProduct ? "Editar producto" : "Nuevo producto"}
            </DialogTitle>
          </DialogHeader>
          <ProductForm
            form={form}
            setForm={setForm}
            onSubmit={handleSubmit}
            submitting={submitting}
            onClose={() => setDialogOpen(false)}
            isEdit={!!editingProduct}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
