import React, { useState, useEffect, lazy, Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Trash2, Minus, Plus, ArrowLeft, CreditCard, Tag, X, Store, Truck, Loader2, PartyPopper, AlertCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart, WhatsAppIcon } from "../components/layout/AppLayout";
import ProductImage from "../components/products/ProductImage";
import { useToast } from "@/components/ui/use-toast";
import { useCategories } from "@/lib/useCategories";
import { CLP, SITE, fullAddress, whatsappLink } from "@/lib/siteConfig";

const AddressMapPicker = lazy(() => import("@/components/checkout/AddressMapPicker"));

const EMPTY_SHIPPING = { cost: 0, comuna: null, zona: null };

const optionClass = (active) =>
  `flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all text-left w-full ${
    active ? "border-primary bg-primary/5 shadow-[3px_3px_0_0_hsl(var(--primary))]" : "border-foreground/15 hover:border-foreground/40 bg-white"
  }`;

function fireConfetti() {
  confetti({ particleCount: 140, spread: 90, origin: { y: 0.5 }, disableForReducedMotion: true });
}

function ResultScreen({ emoji, title, children }) {
  return (
    <div className="max-w-xl mx-auto px-6 py-20 text-center">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-10 sticker">
        <span className="text-7xl block mb-4">{emoji}</span>
        <h1 className="font-heading text-3xl font-bold mb-3">{title}</h1>
        {children}
      </motion.div>
    </div>
  );
}

function Summary({ children }) {
  return (
    <div className="bg-white rounded-3xl p-6 sticker h-fit lg:sticky lg:top-32">
      <h3 className="font-heading text-xl font-bold mb-4">Resumen</h3>
      {children}
    </div>
  );
}

export default function Cart() {
  const { cart, removeFromCart, updateQuantity, clearCart, cartTotal } = useCart();
  const { bySlug } = useCategories();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const paymentReturn = params.get("pago");

  const [step, setStep] = useState("cart"); // cart | checkout | success
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { orderId, method, mpError }

  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    customer_address: "",
    delivery_method: "retiro_local",
    notes: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("mercadopago");
  const [shippingInfo, setShippingInfo] = useState(EMPTY_SHIPPING);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  const isDelivery = form.delivery_method === "despacho_domicilio";
  const shippingCost = isDelivery ? shippingInfo.cost : 0;
  const discountAmount = appliedCoupon ? Math.round((cartTotal * appliedCoupon.percent) / 100) : 0;
  const orderTotal = cartTotal + shippingCost - discountAmount;

  useEffect(() => {
    if (paymentReturn === "exitoso") {
      clearCart();
      fireConfetti();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentReturn]);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError("");
    const { data: percent, error } = await supabase.rpc("validate_discount_code", { p_code: couponInput.trim() });
    setCouponLoading(false);
    if (error || !percent) {
      setCouponError("Código inválido, expirado o sin usos disponibles");
      return;
    }
    setAppliedCoupon({ code: couponInput.trim().toUpperCase(), percent });
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  };

  const setDelivery = (method) => {
    setForm((prev) => ({ ...prev, delivery_method: method, customer_address: "" }));
    setShippingInfo(EMPTY_SHIPPING);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isDelivery && (!form.customer_address || !shippingInfo.comuna)) {
      toast({
        title: shippingInfo.zona === "fuera_de_cobertura" ? "Dirección fuera de cobertura" : "Busca tu dirección en el mapa",
        description: shippingInfo.zona === "fuera_de_cobertura" ? "Solo despachamos en la Región Metropolitana." : "Escribe calle, número y comuna y presiona la lupa.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    const orderId = crypto.randomUUID();
    const orderItems = cart.map((i) => ({
      product_id: i.product_id,
      product_name: i.product_name,
      quantity: i.quantity,
      price: i.price,
    }));

    // Los montos definitivos se recalculan en la base de datos (trigger prepare_order).
    const { error: orderError } = await supabase.from("orders").insert({
      id: orderId,
      customer_name: form.customer_name.trim(),
      customer_phone: form.customer_phone.trim(),
      customer_email: form.customer_email.trim() || null,
      customer_address: isDelivery ? `${form.customer_address}${shippingInfo.comuna ? ` (${shippingInfo.comuna})` : ""}` : null,
      delivery_method: form.delivery_method,
      payment_method: paymentMethod,
      notes: form.notes.trim() || null,
      items: orderItems,
      shipping_cost: shippingCost,
      discount_code: appliedCoupon?.code || null,
    });

    if (orderError) {
      toast({ title: "No pudimos crear tu pedido", description: orderError.message, variant: "destructive" });
      setSubmitting(false);
      return;
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "purchase",
      ecommerce: {
        transaction_id: orderId,
        value: orderTotal,
        currency: "CLP",
        items: orderItems.map((i) => ({ item_id: i.product_id, item_name: i.product_name, price: i.price, quantity: i.quantity })),
      },
    });

    const shortId = orderId.slice(0, 8).toUpperCase();

    if (paymentMethod === "whatsapp") {
      const lines = orderItems.map((i) => `• ${i.product_name} x${i.quantity} — ${CLP(i.price * i.quantity)}`).join("\n");
      const msg =
        `¡Hola Los Abuelitos! 🍬 Quiero confirmar mi pedido *#${shortId}*:\n\n${lines}\n\n` +
        `Subtotal: ${CLP(cartTotal)}\n` +
        (shippingCost ? `Envío: ${CLP(shippingCost)}\n` : "") +
        (discountAmount ? `Descuento (${appliedCoupon.code}): -${CLP(discountAmount)}\n` : "") +
        `*Total: ${CLP(orderTotal)}*\n\n` +
        `Nombre: ${form.customer_name}\nTeléfono: ${form.customer_phone}\n` +
        `Entrega: ${isDelivery ? `Despacho a ${form.customer_address}` : `Retiro en tienda (${SITE.address})`}` +
        (form.notes ? `\nNotas: ${form.notes}` : "");
      window.open(whatsappLink(msg), "_blank");
      clearCart();
      setResult({ orderId, method: "whatsapp" });
      setStep("success");
      setSubmitting(false);
      fireConfetti();
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("create-mp-preference", { body: { order_id: orderId } });
      if (error || !data?.init_point) throw error || new Error(data?.error || "Sin init_point");
      // El carrito se vacía al volver con ?pago=exitoso (si el pago falla, sigue disponible).
      window.location.href = data.init_point;
    } catch (err) {
      console.error("MercadoPago:", err);
      clearCart();
      setResult({ orderId, method: "mercadopago", mpError: true });
      setStep("success");
      setSubmitting(false);
    }
  };

  // ── Vuelta desde MercadoPago ──────────────────────────────
  if (paymentReturn) {
    const clear = () => setParams({}, { replace: true });
    if (paymentReturn === "exitoso") {
      return (
        <ResultScreen emoji="🎉" title="¡Pago recibido!">
          <p className="font-body text-muted-foreground mb-8">
            Gracias por tu compra. Te contactaremos por WhatsApp para coordinar la entrega. ¡Que lo disfrutes!
          </p>
          <Link to="/catalogo" onClick={clear} className="inline-flex bg-primary text-white font-heading px-6 h-12 items-center rounded-full sticker sticker-hover">
            Seguir comprando
          </Link>
        </ResultScreen>
      );
    }
    return (
      <ResultScreen emoji={paymentReturn === "pendiente" ? "⏳" : "😕"} title={paymentReturn === "pendiente" ? "Pago pendiente" : "El pago no se completó"}>
        <p className="font-body text-muted-foreground mb-8">
          {paymentReturn === "pendiente"
            ? "Tu pago está en proceso. Te avisaremos apenas se confirme."
            : "No te preocupes, tu carrito sigue aquí. Puedes intentarlo otra vez o pedir por WhatsApp."}
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button onClick={clear} className="inline-flex bg-primary text-white font-heading px-6 h-12 items-center rounded-full sticker sticker-hover">
            Volver al carrito
          </button>
          <a href={whatsappLink("¡Hola! Tuve un problema al pagar mi pedido en la web 🍬")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] text-white font-heading px-6 h-12 rounded-full sticker sticker-hover">
            <WhatsAppIcon className="w-4 h-4" /> WhatsApp
          </a>
        </div>
      </ResultScreen>
    );
  }

  // ── Pedido creado ─────────────────────────────────────────
  if (step === "success" && result) {
    const shortId = result.orderId.slice(0, 8).toUpperCase();
    return (
      <ResultScreen emoji={result.mpError ? "🙈" : "🍬"} title={result.mpError ? "Pedido guardado" : "¡Pedido recibido!"}>
        <p className="font-body text-sm text-muted-foreground mb-2">Número de pedido</p>
        <p className="font-heading text-2xl font-bold tracking-widest mb-5">#{shortId}</p>
        <p className="font-body text-muted-foreground mb-8 leading-relaxed">
          {result.mpError
            ? "Guardamos tu pedido, pero no pudimos conectar con MercadoPago. Escríbenos por WhatsApp y coordinamos el pago."
            : "Se abrió WhatsApp con el detalle de tu pedido. Envía el mensaje y te confirmamos en un ratito. ¡Gracias!"}
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          {result.mpError && (
            <a href={whatsappLink(`¡Hola! Quiero pagar mi pedido #${shortId} 🍬`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] text-white font-heading px-6 h-12 rounded-full sticker sticker-hover">
              <WhatsAppIcon className="w-4 h-4" /> Coordinar pago
            </a>
          )}
          <Link to="/catalogo" className="inline-flex bg-primary text-white font-heading px-6 h-12 items-center rounded-full sticker sticker-hover">
            Seguir comprando
          </Link>
        </div>
      </ResultScreen>
    );
  }

  if (cart.length === 0) {
    return (
      <ResultScreen emoji="🫙" title="Tu frasco está vacío">
        <p className="font-body text-muted-foreground mb-8">Llénalo con chocolates, gomitas y todo lo que se te antoje.</p>
        <Link to="/catalogo" className="inline-flex bg-primary text-white font-heading px-6 h-12 items-center rounded-full sticker sticker-hover">
          Ver dulces
        </Link>
      </ResultScreen>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <Link to="/catalogo" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground font-heading text-sm mb-6">
        <ArrowLeft className="w-4 h-4" /> Seguir comprando
      </Link>

      <div className="flex items-center gap-3 mb-8 font-heading">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mr-auto">{step === "cart" ? "Tu carrito" : "Finalizar pedido"}</h1>
        <span className={`hidden sm:inline px-3 py-1 rounded-full text-sm ${step === "cart" ? "bg-foreground text-background" : "bg-muted"}`}>1. Carrito</span>
        <span className={`hidden sm:inline px-3 py-1 rounded-full text-sm ${step === "checkout" ? "bg-foreground text-background" : "bg-muted"}`}>2. Datos y pago</span>
      </div>

      {step === "cart" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3">
            <AnimatePresence initial={false}>
              {cart.map((item) => (
                <motion.div
                  key={item.product_id}
                  layout
                  exit={{ opacity: 0, x: -40 }}
                  className="flex gap-4 p-3 sm:p-4 rounded-3xl bg-white border-2 border-foreground/10"
                >
                  <Link to={`/producto/${item.product_id}`} className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-muted shrink-0">
                    <ProductImage src={item.image_url} alt={item.product_name} category={bySlug[item.category]} />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-lg font-semibold leading-tight truncate">{item.product_name}</h3>
                    <p className="font-body text-sm text-muted-foreground">{CLP(item.price)} c/u</p>
                    <div className="flex items-center mt-2 bg-muted rounded-full w-fit">
                      <button className="w-8 h-8 flex items-center justify-center" onClick={() => updateQuantity(item.product_id, item.quantity - 1)} aria-label="Restar">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-heading w-6 text-center">{item.quantity}</span>
                      <button
                        className="w-8 h-8 flex items-center justify-center disabled:opacity-30"
                        onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                        disabled={typeof item.stock === "number" && item.stock > 0 && item.quantity >= item.stock}
                        aria-label="Sumar"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <button className="text-muted-foreground hover:text-destructive p-1" onClick={() => removeFromCart(item.product_id)} aria-label="Quitar">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <span className="font-heading text-lg font-bold">{CLP(item.price * item.quantity)}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <Summary>
            <div className="flex justify-between font-body text-muted-foreground mb-2">
              <span>Productos ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
              <span>{CLP(cartTotal)}</span>
            </div>
            <p className="font-body text-xs text-muted-foreground mb-4">Envío y cupones se calculan en el siguiente paso.</p>
            <div className="border-t-2 border-dashed pt-4 flex justify-between font-heading text-2xl font-bold">
              <span>Total</span>
              <span className="text-primary">{CLP(cartTotal)}</span>
            </div>
            <button onClick={() => setStep("checkout")} className="w-full mt-6 h-14 bg-primary text-white font-heading text-lg font-semibold rounded-full sticker sticker-hover">
              Continuar
            </button>
          </Summary>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section className="bg-white rounded-3xl p-6 border-2 border-foreground/10">
              <h2 className="font-heading text-xl font-bold mb-4">👋 Tus datos</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Nombre *</Label>
                  <Input required autoComplete="name" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Teléfono / WhatsApp *</Label>
                  <Input required type="tel" autoComplete="tel" placeholder="+56 9 ..." value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>Email {paymentMethod === "mercadopago" && <span className="text-muted-foreground font-normal">(para tu comprobante)</span>}</Label>
                  <Input type="email" autoComplete="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-3xl p-6 border-2 border-foreground/10">
              <h2 className="font-heading text-xl font-bold mb-4">📦 ¿Cómo lo recibes?</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <button type="button" className={optionClass(!isDelivery)} onClick={() => setDelivery("retiro_local")}>
                  <Store className="w-6 h-6 text-primary shrink-0" />
                  <span>
                    <span className="block font-heading font-semibold">Retiro en tienda · Gratis</span>
                    <span className="block font-body text-xs text-muted-foreground mt-0.5">{fullAddress}</span>
                  </span>
                </button>
                <button type="button" className={optionClass(isDelivery)} onClick={() => setDelivery("despacho_domicilio")}>
                  <Truck className="w-6 h-6 text-primary shrink-0" />
                  <span>
                    <span className="block font-heading font-semibold">Despacho a domicilio</span>
                    <span className="block font-body text-xs text-muted-foreground mt-0.5">Región Metropolitana · según comuna</span>
                  </span>
                </button>
              </div>

              {isDelivery && (
                <div className="mt-5 space-y-2">
                  <Label>Busca tu dirección *</Label>
                  <Suspense fallback={<div className="h-64 bg-muted rounded-2xl animate-pulse" />}>
                    <AddressMapPicker
                      value={form.customer_address}
                      onChange={(addr) => setForm((prev) => ({ ...prev, customer_address: addr }))}
                      onShippingChange={setShippingInfo}
                    />
                  </Suspense>
                </div>
              )}

              <div className="space-y-1.5 mt-5">
                <Label>Notas para el pedido</Label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Ej: es para regalo, ¿pueden agregar una tarjeta? / depto 302 / horario de entrega..."
                />
              </div>
            </section>
          </div>

          <Summary>
            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.product_id} className="flex justify-between font-body text-sm gap-2">
                  <span className="text-muted-foreground truncate">{item.product_name} x{item.quantity}</span>
                  <span>{CLP(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            {/* Cupón */}
            <div className="border-t-2 border-dashed pt-4 pb-3">
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-accent rounded-xl px-3 py-2">
                  <span className="font-heading text-sm text-accent-foreground flex items-center gap-1.5">
                    <Tag className="w-4 h-4" /> {appliedCoupon.code} · {appliedCoupon.percent}% off
                  </span>
                  <button type="button" onClick={removeCoupon} className="text-muted-foreground hover:text-destructive" aria-label="Quitar cupón">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <Input
                      placeholder="¿Tienes un cupón?"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError("");
                      }}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyCoupon())}
                      className="h-10 uppercase"
                      disabled={couponLoading}
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                      className="shrink-0 px-4 h-10 rounded-xl border-2 border-foreground font-heading text-sm disabled:opacity-40"
                    >
                      {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aplicar"}
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-destructive font-body">{couponError}</p>}
                </div>
              )}
            </div>

            <div className="border-t-2 border-dashed pt-4 space-y-2 mb-5 font-body text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{CLP(cartTotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Envío{isDelivery && shippingInfo.comuna ? ` (${shippingInfo.comuna})` : ""}</span>
                <span>{!isDelivery ? "Gratis (retiro)" : shippingInfo.comuna ? (shippingCost ? CLP(shippingCost) : "Gratis") : "—"}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Descuento ({appliedCoupon.percent}%)</span>
                  <span>-{CLP(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 font-heading text-2xl font-bold">
                <span>Total</span>
                <span className="text-primary">{CLP(orderTotal)}</span>
              </div>
            </div>

            <p className="font-heading text-sm font-semibold mb-2">¿Cómo quieres pagar?</p>
            <div className="grid grid-cols-2 gap-2 mb-5">
              <button type="button" onClick={() => setPaymentMethod("mercadopago")} className={`flex flex-col items-center gap-1 p-3 rounded-2xl border-2 font-heading text-sm transition ${paymentMethod === "mercadopago" ? "border-sky-500 bg-sky-50 text-sky-700" : "border-foreground/15"}`}>
                <CreditCard className="w-5 h-5" /> MercadoPago
              </button>
              <button type="button" onClick={() => setPaymentMethod("whatsapp")} className={`flex flex-col items-center gap-1 p-3 rounded-2xl border-2 font-heading text-sm transition ${paymentMethod === "whatsapp" ? "border-[#25D366] bg-green-50 text-green-700" : "border-foreground/15"}`}>
                <WhatsAppIcon className="w-5 h-5" /> WhatsApp
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full h-14 flex items-center justify-center gap-2 font-heading text-lg font-semibold rounded-full sticker sticker-hover text-white disabled:opacity-70 ${
                paymentMethod === "mercadopago" ? "bg-sky-500" : "bg-[#25D366]"
              }`}
            >
              {submitting ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Procesando...</>
              ) : paymentMethod === "mercadopago" ? (
                <><CreditCard className="w-5 h-5" /> Pagar {CLP(orderTotal)}</>
              ) : (
                <><PartyPopper className="w-5 h-5" /> Pedir por WhatsApp</>
              )}
            </button>
            {paymentMethod === "whatsapp" && (
              <p className="flex gap-1.5 font-body text-xs text-muted-foreground mt-3">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Coordinaremos el pago (transferencia o efectivo al retirar) por WhatsApp.
              </p>
            )}
            <button type="button" onClick={() => setStep("cart")} className="w-full mt-3 font-heading text-sm text-muted-foreground hover:text-foreground">
              ← Volver al carrito
            </button>
          </Summary>
        </form>
      )}
    </div>
  );
}
