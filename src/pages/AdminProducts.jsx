import React, { useMemo, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Pencil, Trash2, X, Star, Upload, Eye, EyeOff, Search, FolderCog, ArrowUp, ArrowDown, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { AdminHeader } from "@/components/admin/AdminLayout";
import ProductImage from "@/components/products/ProductImage";
import { useCategories } from "@/lib/useCategories";
import { CLP, PRODUCT_TAGS, productImages } from "@/lib/siteConfig";

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  category: "",
  presentation: "",
  ingredients: "",
  allergens: "",
  images: [],
  stock: "",
  active: true,
  featured: false,
  on_sale: false,
  original_price: "",
  ...Object.fromEntries(PRODUCT_TAGS.map((t) => [t.key, false])),
};

async function uploadImages(files, toast) {
  const urls = [];
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: `${file.name} pesa más de 5 MB`, variant: "destructive" });
      continue;
    }
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `productos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { data, error } = await supabase.storage.from("productos").upload(path, file, { cacheControl: "31536000" });
    if (error) {
      toast({ title: "Error al subir imagen", description: error.message, variant: "destructive" });
      continue;
    }
    urls.push(supabase.storage.from("productos").getPublicUrl(data.path).data.publicUrl);
  }
  return urls;
}

const pill = (on, onClass = "border-primary bg-primary/10 text-primary") =>
  `px-3 py-1.5 rounded-full text-xs font-heading font-medium border-2 transition-all ${on ? onClass : "border-foreground/15 text-muted-foreground hover:border-foreground/40"}`;

// ─── Formulario de producto ─────────────────────────────────
function ProductForm({ form, setForm, categories, onSubmit, submitting, onClose, isEdit }) {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const toggle = (k) => setForm((prev) => ({ ...prev, [k]: !prev[k] }));

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setUploading(true);
    const urls = await uploadImages(files, toast);
    setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
    setUploading(false);
  };

  const moveImage = (idx, dir) =>
    setForm((prev) => {
      const imgs = [...prev.images];
      const j = idx + dir;
      if (j < 0 || j >= imgs.length) return prev;
      [imgs[idx], imgs[j]] = [imgs[j], imgs[idx]];
      return { ...prev, images: imgs };
    });

  return (
    <form onSubmit={onSubmit} className="space-y-5 mt-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 md:col-span-2">
          <Label>Nombre *</Label>
          <Input required value={form.name} onChange={set("name")} placeholder="Ej: Bombones de chocolate con manjar" />
        </div>

        <div className="space-y-1.5">
          <Label>Categoría *</Label>
          <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v }))}>
            <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>{c.emoji} {c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Presentación</Label>
          <Input value={form.presentation} onChange={set("presentation")} placeholder="Ej: Bolsa 250 g / Caja 12 unidades" />
        </div>

        <div className="space-y-1.5">
          <Label>Precio (CLP) *</Label>
          <Input required type="number" min="0" value={form.price} onChange={set("price")} placeholder="2990" />
        </div>

        <div className="space-y-1.5">
          <Label>Stock</Label>
          <Input type="number" min="0" value={form.stock} onChange={set("stock")} placeholder="0" />
        </div>

        <div className="md:col-span-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, on_sale: !p.on_sale, original_price: p.on_sale ? "" : p.original_price }))}
            className={pill(form.on_sale, "border-red-400 bg-red-50 text-red-600")}
          >
            🔥 En oferta
          </button>
          {form.on_sale && (
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <Label className="text-xs text-muted-foreground shrink-0">Precio antes:</Label>
              <Input type="number" min="0" required value={form.original_price} onChange={set("original_price")} className="h-9" placeholder="Precio normal" />
            </div>
          )}
          {form.on_sale && Number(form.original_price) > 0 && Number(form.price) >= Number(form.original_price) && (
            <p className="text-xs text-destructive w-full">El precio de oferta debe ser menor al precio anterior.</p>
          )}
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label>Descripción</Label>
          <Textarea value={form.description} onChange={set("description")} rows={3} placeholder="Cuéntale al cliente por qué este dulce es irresistible..." />
        </div>

        <div className="space-y-1.5">
          <Label>Ingredientes</Label>
          <Textarea value={form.ingredients} onChange={set("ingredients")} rows={2} placeholder="Opcional" />
        </div>
        <div className="space-y-1.5">
          <Label>Alérgenos</Label>
          <Textarea value={form.allergens} onChange={set("allergens")} rows={2} placeholder="Ej: Contiene leche, maní y soya" />
        </div>

        {/* Imágenes */}
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center justify-between">
            <Label>Fotos (la primera es la principal)</Label>
            <label className="relative cursor-pointer">
              <span className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full border-2 border-foreground/20 font-heading text-xs hover:bg-muted">
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                {uploading ? "Subiendo..." : "Subir fotos"}
              </span>
              <input type="file" accept="image/*" multiple disabled={uploading} className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleUpload} />
            </label>
          </div>
          {form.images.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {form.images.map((url, idx) => (
                <div key={url} className="relative group">
                  <img src={url} alt={`Foto ${idx + 1}`} className={`w-24 h-24 object-cover rounded-xl border-2 ${idx === 0 ? "border-primary" : "border-transparent"}`} />
                  <div className="absolute inset-x-0 bottom-0 flex justify-between p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button type="button" onClick={() => moveImage(idx, -1)} className="bg-white/90 rounded-full p-0.5" aria-label="Mover a la izquierda"><ArrowUp className="w-3 h-3 -rotate-90" /></button>
                    <button type="button" onClick={() => moveImage(idx, 1)} className="bg-white/90 rounded-full p-0.5" aria-label="Mover a la derecha"><ArrowDown className="w-3 h-3 -rotate-90" /></button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, images: p.images.filter((_, i) => i !== idx) }))}
                    className="absolute -top-2 -right-2 bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center"
                    aria-label="Quitar foto"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Sin fotos: se mostrará el emoji de la categoría. Máx. 5 MB por foto.</p>
          )}
        </div>

        <div className="md:col-span-2 space-y-2">
          <Label className="block">Visibilidad y etiquetas</Label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => toggle("active")} className={pill(form.active, "border-emerald-500 bg-emerald-50 text-emerald-700")}>
              {form.active ? "👁 Visible en tienda" : "🙈 Oculto"}
            </button>
            <button type="button" onClick={() => toggle("featured")} className={pill(form.featured, "border-amber-400 bg-amber-50 text-amber-700")}>
              ⭐ Favorito (portada)
            </button>
            {PRODUCT_TAGS.map((t) => (
              <button key={t.key} type="button" onClick={() => toggle(t.key)} className={pill(form[t.key])}>
                {t.emoji} {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <DialogFooter className="pt-2 gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={submitting || uploading} className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-6">
          {submitting ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear producto"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// ─── Gestor de categorías ──────────────────────────────────
const slugify = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function CategoryManager({ open, onOpenChange }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { categories } = useCategories({ includeInactive: true });
  const [editing, setEditing] = useState(null); // objeto categoría o {} para nueva
  const [saving, setSaving] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["categories"] });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: editing.name.trim(),
      description: editing.description || null,
      emoji: editing.emoji || "🍬",
      color: editing.color || "#f43f7a",
      image_url: editing.image_url || null,
      sort_order: Number(editing.sort_order) || 0,
      active: editing.active ?? true,
    };
    const { error } = editing.slug
      ? await supabase.from("categories").update(payload).eq("slug", editing.slug)
      : await supabase.from("categories").insert({ ...payload, slug: slugify(editing.name) });
    setSaving(false);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    toast({ title: "Categoría guardada" });
    setEditing(null);
    refresh();
  };

  const remove = async (c) => {
    if (!confirm(`¿Eliminar la categoría "${c.name}"? Los productos quedarán sin categoría.`)) return;
    const { error } = await supabase.from("categories").delete().eq("slug", c.slug);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    refresh();
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const uploadCover = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const [url] = await uploadImages(files.slice(0, 1), toast);
    if (url) setEditing((p) => ({ ...p, image_url: url }));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setEditing(null); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Categorías</DialogTitle>
        </DialogHeader>

        {editing ? (
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <div className="space-y-1.5">
                <Label>Emoji</Label>
                <Input value={editing.emoji || ""} onChange={(e) => setEditing({ ...editing, emoji: e.target.value })} className="text-center text-xl" maxLength={4} />
              </div>
              <div className="space-y-1.5">
                <Label>Nombre *</Label>
                <Input required value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Descripción corta</Label>
              <Input value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Color de la tarjeta</Label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={editing.color || "#f43f7a"} onChange={(e) => setEditing({ ...editing, color: e.target.value })} className="w-12 h-10 rounded-lg border cursor-pointer" />
                  <span className="font-mono text-xs">{editing.color}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Orden</Label>
                <Input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Foto de portada (opcional, reemplaza al emoji)</Label>
              <div className="flex items-center gap-3">
                {editing.image_url && <img src={editing.image_url} alt="" className="w-16 h-16 rounded-xl object-cover" />}
                <label className="relative cursor-pointer inline-flex items-center gap-1.5 px-3 h-9 rounded-full border-2 border-foreground/20 font-heading text-xs hover:bg-muted">
                  <Upload className="w-3.5 h-3.5" /> Subir
                  <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={uploadCover} />
                </label>
                {editing.image_url && (
                  <button type="button" className="text-xs text-destructive" onClick={() => setEditing({ ...editing, image_url: null })}>Quitar</button>
                )}
              </div>
            </div>
            <button type="button" onClick={() => setEditing({ ...editing, active: !(editing.active ?? true) })} className={pill(editing.active ?? true, "border-emerald-500 bg-emerald-50 text-emerald-700")}>
              {editing.active ?? true ? "👁 Visible" : "🙈 Oculta"}
            </button>
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Volver</Button>
              <Button type="submit" disabled={saving} className="rounded-full">{saving ? "Guardando..." : "Guardar"}</Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="space-y-2">
            {categories.map((c) => (
              <div key={c.slug} className={`flex items-center gap-3 p-2 pr-3 rounded-2xl border ${c.active ? "" : "opacity-50"}`}>
                <span className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: c.color }}>{c.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-semibold leading-tight">{c.name}</p>
                  <p className="font-body text-xs text-muted-foreground truncate">{c.description}</p>
                </div>
                <button onClick={() => setEditing(c)} className="p-1.5 hover:bg-muted rounded-full" aria-label="Editar"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => remove(c)} className="p-1.5 hover:bg-muted rounded-full text-destructive" aria-label="Eliminar"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <Button onClick={() => setEditing({ emoji: "🍬", color: "#f43f7a", sort_order: categories.length + 1, active: true })} className="w-full rounded-full mt-2">
              <Plus className="w-4 h-4 mr-1" /> Nueva categoría
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Página ────────────────────────────────────────────────
export default function AdminProducts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { categories, bySlug } = useCategories({ includeInactive: true });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["product"] });
  };

  const quickUpdate = async (product, patch) => {
    queryClient.setQueryData(["admin-products"], (old = []) => old.map((p) => (p.id === product.id ? { ...p, ...patch } : p)));
    const { error } = await supabase.from("products").update(patch).eq("id", product.id);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    invalidate();
  };

  const remove = async (product) => {
    if (!confirm(`¿Eliminar "${product.name}"? Si solo quieres esconderlo, usa el ojito.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    toast({ title: "Producto eliminado" });
    invalidate();
  };

  const openCreate = () => {
    setEditingProduct(null);
    setForm({ ...EMPTY_FORM, category: catFilter !== "all" ? catFilter : categories[0]?.slug || "" });
    setDialogOpen(true);
  };

  const openEdit = (p) => {
    setEditingProduct(p);
    setForm({
      ...EMPTY_FORM,
      ...Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, p[k] ?? EMPTY_FORM[k]])),
      price: p.price?.toString() ?? "",
      stock: p.stock?.toString() ?? "",
      original_price: p.original_price?.toString() ?? "",
      category: p.category ?? "",
      images: productImages(p),
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category) return toast({ title: "Elige una categoría", variant: "destructive" });
    if (form.on_sale && Number(form.price) >= Number(form.original_price)) {
      return toast({ title: "Revisa la oferta", description: "El precio de oferta debe ser menor al anterior.", variant: "destructive" });
    }
    setSubmitting(true);
    const payload = {
      name: form.name.trim(),
      description: form.description || null,
      price: Number(form.price),
      category: form.category,
      presentation: form.presentation || null,
      ingredients: form.ingredients || null,
      allergens: form.allergens || null,
      images: form.images,
      image_url: form.images[0] || null,
      stock: form.stock ? Number(form.stock) : 0,
      active: form.active,
      featured: form.featured,
      on_sale: form.on_sale,
      original_price: form.on_sale && form.original_price ? Number(form.original_price) : null,
      ...Object.fromEntries(PRODUCT_TAGS.map((t) => [t.key, !!form[t.key]])),
    };

    const { error } = editingProduct
      ? await supabase.from("products").update(payload).eq("id", editingProduct.id)
      : await supabase.from("products").insert(payload);

    setSubmitting(false);
    if (error) return toast({ title: "Error al guardar", description: error.message, variant: "destructive" });
    toast({ title: editingProduct ? "Producto actualizado ✨" : "Producto creado 🍬" });
    invalidate();
    setDialogOpen(false);
  };

  const filtered = useMemo(() => {
    let r = products;
    if (catFilter !== "all") r = r.filter((p) => (catFilter === "none" ? !p.category : p.category === catFilter));
    if (search.trim()) r = r.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    return r;
  }, [products, catFilter, search]);

  return (
    <div>
      <AdminHeader title="Productos">
        <Button variant="outline" onClick={() => setCatsOpen(true)} className="rounded-full">
          <FolderCog className="w-4 h-4 mr-2" /> Categorías
        </Button>
        <Button onClick={openCreate} className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full">
          <Plus className="w-4 h-4 mr-2" /> Nuevo producto
        </Button>
      </AdminHeader>

      <div className="flex flex-wrap gap-2 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
            className="h-10 pl-9 pr-3 rounded-full border-2 border-foreground/15 bg-white font-body text-sm w-56 focus:outline-none focus:border-primary"
          />
        </div>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-52 h-10 rounded-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {categories.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.emoji} {c.name}</SelectItem>)}
            <SelectItem value="none">Sin categoría</SelectItem>
          </SelectContent>
        </Select>
        <span className="self-center font-body text-sm text-muted-foreground ml-auto">{filtered.length} productos</span>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-20 bg-muted rounded-2xl animate-pulse" />)}</div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed rounded-3xl">
          <span className="text-6xl block mb-3">🫙</span>
          <p className="font-heading text-xl mb-1">Aún no hay productos</p>
          <p className="font-body text-sm text-muted-foreground mb-6">Agrega el primero para que aparezca en la tienda.</p>
          <Button onClick={openCreate} className="rounded-full"><Plus className="w-4 h-4 mr-2" /> Agregar producto</Button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border-2 border-foreground/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-body min-w-[760px]">
              <thead className="bg-muted/60 font-heading text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left p-3">Producto</th>
                  <th className="text-left p-3">Categoría</th>
                  <th className="text-right p-3">Precio</th>
                  <th className="text-center p-3">Stock</th>
                  <th className="text-center p-3">Visible</th>
                  <th className="text-center p-3">Favorito</th>
                  <th className="p-3 w-24" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const cat = bySlug[p.category];
                  return (
                    <tr key={p.id} className={`border-t hover:bg-muted/30 ${p.active ? "" : "opacity-60"}`}>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted shrink-0">
                            <ProductImage src={productImages(p)[0]} alt={p.name} category={cat} />
                          </div>
                          <div className="min-w-0">
                            <button onClick={() => openEdit(p)} className="font-heading font-semibold text-left hover:text-primary line-clamp-1">{p.name}</button>
                            <p className="text-xs text-muted-foreground">
                              {p.presentation}
                              {p.on_sale && <span className="ml-1 text-red-600 font-semibold">· 🔥 oferta</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-xs">{cat ? `${cat.emoji} ${cat.name}` : <span className="text-destructive">Sin categoría</span>}</td>
                      <td className="p-3 text-right font-heading font-semibold">{CLP(p.price)}</td>
                      <td className="p-3">
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.stock}
                          key={`${p.id}-${p.stock}`}
                          onBlur={(e) => {
                            const v = Math.max(0, Number(e.target.value) || 0);
                            if (v !== p.stock) quickUpdate(p, { stock: v });
                          }}
                          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                          className={`w-20 mx-auto block text-center h-9 rounded-xl border-2 font-heading ${p.stock === 0 ? "border-destructive/40 text-destructive" : p.stock <= 5 ? "border-amber-300" : "border-foreground/10"}`}
                          aria-label={`Stock de ${p.name}`}
                        />
                      </td>
                      <td className="p-3 text-center">
                        <button onClick={() => quickUpdate(p, { active: !p.active })} className="p-2 rounded-full hover:bg-muted" aria-label={p.active ? "Ocultar" : "Mostrar"}>
                          {p.active ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                      </td>
                      <td className="p-3 text-center">
                        <button onClick={() => quickUpdate(p, { featured: !p.featured })} className="p-2 rounded-full hover:bg-muted" aria-label="Favorito">
                          <Star className={`w-4 h-4 ${p.featured ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => openEdit(p)} className="p-2 rounded-full hover:bg-muted" aria-label="Editar"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => remove(p)} className="p-2 rounded-full hover:bg-muted text-destructive" aria-label="Eliminar"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{editingProduct ? "Editar producto" : "Nuevo producto"}</DialogTitle>
          </DialogHeader>
          <ProductForm
            form={form}
            setForm={setForm}
            categories={categories}
            onSubmit={handleSubmit}
            submitting={submitting}
            onClose={() => setDialogOpen(false)}
            isEdit={!!editingProduct}
          />
        </DialogContent>
      </Dialog>

      <CategoryManager open={catsOpen} onOpenChange={setCatsOpen} />
    </div>
  );
}
