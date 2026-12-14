/**
 * Datos de la tienda en un solo lugar.
 * Cambia aquí el nombre, contacto, dirección u horario y se actualiza en todo el sitio.
 */
export const SITE = {
  name: "Los Abuelitos",
  fullName: "Confitería Los Abuelitos",
  tagline: "Dulces de toda la vida, con cariño de abuelito",
  whatsappNumber: "56934864260",
  phoneDisplay: "+56 9 3486 4260",
  address: "Tocornal 055, Local B",
  commune: "Puente Alto",
  city: "Santiago de Chile",
  // Horario provisional — confirmar con el cliente
  hours: [
    { days: "Lunes a Sábado", time: "10:00 – 20:00" },
    { days: "Domingo", time: "11:00 – 15:00" },
  ],
  // Ubicación aproximada del local (para el mapa del checkout)
  location: { lat: -33.6118, lng: -70.5757 },
  instagram: "",
};

export const fullAddress = `${SITE.address}, ${SITE.commune}, ${SITE.city}`;

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Tocornal 055, Puente Alto, Chile`
)}`;

export function whatsappLink(message) {
  const base = `https://wa.me/${SITE.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const CLP = (n) => `$${Math.round(Number(n ?? 0)).toLocaleString("es-CL")}`;

/** Etiquetas dulces de cada producto (columnas booleanas en `products`). */
export const PRODUCT_TAGS = [
  { key: "artesanal",    label: "Artesanal",   emoji: "🤲", className: "bg-amber-100 text-amber-800 border-amber-300" },
  { key: "ideal_regalo", label: "Para regalo", emoji: "🎁", className: "bg-sky-100 text-sky-800 border-sky-300" },
  { key: "sin_azucar",   label: "Sin azúcar",  emoji: "🚫", className: "bg-violet-100 text-violet-800 border-violet-300" },
  { key: "sin_gluten",   label: "Sin gluten",  emoji: "🌾", className: "bg-lime-100 text-lime-800 border-lime-300" },
  { key: "vegano",       label: "Vegano",      emoji: "🌱", className: "bg-emerald-100 text-emerald-800 border-emerald-300" },
];

export const productImages = (p) =>
  p?.images?.length ? p.images : p?.image_url ? [p.image_url] : [];
