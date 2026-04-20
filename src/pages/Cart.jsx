import React, { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Minus, Plus, ShoppingBag, ArrowLeft, CheckCircle, CreditCard, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCart } from "../components/layout/AppLayout";
import { useToast } from "@/components/ui/use-toast";
import { getShippingCost } from "@/lib/shippingCosts";

const WHATSAPP_URL = "https://api.whatsapp.com/send/?phone=56931495038";
const MERCADOPAGO_LINK = "https://mpago.la/2VG9JhM";

export default function Cart() {
  const { cart, removeFromCart, updateQuantity, clearCart, cartTotal } = useCart();
  const { toast } = useToast();
  const [step, setStep] = useState("cart");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    customer_address: "",
    delivery_method: "retiro_local",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("mercadopago");
  const [shippingInfo, setShippingInfo] = useState({ cost: 0, comuna: null, zona: null });

  const orderTotal = cartTotal + shippingInfo.cost;

  const handleAddressChange = (address) => {
    setForm((prev) => ({ ...prev, customer_address: address }));
    if (form.delivery_method === "despacho_puente_alto") {
      setShippingInfo(getShippingCost(address));
    }
  };

  const handleDeliveryChange = (v) => {
    setForm((prev) => ({ ...prev, delivery_method: v }));
    if (v === "retiro_local") {
      setShippingInfo({ cost: 0, comuna: null, zona: null });
    } else {
      setShippingInfo(getShippingCost(form.customer_address));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const orderData = {
      ...form,
      items: cart.map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        price: item.price,
      })),
      total: orderTotal,
      status: "pendiente",
    };

    const { data: order, error } = await supabase
      .from("orders")
      .insert(orderData)
      .select()
      .single();

    if (error) {
      toast({ title: "Error al procesar el pedido", description: error.message, variant: "destructive" });
      setSubmitting(false);
      return;
    }

    clearCart();

    if (paymentMethod === "mercadopago") {
      window.open(MERCADOPAGO_LINK, "_blank");
    } else {
      const items = order.items?.map(i => `• ${i.product_name} x${i.quantity}`).join("\n") || "";
      const msg = encodeURIComponent(
        `Hola Camila! 🌿 Quiero hacer un pedido:\n\n${items}\n\nSubtotal: $${cartTotal.toLocaleString("es-CL")} CLP\nEnvío: $${shippingInfo.cost.toLocaleString("es-CL")} CLP\nTotal: $${orderTotal.toLocaleString("es-CL")} CLP\nNombre: ${form.customer_name}\nTeléfono: ${form.customer_phone}\nEntrega: ${form.delivery_method === "retiro_local" ? "Retiro en tienda" : "Despacho a " + form.customer_address}`
      );
      window.open(`${WHATSAPP_URL}&text=${msg}`, "_blank");
    }

    setStep("success");
    setSubmitting(false);
  };

  if (step === "success") {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <CheckCircle className="w-16 h-16 text-primary mx-auto mb-6" />
          <h1 className="font-heading text-3xl font-semibold mb-4">¡Pedido recibido!</h1>
          <p className="font-body text-muted-foreground mb-8 leading-relaxed">
            {paymentMethod === "mercadopago"
              ? "Se abrió MercadoPago para completar tu pago. ¡Gracias por tu compra en Plantas de Camila! 🌿"
              : "Se abrió WhatsApp para coordinar tu pedido con Camila. ¡Gracias! 🌿"}
          </p>
          <Link to="/catalogo">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
              Seguir comprando
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <ShoppingBag className="w-16 h-16 text-muted-foreground/30 mx-auto mb-6" />
        <h1 className="font-heading text-3xl font-semibold mb-4">Carrito vacío</h1>
        <p className="font-body text-muted-foreground mb-8">Explora nuestro catálogo y agrega productos</p>
        <Link to="/catalogo">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
            Ver catálogo
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Link to="/catalogo" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground font-body text-sm mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Seguir comprando
      </Link>

      <h1 className="font-heading text-4xl font-semibold tracking-tight mb-10">
        {step === "cart" ? "Tu carrito" : "Finalizar pedido"}
      </h1>

      {step === "cart" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-4">
            <AnimatePresence>
              {cart.map((item) => (
                <motion.div
                  key={item.product_id}
                  layout
                  exit={{ opacity: 0, x: -20 }}
                  className="flex gap-4 p-4 border rounded-lg bg-card"
                >
                  <div className="w-20 h-20 rounded-md overflow-hidden bg-muted shrink-0">
                    {item.image_url && (
                      <img src={item.image_url} alt={item.product_name} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-base font-medium truncate">{item.product_name}</h3>
                    <p className="font-body text-sm text-muted-foreground">${item.price?.toLocaleString("es-CL")} c/u</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.product_id, item.quantity - 1)}>
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="font-mono text-sm w-6 text-center">{item.quantity}</span>
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.product_id, item.quantity + 1)}>
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeFromCart(item.product_id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <span className="font-heading text-base font-semibold">${(item.price * item.quantity).toLocaleString("es-CL")}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="border rounded-lg p-6 bg-card h-fit sticky top-24">
            <h3 className="font-heading text-lg font-semibold mb-6">Resumen</h3>
            <div className="space-y-3 mb-6">
              {cart.map((item) => (
                <div key={item.product_id} className="flex justify-between font-body text-sm">
                  <span className="text-muted-foreground truncate mr-2">{item.product_name} x{item.quantity}</span>
                  <span>${(item.price * item.quantity).toLocaleString("es-CL")}</span>
                </div>
              ))}
            </div>
            <div className="border-t pt-4 flex justify-between">
              <span className="font-heading text-lg font-semibold">Total</span>
              <span className="font-heading text-lg font-semibold text-primary">${cartTotal.toLocaleString("es-CL")}</span>
            </div>
            <Button onClick={() => setStep("checkout")} className="w-full mt-6 bg-primary text-primary-foreground hover:bg-primary/90 font-body">
              Continuar
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-body text-sm">Nombre *</Label>
                <Input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">Teléfono *</Label>
                <Input required value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">Email</Label>
                <Input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="font-body" />
              </div>
            </div>

            <div className="space-y-3">
              <Label className="font-body text-sm">Método de entrega</Label>
              <RadioGroup value={form.delivery_method} onValueChange={handleDeliveryChange}>
                <div className="flex items-center gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/50">
                  <RadioGroupItem value="retiro_local" id="retiro" />
                  <Label htmlFor="retiro" className="font-body text-sm cursor-pointer flex-1">
                    <span className="font-medium">Retiro en tienda</span>
                    <span className="block text-xs text-muted-foreground mt-0.5">Puente Alto · Sin costo</span>
                  </Label>
                </div>
                <div className="flex items-center gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/50">
                  <RadioGroupItem value="despacho_puente_alto" id="despacho" />
                  <Label htmlFor="despacho" className="font-body text-sm cursor-pointer flex-1">
                    <span className="font-medium">Despacho a domicilio</span>
                    <span className="block text-xs text-muted-foreground mt-0.5">Región Metropolitana · costo según comuna</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {form.delivery_method === "despacho_puente_alto" && (
              <div className="space-y-2">
                <Label className="font-body text-sm">Dirección de entrega *</Label>
                <Input
                  required
                  placeholder="Ej: Av. Las Condes 1234, Las Condes"
                  value={form.customer_address}
                  onChange={(e) => handleAddressChange(e.target.value)}
                  className="font-body"
                />
                {form.customer_address && (
                  <div className={`flex items-center justify-between text-xs font-body rounded-lg px-3 py-2 mt-1 ${
                    shippingInfo.cost === 0 ? "bg-green-50 text-green-700" : "bg-accent/50 text-accent-foreground"
                  }`}>
                    <span>{shippingInfo.zona || "Ingresa tu comuna para calcular el envío"}</span>
                    <span className="font-semibold">
                      {shippingInfo.cost === 0 ? "Sin costo" : `+$${shippingInfo.cost.toLocaleString("es-CL")}`}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label className="font-body text-sm">Notas adicionales</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="font-body" placeholder="Indicaciones especiales..." />
            </div>
          </div>

          <div className="border rounded-lg p-6 bg-card h-fit sticky top-24">
            <h3 className="font-heading text-lg font-semibold mb-4">Resumen</h3>
            <div className="space-y-2 mb-4">
              {cart.map((item) => (
                <div key={item.product_id} className="flex justify-between font-body text-sm">
                  <span className="text-muted-foreground truncate mr-2">{item.product_name} x{item.quantity}</span>
                  <span>${(item.price * item.quantity).toLocaleString("es-CL")}</span>
                </div>
              ))}
            </div>
            <div className="border-t pt-4 space-y-2 mb-6">
              <div className="flex justify-between font-body text-sm text-muted-foreground">
                <span>Subtotal</span>
                <span>${cartTotal.toLocaleString("es-CL")}</span>
              </div>
              {form.delivery_method === "despacho_puente_alto" && (
                <div className="flex justify-between font-body text-sm text-muted-foreground">
                  <span>Envío{shippingInfo.comuna ? ` (${shippingInfo.comuna})` : ""}</span>
                  <span>{shippingInfo.cost === 0 ? "Gratis" : `$${shippingInfo.cost.toLocaleString("es-CL")}`}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t">
                <span className="font-heading text-lg font-semibold">Total</span>
                <span className="font-heading text-lg font-semibold text-primary">${orderTotal.toLocaleString("es-CL")}</span>
              </div>
            </div>
            <div className="mb-4">
              <p className="font-body text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">Método de pago</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("mercadopago")}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-xs font-body font-medium transition-all ${
                    paymentMethod === "mercadopago"
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  MercadoPago
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("whatsapp")}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-xs font-body font-medium transition-all ${
                    paymentMethod === "whatsapp"
                      ? "border-green-500 bg-green-50 text-green-700"
                      : "border-border text-muted-foreground hover:border-green-400"
                  }`}
                >
                  <MessageCircle className="w-5 h-5" />
                  WhatsApp
                </button>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className={`w-full font-body ${
              paymentMethod === "mercadopago"
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-green-600 text-white hover:bg-green-700"
            }`}>
              {submitting ? "Procesando..." : paymentMethod === "mercadopago" ? "Pagar con MercadoPago" : "Pedir por WhatsApp"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setStep("cart")} className="w-full mt-2 font-body text-sm">
              Volver al carrito
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
